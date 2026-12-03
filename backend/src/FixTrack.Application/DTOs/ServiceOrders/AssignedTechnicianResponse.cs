namespace FixTrack.Application.DTOs.ServiceOrders;

/// <summary>Servis kaydının aktif teknisyeni.</summary>
public class AssignedTechnicianResponse
{
    public Guid TechnicianId { get; set; }

    public string FullName { get; set; } = string.Empty;

    public DateTime AssignedAt { get; set; }
}
