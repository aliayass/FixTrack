using FixTrack.Application.DTOs.ServiceOrders;
using FixTrack.Application.Interfaces.Repositories;
using FixTrack.Application.Interfaces.Services;
using FixTrack.Domain.Entities;
using FixTrack.Domain.Enums;
using Microsoft.Extensions.Logging;
using FixTrack.Application.Interfaces.Identity;
using FixTrack.Application.Exceptions;

namespace FixTrack.Application.Services;

public class ServiceOrderService : IServiceOrderService
{
    private readonly IServiceOrderRepository _serviceOrderRepository;
    private readonly ICustomerRepository _customerRepository;
    private readonly ILogger<ServiceOrderService> _logger;
    private readonly IUserRoleService _userRoleService;
    private readonly IUserDirectory _userDirectory;

    public ServiceOrderService(
        IServiceOrderRepository serviceOrderRepository,
        ICustomerRepository customerRepository,
        ILogger<ServiceOrderService> logger,
        IUserRoleService userRoleService,
        IUserDirectory userDirectory)
    {
        _serviceOrderRepository = serviceOrderRepository;
        _customerRepository = customerRepository;
        _logger = logger;
        _userRoleService = userRoleService;
        _userDirectory = userDirectory;
    }

    public async Task<ServiceOrderResponse?> CreateAsync(
        CreateServiceOrderRequest request,
        Guid createdByUserId,
        CancellationToken cancellationToken = default)
    {
        // [Required] doğrulaması sayesinde bu noktada null olamaz.
        var customerId = request.CustomerId!.Value;

        // 1. Müşteri var mı?
        var customer = await _customerRepository.GetByIdAsync(
            customerId,
            cancellationToken);

        if (customer is null)
        {
            return null;
        }

        // 2-3. Servis kaydını oluştur.
        var serviceOrder = new ServiceOrder
        {
            ServiceNumber = GenerateServiceNumber(),
            CustomerId = customerId,
            Customer = customer,
            CreatedByUserId = createdByUserId,
            DeviceType = request.DeviceType,
            Brand = request.Brand,
            Model = request.Model,
            SerialNumber = request.SerialNumber,
            PhysicalCondition = request.PhysicalCondition,
            CustomerComplaint = request.CustomerComplaint,
            ReceivedAccessories = request.ReceivedAccessories
        };

        // 4. İlk durum geçmişi kaydı.
        serviceOrder.StatusHistories.Add(new ServiceStatusHistory
        {
            ServiceOrderId = serviceOrder.ServiceOrderId,
            PreviousStatus = null,
            NewStatus = ServiceStatus.Received,
            ChangedByUserId = createdByUserId,
            Note = "Servis kaydı oluşturuldu."
        });

        // 5. Tek SaveChanges: iki tablo, tek transaction.
        _serviceOrderRepository.Add(serviceOrder);

        await _serviceOrderRepository.SaveChangesAsync(cancellationToken);

        _logger.LogInformation(
            "Service order {ServiceOrderId} ({ServiceNumber}) created for customer {CustomerId}.",
            serviceOrder.ServiceOrderId,
            serviceOrder.ServiceNumber,
            serviceOrder.CustomerId);

        return await ToResponseAsync(serviceOrder, cancellationToken);
    }

    public async Task<ServiceOrderResponse?> GetByIdAsync(
        Guid serviceOrderId,
        CancellationToken cancellationToken = default)
    {
        var serviceOrder = await _serviceOrderRepository.GetByIdAsync(
            serviceOrderId,
            cancellationToken);

        if (serviceOrder is null)
        {
            _logger.LogDebug(
                "Service order {ServiceOrderId} was not found.",
                serviceOrderId);

            return null;
        }

        return await ToResponseAsync(serviceOrder, cancellationToken);
    }

    public async Task<IReadOnlyList<ServiceOrderListItemResponse>> GetAllAsync(
        ServiceStatus? status,
        Guid? customerId,
        CancellationToken cancellationToken = default)
    {
        var serviceOrders = await _serviceOrderRepository.GetAllAsync(
            status,
            customerId,
            cancellationToken);

        return await ToListItemsAsync(serviceOrders, cancellationToken);
    }

