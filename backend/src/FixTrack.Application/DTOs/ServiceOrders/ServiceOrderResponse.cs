namespace FixTrack.Application.DTOs.ServiceOrders;

public class ServiceOrderResponse
{
    public Guid ServiceOrderId { get; set; }

    public string ServiceNumber { get; set; } = string.Empty;

    public Guid CustomerId { get; set; }
    public string CustomerFullName { get; set; } = string.Empty;

    public string CustomerPhoneNumber { get; set; } = string.Empty;

    public string DeviceType { get; set; } = string.Empty;

    public string Brand { get; set; } = string.Empty;

    public string Model { get; set; } = string.Empty;

    public string? SerialNumber { get; set; }

    public string PhysicalCondition { get; set; } = string.Empty;

    public string CustomerComplaint { get; set; } = string.Empty;

    public string? ReceivedAccessories { get; set; }

    public string Status { get; set; } = string.Empty;

    public DateTime ReceivedAt { get; set; }

    public Guid CreatedByUserId { get; set; }

    /// <summary>Kaydı açan personelin adı soyadı (bulunamazsa boş).</summary>
    public string CreatedByFullName { get; set; } = string.Empty;
    
    /// <summary>Aktif teknisyen; atanmamışsa null.</summary>
    public AssignedTechnicianResponse? AssignedTechnician { get; set; }
    
    public List<ServiceStatusHistoryResponse> StatusHistories { get; set; } = new();
}