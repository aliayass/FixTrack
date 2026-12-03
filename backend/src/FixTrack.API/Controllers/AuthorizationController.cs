
using FixTrack.Infrastructure.Identity;
using Microsoft.AspNetCore;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using OpenIddict.Abstractions;
using OpenIddict.Server.AspNetCore;
using System.Security.Claims;
using static OpenIddict.Abstractions.OpenIddictConstants;

namespace FixTrack.API.Controllers;

[AllowAnonymous]
public class AuthorizationController : Controller
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly SignInManager<ApplicationUser> _signInManager;

    public AuthorizationController(
        UserManager<ApplicationUser> userManager,
        SignInManager<ApplicationUser> signInManager)
    {
        _userManager = userManager;
        _signInManager = signInManager;
    }

    [HttpGet("~/connect/authorize")]
    [HttpPost("~/connect/authorize")]
    [IgnoreAntiforgeryToken]
    public async Task<IActionResult> Authorize()
    {
        var request = HttpContext.GetOpenIddictServerRequest()
            ?? throw new InvalidOperationException(
                "OpenIddict authorization request bulunamadı.");

        // Kullanıcının Identity cookie oturumunu kontrol et.
        var result = await HttpContext.AuthenticateAsync(
            IdentityConstants.ApplicationScheme);

        // Kullanıcı giriş yapmamışsa Login sayfasına yönlendir.
        if (!result.Succeeded || result.Principal is null)
        {
            // prompt=none geldiyse kullanıcı etkileşimi isteyemeyiz.
            if (request.HasPromptValue(PromptValues.None))
            {
                return Forbid(
                    authenticationSchemes:
                        OpenIddictServerAspNetCoreDefaults.AuthenticationScheme,
                    properties: new AuthenticationProperties(
                        new Dictionary<string, string?>
                        {
                            [OpenIddictServerAspNetCoreConstants.Properties.Error]
                                = Errors.LoginRequired,

                            [OpenIddictServerAspNetCoreConstants.Properties.ErrorDescription]
                                = "Kullanıcı girişi gerekli."
                        }));
            }

            // Login sonrası aynı authorization isteğine geri dönebilmek için
            // OAuth parametrelerini koru.
            var parameters = Request.HasFormContentType
                ? Request.Form.ToList()
                : Request.Query.ToList();

            return Challenge(
                authenticationSchemes: IdentityConstants.ApplicationScheme,
                properties: new AuthenticationProperties
                {
                    RedirectUri = Request.PathBase
                        + Request.Path
                        + QueryString.Create(parameters)
                });
        }

        // Cookie üzerinden giriş yapmış kullanıcıyı bul.
        var user = await _userManager.GetUserAsync(result.Principal)
            ?? throw new InvalidOperationException(
                "Oturum açmış kullanıcı bulunamadı.");

        // Cookie oturumu açıkken hesap pasifleştirilmiş olabilir.
        if (!await _signInManager.CanSignInAsync(user))
        {
            return ForbidUser(Errors.AccessDenied, "Kullanıcı hesabı pasif.");
        }

        var identity = await CreateIdentityAsync(user, request.GetScopes());

        // Authorization Code üretilmesini OpenIddict'e devret.
        return SignIn(
            new ClaimsPrincipal(identity),
            OpenIddictServerAspNetCoreDefaults.AuthenticationScheme);
    }

    /// <summary>
    /// Token endpoint'i: authorization code'u token'a çevirir ve refresh token ile yeni token verir.
    /// Her iki durumda da kullanıcı veritabanından yeniden okunur; böylece pasifleştirilen kullanıcı
    /// token yenileyemez, rol değişikliği de yeni token'a yansır.
    /// </summary>
    [HttpPost("~/connect/token")]
    [IgnoreAntiforgeryToken]
    [Produces("application/json")]
    public async Task<IActionResult> Exchange()
    {
        var request = HttpContext.GetOpenIddictServerRequest()
            ?? throw new InvalidOperationException(
                "OpenIddict token request bulunamadı.");

        if (!request.IsAuthorizationCodeGrantType() && !request.IsRefreshTokenGrantType())
        {
            throw new InvalidOperationException("Desteklenmeyen grant type.");
        }

        // Authorization code veya refresh token içindeki kimliği OpenIddict çözer ve doğrular.
        var result = await HttpContext.AuthenticateAsync(
            OpenIddictServerAspNetCoreDefaults.AuthenticationScheme);

        var userId = result.Principal?.GetClaim(Claims.Subject);
        var user = userId is null ? null : await _userManager.FindByIdAsync(userId);

        if (user is null || !await _signInManager.CanSignInAsync(user))
        {
            return ForbidUser(Errors.InvalidGrant, "Kullanıcı artık giriş yapamaz.");
        }

        // Claim'ler eski token'dan kopyalanmaz, güncel kullanıcıdan yeniden oluşturulur.
        var identity = await CreateIdentityAsync(user, result.Principal!.GetScopes());

        return SignIn(
            new ClaimsPrincipal(identity),
            OpenIddictServerAspNetCoreDefaults.AuthenticationScheme);
    }

    /// <summary>
    /// End session (çıkış) endpoint'i: API'deki cookie oturumunu kapatır ve istemcinin
    /// kayıtlı post_logout_redirect_uri adresine döner. Yalnızca token'ı silmek yetmez;
    /// cookie açık kalırsa bir sonraki girişte şifre sorulmaz.
    /// </summary>
    [HttpGet("~/connect/logout")]
    [HttpPost("~/connect/logout")]
    [IgnoreAntiforgeryToken]
    public async Task<IActionResult> Logout()
    {
        await _signInManager.SignOutAsync();

        return SignOut(
            authenticationSchemes: OpenIddictServerAspNetCoreDefaults.AuthenticationScheme,
            properties: new AuthenticationProperties { RedirectUri = "/" });
    }

    /// <summary>OpenIddict'in token'lara yazacağı kimliği güncel kullanıcı bilgisinden oluşturur.</summary>
    private async Task<ClaimsIdentity> CreateIdentityAsync(
        ApplicationUser user,
        IEnumerable<string> scopes)
    {
        var identity = new ClaimsIdentity(
            authenticationType:
                OpenIddictServerAspNetCoreDefaults.AuthenticationScheme,
            nameType: Claims.Name,
            roleType: Claims.Role);

        identity.SetClaim(
            Claims.Subject,
            await _userManager.GetUserIdAsync(user));

        // Arayüzde gösterilecek ad: ad soyad; tanımlanmamışsa e-posta.
        identity.SetClaim(
            Claims.Name,
            string.IsNullOrWhiteSpace(user.FullName)
                ? await _userManager.GetUserNameAsync(user)
                : user.FullName);

        identity.SetClaim(
            Claims.Email,
            await _userManager.GetEmailAsync(user));

        identity.SetClaims(
            Claims.Role,
            [.. await _userManager.GetRolesAsync(user)]);

        // İstemcinin istediği scope'ları principal'a ekle.
        identity.SetScopes(scopes);

        // Hangi claim'lerin hangi token içerisinde bulunacağını belirle.
        identity.SetDestinations(GetDestinations);

        return identity;
    }

    private ForbidResult ForbidUser(string error, string description)
    {
        return Forbid(
            authenticationSchemes:
                OpenIddictServerAspNetCoreDefaults.AuthenticationScheme,
            properties: new AuthenticationProperties(
                new Dictionary<string, string?>
                {
                    [OpenIddictServerAspNetCoreConstants.Properties.Error] = error,
                    [OpenIddictServerAspNetCoreConstants.Properties.ErrorDescription] = description
                }));
    }

    private static IEnumerable<string> GetDestinations(Claim claim)
    {
        switch (claim.Type)
        {
            case Claims.Subject:
                yield return Destinations.AccessToken;
                yield return Destinations.IdentityToken;
                yield break;

            case Claims.Name:
                yield return Destinations.AccessToken;

                if (claim.Subject!.HasScope(Scopes.Profile))
                {
                    yield return Destinations.IdentityToken;
                }

                yield break;

            case Claims.Role:
                yield return Destinations.AccessToken;

                if (claim.Subject!.HasScope(Scopes.Roles))
                {
                    yield return Destinations.IdentityToken;
                }

                yield break;

            case Claims.Email:
                yield return Destinations.AccessToken;

                if (claim.Subject!.HasScope(Scopes.Email))
                {
                    yield return Destinations.IdentityToken;
                }

                yield break;

            default:
                yield break;
        }
    }
}
