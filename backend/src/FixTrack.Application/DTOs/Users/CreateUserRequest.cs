using System.ComponentModel.DataAnnotations;

namespace FixTrack.Application.DTOs.Users;

public class CreateUserRequest
{
    [Required]
    [MaxLength(150)]
    public string FullName { get; set; } = string.Empty;

    [Required]
    [EmailAddress]
    [MaxLength(256)]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string Password { get; set; } = string.Empty;

    [Required]
    [AllowedValues("Admin", "Receptionist", "Technician")]
    public string Role { get; set; } = string.Empty;
}
