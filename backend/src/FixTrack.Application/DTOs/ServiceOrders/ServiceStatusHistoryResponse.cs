namespace FixTrack.Application.DTOs.ServiceOrders;

public class ServiceStatusHistoryResponse
{
    public string? PreviousStatus { get; set; }

    public string NewStatus { get; set; } = string.Empty;

    public Guid ChangedByUserId { get; set; }

    /// <summary>Değişikliği yapan personelin adı soyadı (bulunamazsa boş).</summary>
    public string ChangedByFullName { get; set; } = string.Empty;

    public DateTime ChangedAt { get; set; }

    public string? Note { get; set; }
}