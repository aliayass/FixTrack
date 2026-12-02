using System.ComponentModel.DataAnnotations;

namespace FixTrack.Application.DTOs.ServiceOrders;

public class AssignTechnicianRequest
{
    [Required]
    public Guid? TechnicianId { get; set; }
}