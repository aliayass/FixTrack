using System.Security.Claims;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using static OpenIddict.Abstractions.OpenIddictConstants;

namespace FixTrack.IntegrationTests.Infrastructure;

/// <summary>
/// Testlerde gerçek OAuth akışı (tarayıcı + login) yerine kullanılan sahte kimlik doğrulama.
/// İstekteki başlıklardan kullanıcı ID'sini ve rolünü okur.
/// Başlık yoksa kimlik doğrulanmamış sayılır (401).
/// </summary>
public sealed class TestAuthHandler : AuthenticationHandler<AuthenticationSchemeOptions>
{
    public const string UserIdHeader = "X-Test-UserId";
    public const string RoleHeader = "X-Test-Role";

    public TestAuthHandler(
        IOptionsMonitor<AuthenticationSchemeOptions> options,
        ILoggerFactory logger,
        UrlEncoder encoder)
        : base(options, logger, encoder)
    {
    }

    protected override Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        if (!Request.Headers.TryGetValue(UserIdHeader, out var userId))
        {
            return Task.FromResult(AuthenticateResult.NoResult());
        }

        var claims = new List<Claim>
        {
            new(Claims.Subject, userId.ToString())
        };

        if (Request.Headers.TryGetValue(RoleHeader, out var role))
        {
            claims.Add(new Claim(Claims.Role, role.ToString()));
        }

        // Rol claim tipini "role" olarak belirtiyoruz; böylece [Authorize(Roles = ...)]
        // ve User.IsInRole(...) gerçek token'daki gibi çalışır.
        var identity = new ClaimsIdentity(claims, Scheme.Name, Claims.Name, Claims.Role);
        var ticket = new AuthenticationTicket(new ClaimsPrincipal(identity), Scheme.Name);

        return Task.FromResult(AuthenticateResult.Success(ticket));
    }
}
