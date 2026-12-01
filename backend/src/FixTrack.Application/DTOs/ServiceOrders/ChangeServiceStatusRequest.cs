using System.ComponentModel.DataAnnotations;
using FixTrack.Domain.Enums;

namespace FixTrack.Application.DTOs.ServiceOrders;

public class ChangeServiceStatusRequest
{
    [Required]
    public ServiceStatus? NewStatus { get; set; }

    [MaxLength(1000)]
    public string? Note { get; set; }
}