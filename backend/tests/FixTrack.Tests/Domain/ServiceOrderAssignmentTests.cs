using FixTrack.Domain.Enums;
using FixTrack.Domain.Exceptions;

namespace FixTrack.Tests.Domain;

public class ServiceOrderAssignmentTests
{
    private static readonly Guid Technician1 = Guid.NewGuid();
    private static readonly Guid Technician2 = Guid.NewGuid();
    private static readonly Guid ReceptionistId = Guid.NewGuid();

    [Fact]
    public void NewServiceOrder_HasNoActiveAssignment()
    {
        var serviceOrder = ServiceOrderTestData.CreateServiceOrder();

        Assert.Null(serviceOrder.GetActiveAssignment());
    }

    [Fact]
    public void AssignTechnician_NoActiveAssignment_CreatesActiveAssignment()
    {
        var serviceOrder = ServiceOrderTestData.CreateServiceOrder();

        serviceOrder.AssignTechnician(Technician1, ReceptionistId);

        var assignment = Assert.Single(serviceOrder.Assignments);
        Assert.Equal(Technician1, assignment.TechnicianId);
        Assert.Equal(ReceptionistId, assignment.AssignedByUserId);
        Assert.Null(assignment.UnassignedAt);
    }

    [Fact]
    public void AssignTechnician_DifferentTechnician_ClosesPreviousAndCreatesNew()
    {
        var serviceOrder = ServiceOrderTestData.CreateServiceOrder();
        serviceOrder.AssignTechnician(Technician1, ReceptionistId);

        serviceOrder.AssignTechnician(Technician2, ReceptionistId);

        Assert.Equal(2, serviceOrder.Assignments.Count);

        var previous = serviceOrder.Assignments.Single(a => a.TechnicianId == Technician1);
        Assert.NotNull(previous.UnassignedAt);

        var active = serviceOrder.GetActiveAssignment();
        Assert.NotNull(active);
        Assert.Equal(Technician2, active.TechnicianId);
    }

    [Fact]
    public void AssignTechnician_SameTechnician_ThrowsAndDoesNotAddAssignment()
    {
        var serviceOrder = ServiceOrderTestData.CreateServiceOrder();
        serviceOrder.AssignTechnician(Technician1, ReceptionistId);

        Assert.Throws<InvalidAssignmentException>(
            () => serviceOrder.AssignTechnician(Technician1, ReceptionistId));

        var assignment = Assert.Single(serviceOrder.Assignments);
        Assert.Null(assignment.UnassignedAt);
    }

    [Fact]
    public void AssignTechnician_CanceledServiceOrder_Throws()
    {
        var serviceOrder = ServiceOrderTestData.CreateServiceOrder();
        serviceOrder.ChangeStatus(ServiceStatus.Canceled, ReceptionistId, null);

        Assert.Throws<InvalidAssignmentException>(
            () => serviceOrder.AssignTechnician(Technician1, ReceptionistId));

        Assert.Empty(serviceOrder.Assignments);
    }

    [Fact]
    public void AssignTechnician_DeliveredServiceOrder_Throws()
    {
        var serviceOrder = ServiceOrderTestData.CreateDeliveredServiceOrder();

        Assert.Throws<InvalidAssignmentException>(
            () => serviceOrder.AssignTechnician(Technician1, ReceptionistId));
    }

    [Fact]
    public void IsAssignedTo_ActiveTechnician_ReturnsTrue()
    {
        var serviceOrder = ServiceOrderTestData.CreateServiceOrder();
        serviceOrder.AssignTechnician(Technician1, ReceptionistId);

        Assert.True(serviceOrder.IsAssignedTo(Technician1));
    }

    [Fact]
    public void IsAssignedTo_PreviousTechnicianAfterReassignment_ReturnsFalse()
    {
        var serviceOrder = ServiceOrderTestData.CreateServiceOrder();
        serviceOrder.AssignTechnician(Technician1, ReceptionistId);
        serviceOrder.AssignTechnician(Technician2, ReceptionistId);

        Assert.False(serviceOrder.IsAssignedTo(Technician1));
        Assert.True(serviceOrder.IsAssignedTo(Technician2));
    }

    [Fact]
    public void IsAssignedTo_NoAssignment_ReturnsFalse()
    {
        var serviceOrder = ServiceOrderTestData.CreateServiceOrder();

        Assert.False(serviceOrder.IsAssignedTo(Technician1));
    }
}