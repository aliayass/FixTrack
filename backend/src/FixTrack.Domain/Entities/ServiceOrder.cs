using FixTrack.Domain.Enums;
using FixTrack.Domain.Exceptions;

namespace FixTrack.Domain.Entities;

public class ServiceOrder
{
    public Guid ServiceOrderId { get; private set; } = Guid.NewGuid();

    public required string ServiceNumber { get; set; }

    public required Guid CustomerId { get; set; }
    public Customer Customer { get; set; } = null!;
    public required Guid CreatedByUserId { get; set; }

    public required string DeviceType { get; set; }

    public required string Brand { get; set; }

    public required string Model { get; set; }

    public string? SerialNumber { get; set; }

    public required string PhysicalCondition { get; set; }

    public required string CustomerComplaint { get; set; }

    public string? ReceivedAccessories { get; set; }

    public string? Diagnosis { get; set; }

    public decimal? EstimatedCost { get; set; }

    public ApprovalDecision ApprovalDecision { get; set; }
        = ApprovalDecision.NotRequested;

    public ServiceStatus Status { get; private set; }
    = ServiceStatus.Received;

    public DateTime ReceivedAt { get; private set; }
        = DateTime.UtcNow;

    public DateTime? ExpectedCompletionAt { get; set; }

    public DateTime? DeliveredAt { get; set; }

    public ICollection<ServiceOrderAssignment> Assignments { get; set; }
    = new List<ServiceOrderAssignment>();
    public ICollection<ServiceStatusHistory> StatusHistories { get; set; }
    = new List<ServiceStatusHistory>();

    private static readonly Dictionary<ServiceStatus, ServiceStatus[]> AllowedTransitions = new()
    {
        [ServiceStatus.Received] = [ServiceStatus.Diagnosed, ServiceStatus.Canceled],
        [ServiceStatus.Diagnosed] = [ServiceStatus.WaitingForApproval, ServiceStatus.Repairing, ServiceStatus.Canceled],
        [ServiceStatus.WaitingForApproval] = [ServiceStatus.Repairing, ServiceStatus.Canceled],
        [ServiceStatus.Repairing] = [ServiceStatus.ReadyForPickup, ServiceStatus.Canceled],
        [ServiceStatus.ReadyForPickup] = [ServiceStatus.Delivered, ServiceStatus.Canceled],
        [ServiceStatus.Delivered] = [],
        [ServiceStatus.Canceled] = []
    };

    public bool CanChangeStatusTo(ServiceStatus newStatus)
    {
        return AllowedTransitions[Status].Contains(newStatus);
    }

    public void ChangeStatus(ServiceStatus newStatus, Guid changedByUserId, string? note)
    {
        if (!CanChangeStatusTo(newStatus))
        {
            throw new InvalidStatusTransitionException(Status, newStatus);
        }

        StatusHistories.Add(new ServiceStatusHistory
        {
            ServiceOrderId = ServiceOrderId,
            PreviousStatus = Status,
            NewStatus = newStatus,
            ChangedByUserId = changedByUserId,
            Note = note
        });

        Status = newStatus;

        if (newStatus == ServiceStatus.Delivered)
        {
            DeliveredAt = DateTime.UtcNow;
        }
    }
}