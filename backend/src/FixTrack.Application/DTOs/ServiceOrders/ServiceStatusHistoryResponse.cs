namespace FixTrack.Application.DTOs.ServiceOrders;

public class ServiceStatusHistoryResponse
{
    public string? PreviousStatus { get; set; }

    public string NewStatus { get; set; } = string.Empty;

    public Guid ChangedByUserId { get; set; }

    public DateTime ChangedAt { get; set; }

    public string? Note { get; set; }
}