    public async Task<IReadOnlyList<ServiceOrderListItemResponse>> GetActiveByTechnicianAsync(
        Guid technicianId,
        CancellationToken cancellationToken = default)
    {
        var serviceOrders = await _serviceOrderRepository.GetActiveByTechnicianAsync(
            technicianId,
            cancellationToken);

        return await ToListItemsAsync(serviceOrders, cancellationToken);
    }

    public async Task<ServiceOrderResponse?> ChangeStatusAsync(
        Guid serviceOrderId,
        ChangeServiceStatusRequest request,
        Guid changedByUserId,
        bool canChangeAnyServiceOrder,
        CancellationToken cancellationToken = default)
    {
        var serviceOrder = await _serviceOrderRepository.GetByIdAsync(
            serviceOrderId,
            cancellationToken);

        if (serviceOrder is null)
        {
            return null;
        }

        if (!canChangeAnyServiceOrder && !serviceOrder.IsAssignedTo(changedByUserId))
        {
            throw new ServiceOrderAccessDeniedException(serviceOrderId);
        }

        var previousStatus = serviceOrder.Status;

        serviceOrder.ChangeStatus(
            request.NewStatus!.Value,
            changedByUserId,
            request.Note);

        await _serviceOrderRepository.SaveChangesAsync(cancellationToken);

        _logger.LogInformation(
            "Service order {ServiceOrderId} status changed from {PreviousStatus} to {NewStatus} by {UserId}.",
            serviceOrder.ServiceOrderId,
            previousStatus,
            serviceOrder.Status,
            changedByUserId);

        return await ToResponseAsync(serviceOrder, cancellationToken);
    }

    private static string GenerateServiceNumber()
    {
        // Örnek: SRV-20261130-A1B2C3
        var datePart = DateTime.UtcNow.ToString("yyyyMMdd");
        var randomPart = Guid.NewGuid().ToString("N")[..6].ToUpperInvariant();

        return $"SRV-{datePart}-{randomPart}";
    }

    public async Task<ServiceOrderResponse?> AssignTechnicianAsync(
        Guid serviceOrderId,
        AssignTechnicianRequest request,
        Guid assignedByUserId,
        CancellationToken cancellationToken = default)
    {
        var serviceOrder = await _serviceOrderRepository.GetByIdAsync(
            serviceOrderId,
            cancellationToken);

        if (serviceOrder is null)
        {
            return null;
        }

        var technicianId = request.TechnicianId!.Value;

        if (!await _userRoleService.IsActiveUserInRoleAsync(technicianId, "Technician"))
        {
            throw new InvalidTechnicianException(technicianId);
        }

        serviceOrder.AssignTechnician(technicianId, assignedByUserId);

        await _serviceOrderRepository.SaveChangesAsync(cancellationToken);

        _logger.LogInformation(
            "Service order {ServiceOrderId} assigned to technician {TechnicianId} by {UserId}.",
            serviceOrder.ServiceOrderId,
            technicianId,
            assignedByUserId);

        return await ToResponseAsync(serviceOrder, cancellationToken);
    }

    private async Task<ServiceOrderResponse> ToResponseAsync(
        ServiceOrder serviceOrder,
        CancellationToken cancellationToken)
    {
        // Detayda ekranda gösterilen tüm kişiler: aktif teknisyen, kaydı açan ve
        // durum geçmişindeki her değişikliği yapan. Adları tek sorguda alınır.
        var userIds = serviceOrder.StatusHistories
            .Select(h => h.ChangedByUserId)
            .Append(serviceOrder.CreatedByUserId);

        var activeTechnicianId = serviceOrder.GetActiveAssignment()?.TechnicianId;

        if (activeTechnicianId.HasValue)
        {
            userIds = userIds.Append(activeTechnicianId.Value);
        }

        var userNames = await GetUserNamesAsync(userIds, cancellationToken);

        return MapToResponse(serviceOrder, userNames);
    }

