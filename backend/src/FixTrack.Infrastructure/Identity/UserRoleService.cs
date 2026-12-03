using FixTrack.Application.Interfaces.Identity;
using Microsoft.AspNetCore.Identity;

namespace FixTrack.Infrastructure.Identity;

public class UserRoleService : IUserRoleService
{
    private readonly UserManager<ApplicationUser> _userManager;

    public UserRoleService(UserManager<ApplicationUser> userManager)
    {
        _userManager = userManager;
    }

    public async Task<bool> IsActiveUserInRoleAsync(Guid userId, string role)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());

        return user is not null
            && user.IsActive
            && await _userManager.IsInRoleAsync(user, role);
    }
}
