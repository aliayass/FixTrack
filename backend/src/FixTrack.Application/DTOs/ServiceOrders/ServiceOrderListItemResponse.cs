namespace FixTrack.Application.DTOs.ServiceOrders;

public class ServiceOrderListItemResponse
{
    public Guid ServiceOrderId { get; set; }

    public string ServiceNumber { get; set; } = string.Empty;

    public string CustomerFullName { get; set; } = string.Empty;

    public string DeviceType { get; set; } = string.Empty;

    public string Brand { get; set; } = string.Empty;

    public string Model { get; set; } = string.Empty;

    public string Status { get; set; } = string.Empty;

    public DateTime ReceivedAt { get; set; }

    /// <summary>Aktif teknisyen; atanmamışsa null.</summary>
    public AssignedTechnicianResponse? AssignedTechnician { get; set; }
}