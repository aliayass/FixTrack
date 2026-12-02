namespace FixTrack.Application.Interfaces.Identity;

public interface IUserRoleService
{
    Task<bool> IsInRoleAsync(Guid userId, string role);
}