    private async Task<IReadOnlyList<ServiceOrderListItemResponse>> ToListItemsAsync(
        IReadOnlyList<ServiceOrder> serviceOrders,
        CancellationToken cancellationToken)
    {
        // Listedeki tüm aktif teknisyenlerin adları tek sorguda alınır (N+1 yok).
        var technicianIds = serviceOrders
            .Select(serviceOrder => serviceOrder.GetActiveAssignment()?.TechnicianId)
            .OfType<Guid>();

        var technicianNames = await GetUserNamesAsync(technicianIds, cancellationToken);

        return serviceOrders
            .Select(serviceOrder => MapToListItem(serviceOrder, technicianNames))
            .ToList();
    }

    private async Task<IReadOnlyDictionary<Guid, string>> GetUserNamesAsync(
        IEnumerable<Guid> userIds,
        CancellationToken cancellationToken)
    {
        var distinctIds = userIds.Distinct().ToList();

        if (distinctIds.Count == 0)
        {
            // Gösterilecek kişi yoksa veritabanına gitmeye gerek yok.
            return new Dictionary<Guid, string>();
        }

        return await _userDirectory.GetFullNamesAsync(distinctIds, cancellationToken);
    }

    private static AssignedTechnicianResponse? MapAssignedTechnician(
        ServiceOrder serviceOrder,
        IReadOnlyDictionary<Guid, string> technicianNames)
    {
        var activeAssignment = serviceOrder.GetActiveAssignment();

        if (activeAssignment is null)
        {
            return null;
        }

        return new AssignedTechnicianResponse
        {
            TechnicianId = activeAssignment.TechnicianId,
            FullName = technicianNames.GetValueOrDefault(activeAssignment.TechnicianId, string.Empty),
            AssignedAt = activeAssignment.AssignedAt
        };
    }

    private static ServiceOrderResponse MapToResponse(
        ServiceOrder serviceOrder,
        IReadOnlyDictionary<Guid, string> userNames)
    {
        return new ServiceOrderResponse
        {
            ServiceOrderId = serviceOrder.ServiceOrderId,
            ServiceNumber = serviceOrder.ServiceNumber,
            CustomerId = serviceOrder.CustomerId,
            CustomerFullName = serviceOrder.Customer.FullName,
            CustomerPhoneNumber = serviceOrder.Customer.PhoneNumber,
            DeviceType = serviceOrder.DeviceType,
            Brand = serviceOrder.Brand,
            Model = serviceOrder.Model,
            SerialNumber = serviceOrder.SerialNumber,
            PhysicalCondition = serviceOrder.PhysicalCondition,
            CustomerComplaint = serviceOrder.CustomerComplaint,
            ReceivedAccessories = serviceOrder.ReceivedAccessories,
            Status = serviceOrder.Status.ToString(),
            ReceivedAt = serviceOrder.ReceivedAt,
            CreatedByUserId = serviceOrder.CreatedByUserId,
            CreatedByFullName = userNames.GetValueOrDefault(serviceOrder.CreatedByUserId, string.Empty),
            AssignedTechnician = MapAssignedTechnician(serviceOrder, userNames),
            StatusHistories = serviceOrder.StatusHistories
                .Select(h => new ServiceStatusHistoryResponse
                {
                    PreviousStatus = h.PreviousStatus?.ToString(),
                    NewStatus = h.NewStatus.ToString(),
                    ChangedByUserId = h.ChangedByUserId,
                    ChangedByFullName = userNames.GetValueOrDefault(h.ChangedByUserId, string.Empty),
                    ChangedAt = h.ChangedAt,
                    Note = h.Note
                })
                .ToList()
        };
    }

    private static ServiceOrderListItemResponse MapToListItem(
        ServiceOrder serviceOrder,
        IReadOnlyDictionary<Guid, string> technicianNames)
    {
        return new ServiceOrderListItemResponse
        {
            ServiceOrderId = serviceOrder.ServiceOrderId,
            ServiceNumber = serviceOrder.ServiceNumber,
            CustomerFullName = serviceOrder.Customer.FullName,
            DeviceType = serviceOrder.DeviceType,
            Brand = serviceOrder.Brand,
            Model = serviceOrder.Model,
            Status = serviceOrder.Status.ToString(),
            ReceivedAt = serviceOrder.ReceivedAt,
            AssignedTechnician = MapAssignedTechnician(serviceOrder, technicianNames)
        };
    }
}