using FixTrack.Application.DTOs.ServiceOrders;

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
}