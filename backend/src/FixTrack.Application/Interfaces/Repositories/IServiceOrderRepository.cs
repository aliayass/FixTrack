using FixTrack.Domain.Entities;
using FixTrack.Domain.Enums;

namespace FixTrack.Application.Interfaces.Repositories;

public interface IServiceOrderRepository
{
    Task<ServiceOrder?> GetByIdAsync(
        Guid serviceOrderId,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<ServiceOrder>> GetAllAsync(
        ServiceStatus? status,
        Guid? customerId,
        CancellationToken cancellationToken = default);

    void Add(ServiceOrder serviceOrder);

    Task SaveChangesAsync(
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<ServiceOrder>> GetActiveByTechnicianAsync(
        Guid technicianId,
        CancellationToken cancellationToken = default);
}