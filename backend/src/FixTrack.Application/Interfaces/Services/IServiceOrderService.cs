using FixTrack.Application.DTOs.ServiceOrders;
using FixTrack.Domain.Enums;

namespace FixTrack.Application.Interfaces.Services;

public interface IServiceOrderService
{
    Task<ServiceOrderResponse?> CreateAsync(
        CreateServiceOrderRequest request,
        Guid createdByUserId,
        CancellationToken cancellationToken = default);

    Task<ServiceOrderResponse?> GetByIdAsync(
        Guid serviceOrderId,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<ServiceOrderListItemResponse>> GetAllAsync(
        ServiceStatus? status,
        Guid? customerId,
        CancellationToken cancellationToken = default);

    Task<ServiceOrderResponse?> ChangeStatusAsync(
        Guid serviceOrderId,
        ChangeServiceStatusRequest request,
        Guid changedByUserId,
        bool canChangeAnyServiceOrder,
        CancellationToken cancellationToken = default);
    
    Task<ServiceOrderResponse?> AssignTechnicianAsync(
        Guid serviceOrderId,
        AssignTechnicianRequest request,
        Guid assignedByUserId,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<ServiceOrderListItemResponse>> GetActiveByTechnicianAsync(
        Guid technicianId,
        CancellationToken cancellationToken = default);
}
