using Microsoft.AspNetCore.Identity;

namespace FixTrack.Infrastructure.Identity;

public class ApplicationUser : IdentityUser<Guid>
{
    /// <summary>Ekranlarda gösterilen ad soyad.</summary>
    public string FullName { get; set; } = string.Empty;

    /// <summary>
    /// Pasif kullanıcı giriş yapamaz, token yenileyemez ve kendisine iş atanamaz.
    /// Kullanıcı silinmez; geçmiş kayıtlardaki (servis, atama, durum geçmişi) izleri korunur.
    /// </summary>
    public bool IsActive { get; set; } = true;
}
