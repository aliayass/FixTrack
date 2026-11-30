using FixTrack.Domain.Entities;

namespace FixTrack.Application.Interfaces.Repositories;

public interface IServiceOrderRepository
{
    Task<ServiceOrder?> GetByIdAsync(
        Guid serviceOrderId,
        CancellationToken cancellationToken = default);

    void Add(ServiceOrder serviceOrder);

    Task SaveChangesAsync(
        CancellationToken cancellationToken = default);
}