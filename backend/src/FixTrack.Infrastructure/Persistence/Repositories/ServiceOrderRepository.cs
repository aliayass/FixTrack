using FixTrack.Application.Interfaces.Repositories;
using FixTrack.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using FixTrack.Domain.Enums;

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
            .Include(x => x.Customer)
            .Include(x => x.StatusHistories.OrderBy(h => h.ChangedAt))
            .Include(x => x.Assignments.Where(a => a.UnassignedAt == null))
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

    public async Task<IReadOnlyList<ServiceOrder>> GetAllAsync(
        ServiceStatus? status,
        Guid? customerId,
        CancellationToken cancellationToken = default)
    {
        var query = _context.ServiceOrders
            .AsNoTracking()
            .Include(x => x.Customer)
            .Include(x => x.Assignments.Where(a => a.UnassignedAt == null))
            .AsQueryable();

        if (status.HasValue)
        {
            query = query.Where(x => x.Status == status.Value);
        }

        // Müşteri kartı: o müşterinin servis geçmişi. CustomerId FK'sı üzerinde index var.
        if (customerId.HasValue)
        {
            query = query.Where(x => x.CustomerId == customerId.Value);
        }

        return await query
            .OrderByDescending(x => x.ReceivedAt)
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<ServiceOrder>> GetActiveByTechnicianAsync(
        Guid technicianId,
        CancellationToken cancellationToken = default)
    {
        return await _context.ServiceOrders
            .AsNoTracking()
            .Include(x => x.Customer)
            .Include(x => x.Assignments.Where(a => a.UnassignedAt == null))
            .Where(x => x.Assignments.Any(a =>
                a.TechnicianId == technicianId &&
                a.UnassignedAt == null))
            .Where(x =>
                x.Status != ServiceStatus.Delivered &&
                x.Status != ServiceStatus.Canceled)
            .OrderBy(x => x.ReceivedAt)
            .ToListAsync(cancellationToken);
    }
}