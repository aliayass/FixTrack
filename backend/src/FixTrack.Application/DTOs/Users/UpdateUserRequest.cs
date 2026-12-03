using System.ComponentModel.DataAnnotations;

namespace FixTrack.Application.DTOs.Users;

public class UpdateUserRequest
{
    [Required]
    [MaxLength(150)]
    public string FullName { get; set; } = string.Empty;

    [Required]
    [AllowedValues("Admin", "Receptionist", "Technician")]
    public string Role { get; set; } = string.Empty;

    // bool? + [Required]: alan gönderilmezse sessizce false (pasif) olmasın, 400 dönsün.
    [Required]
    public bool? IsActive { get; set; }
}
