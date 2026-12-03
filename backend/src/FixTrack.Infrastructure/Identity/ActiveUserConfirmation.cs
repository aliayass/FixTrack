using Microsoft.AspNetCore.Identity;

namespace FixTrack.Infrastructure.Identity;

/// <summary>
/// Identity'nin "bu kullanıcı giriş yapabilir mi?" sorusunu sorduğu nokta
/// (SignInManager.CanSignInAsync). Program.cs'te RequireConfirmedAccount açık olduğu için
/// login, authorize ve token yenileme adımlarının hepsi bu kuralı kullanır:
/// pasif kullanıcı giriş yapamaz.
/// </summary>
public class ActiveUserConfirmation : IUserConfirmation<ApplicationUser>
{
    public Task<bool> IsConfirmedAsync(UserManager<ApplicationUser> manager, ApplicationUser user)
    {
        return Task.FromResult(user.IsActive);
    }
}
