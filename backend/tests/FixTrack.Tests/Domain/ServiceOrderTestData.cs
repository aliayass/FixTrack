using FixTrack.Domain.Entities;
using FixTrack.Domain.Enums;

namespace FixTrack.Tests.Domain;

internal static class ServiceOrderTestData
{
    public static ServiceOrder CreateServiceOrder()
    {
        return new ServiceOrder
        {
            ServiceNumber = "SRV-TEST-000001",
            CustomerId = Guid.NewGuid(),
            CreatedByUserId = Guid.NewGuid(),
            DeviceType = "Laptop",
            Brand = "TestBrand",
            Model = "TestModel",
            PhysicalCondition = "Çizik yok",
            CustomerComplaint = "Açılmıyor"
        };
    }

    public static ServiceOrder CreateDeliveredServiceOrder()
    {
        var serviceOrder = CreateServiceOrder();
        var userId = Guid.NewGuid();

        serviceOrder.ChangeStatus(ServiceStatus.Diagnosed, userId, null);
        serviceOrder.ChangeStatus(ServiceStatus.Repairing, userId, null);
        serviceOrder.ChangeStatus(ServiceStatus.ReadyForPickup, userId, null);
        serviceOrder.ChangeStatus(ServiceStatus.Delivered, userId, null);

        return serviceOrder;
    }
}