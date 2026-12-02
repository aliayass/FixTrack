namespace FixTrack.Application.DTOs.Users;

public class UserResponse
{
    public Guid UserId { get; set; }

    public string Email { get; set; } = string.Empty;

    public string Role { get; set; } = string.Empty;
}