using FixTrack.Application.Interfaces.Repositories;
using FixTrack.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace FixTrack.Infrastructure.Persistence.Repositories;

public class ServiceOrderRepository : IServiceOrderRepository
{
    private readonly AppDbContext _context;

    public ServiceOrderRepository(AppDbContext context)
    {
        _context = context;
    }

    public async Task<ServiceOrder?> GetByIdAsync(
        Guid serviceOrderId,
        CancellationToken cancellationToken = default)
    {
        return await _context.ServiceOrders
            .FirstOrDefaultAsync(
                x => x.ServiceOrderId == serviceOrderId,
                cancellationToken);
    }

    public void Add(ServiceOrder serviceOrder)
    {
        _context.ServiceOrders.Add(serviceOrder);
    }

    public async Task SaveChangesAsync(
        CancellationToken cancellationToken = default)
    {
        await _context.SaveChangesAsync(cancellationToken);
    }
}