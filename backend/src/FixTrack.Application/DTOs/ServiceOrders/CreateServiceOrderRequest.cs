using System.ComponentModel.DataAnnotations;

namespace FixTrack.Application.DTOs.ServiceOrders;

public class CreateServiceOrderRequest
{
    [Required]
    public Guid CustomerId { get; set; }

    [Required]
    [MaxLength(50)]
    public string DeviceType { get; set; } = string.Empty;

    [Required]
    [MaxLength(80)]
    public string Brand { get; set; } = string.Empty;

    [Required]
    [MaxLength(100)]
    public string Model { get; set; } = string.Empty;

    [MaxLength(100)]
    public string? SerialNumber { get; set; }

    [Required]
    [MaxLength(500)]
    public string PhysicalCondition { get; set; } = string.Empty;

    [Required]
    [MaxLength(1000)]
    public string CustomerComplaint { get; set; } = string.Empty;

    [MaxLength(500)]
    public string? ReceivedAccessories { get; set; }
}