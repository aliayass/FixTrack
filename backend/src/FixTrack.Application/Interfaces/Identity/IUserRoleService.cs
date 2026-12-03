namespace FixTrack.Application.Interfaces.Identity;

public interface IUserRoleService
{
    /// <summary>
    /// Kullanıcı var, aktif ve belirtilen rolde mi?
    /// Pasif bir teknisyene iş atanmaması için aktiflik de kontrol edilir.
    /// </summary>
    Task<bool> IsActiveUserInRoleAsync(Guid userId, string role);
}
