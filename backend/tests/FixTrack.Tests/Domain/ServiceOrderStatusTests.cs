using FixTrack.Domain.Entities;
using FixTrack.Domain.Enums;
using FixTrack.Domain.Exceptions;

namespace FixTrack.Tests.Domain;

public class ServiceOrderStatusTests
{
    private static readonly Guid UserId = Guid.NewGuid();

    private static ServiceOrder CreateServiceOrder()
    {
        return new ServiceOrder
        {
            ServiceNumber = "SRV-TEST-000001",
            CustomerId = Guid.NewGuid(),
            CreatedByUserId = UserId,
            DeviceType = "Laptop",
            Brand = "TestBrand",
            Model = "TestModel",
            PhysicalCondition = "Çizik yok",
            CustomerComplaint = "Açılmıyor"
        };
    }

    [Fact]
    public void NewServiceOrder_StartsWithReceivedStatus()
    {
        var serviceOrder = CreateServiceOrder();

        Assert.Equal(ServiceStatus.Received, serviceOrder.Status);
    }

    [Fact]
    public void ChangeStatus_FromReceivedToDiagnosed_UpdatesStatus()
    {
        // Arrange
        var serviceOrder = CreateServiceOrder();

        // Act
        serviceOrder.ChangeStatus(ServiceStatus.Diagnosed, UserId, "Ekran arızalı");

        // Assert
        Assert.Equal(ServiceStatus.Diagnosed, serviceOrder.Status);
    }

    [Fact]
    public void ChangeStatus_ValidTransition_AddsHistoryWithPreviousStatus()
    {
        var serviceOrder = CreateServiceOrder();

        serviceOrder.ChangeStatus(ServiceStatus.Diagnosed, UserId, "Ekran arızalı");

        var history = Assert.Single(serviceOrder.StatusHistories);
        Assert.Equal(ServiceStatus.Received, history.PreviousStatus);
        Assert.Equal(ServiceStatus.Diagnosed, history.NewStatus);
        Assert.Equal(UserId, history.ChangedByUserId);
        Assert.Equal("Ekran arızalı", history.Note);
    }

    [Theory]
    [InlineData(ServiceStatus.Received)]
    [InlineData(ServiceStatus.WaitingForApproval)]
    [InlineData(ServiceStatus.Repairing)]
    [InlineData(ServiceStatus.ReadyForPickup)]
    [InlineData(ServiceStatus.Delivered)]
    public void ChangeStatus_FromReceivedToNotAllowedStatus_Throws(ServiceStatus newStatus)
    {
        var serviceOrder = CreateServiceOrder();

        Assert.Throws<InvalidStatusTransitionException>(
            () => serviceOrder.ChangeStatus(newStatus, UserId, null));
    }

    [Fact]
    public void ChangeStatus_InvalidTransition_DoesNotChangeStatusOrHistory()
    {
        var serviceOrder = CreateServiceOrder();

        Assert.Throws<InvalidStatusTransitionException>(
            () => serviceOrder.ChangeStatus(ServiceStatus.Delivered, UserId, null));

        Assert.Equal(ServiceStatus.Received, serviceOrder.Status);
        Assert.Empty(serviceOrder.StatusHistories);
    }

    [Fact]
    public void ChangeStatus_ToDelivered_SetsDeliveredAt()
    {
        var serviceOrder = CreateServiceOrder();
        serviceOrder.ChangeStatus(ServiceStatus.Diagnosed, UserId, null);
        serviceOrder.ChangeStatus(ServiceStatus.Repairing, UserId, null);
        serviceOrder.ChangeStatus(ServiceStatus.ReadyForPickup, UserId, null);

        serviceOrder.ChangeStatus(ServiceStatus.Delivered, UserId, null);

        Assert.Equal(ServiceStatus.Delivered, serviceOrder.Status);
        Assert.NotNull(serviceOrder.DeliveredAt);
    }

    [Theory]
    [InlineData(ServiceStatus.Repairing)]
    [InlineData(ServiceStatus.Canceled)]
    public void ChangeStatus_FromCanceled_Throws(ServiceStatus newStatus)
    {
        var serviceOrder = CreateServiceOrder();
        serviceOrder.ChangeStatus(ServiceStatus.Canceled, UserId, null);

        Assert.Throws<InvalidStatusTransitionException>(
            () => serviceOrder.ChangeStatus(newStatus, UserId, null));
    }
}