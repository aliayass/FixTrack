using System.Net;
using System.Net.Http.Json;
using FixTrack.Application.DTOs.ServiceOrders;
using FixTrack.IntegrationTests.Infrastructure;
using FixTrack.Infrastructure.Persistence;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace FixTrack.IntegrationTests.ServiceOrders;

[Collection(ApiCollection.Name)]
public class ServiceOrdersApiTests
{
    private readonly FixTrackApiFactory _factory;
    private readonly HttpClient _admin;

    public ServiceOrdersApiTests(FixTrackApiFactory factory)
    {
        _factory = factory;
        _admin = factory.CreateClientAs("Admin");
    }

    // ---------- Oluşturma ----------

    [Fact]
    public async Task Create_ValidRequest_Returns201WithReceivedStatusAndFirstHistory()
    {
        var serviceOrder = await _admin.CreateServiceOrderAsync();

        Assert.Equal("Received", serviceOrder.Status);
        Assert.Equal("Test Müşteri", serviceOrder.CustomerFullName);

        var history = Assert.Single(serviceOrder.StatusHistories);
        Assert.Null(history.PreviousStatus);
        Assert.Equal("Received", history.NewStatus);
    }

    [Fact]
    public async Task Detail_ContainsCreatorAndHistoryActorNames()
    {
        // İsteği yapan kişinin veritabanında gerçekten var olması gerekiyor (adı oradan okunur).
        var receptionistId = await _admin.CreateUserAsync("Receptionist", "Kabul Görevlisi");
        var receptionist = _factory.CreateClientAs("Receptionist", receptionistId);
        var serviceOrder = await receptionist.CreateServiceOrderAsync();

        Assert.Equal("Kabul Görevlisi", serviceOrder.CreatedByFullName);
        Assert.Equal("Kabul Görevlisi", Assert.Single(serviceOrder.StatusHistories).ChangedByFullName);

        var response = await receptionist.ChangeStatusAsync(serviceOrder.ServiceOrderId, "Diagnosed");
        var updated = await response.Content.ReadFromJsonAsync<ServiceOrderResponse>();

        Assert.All(updated!.StatusHistories, h => Assert.Equal("Kabul Görevlisi", h.ChangedByFullName));
    }

    [Fact]
    public async Task Detail_UnknownActor_HasEmptyName()
    {
        // Test kimliğindeki rastgele kullanıcı veritabanında yok: ad boş döner, hata olmaz.
        var serviceOrder = await _admin.CreateServiceOrderAsync();

        Assert.Equal(string.Empty, serviceOrder.CreatedByFullName);
    }

    [Fact]
    public async Task Create_UnknownCustomer_Returns404()
    {
        var response = await _admin.PostAsJsonAsync("/api/ServiceOrders", new CreateServiceOrderRequest
        {
            CustomerId = Guid.NewGuid(),
            DeviceType = "Laptop",
            Brand = "TestBrand",
            Model = "TestModel",
            PhysicalCondition = "Çizik yok",
            CustomerComplaint = "Açılmıyor"
        });

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Create_MissingCustomerId_Returns400()
    {
        // customerId alanı hiç gönderilmiyor.
        var response = await _admin.PostAsJsonAsync("/api/ServiceOrders", new
        {
            deviceType = "Laptop",
            brand = "TestBrand",
            model = "TestModel",
            physicalCondition = "Çizik yok",
            customerComplaint = "Açılmıyor"
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    // ---------- Listeleme ----------

    [Fact]
    public async Task GetAll_InvalidStatusQuery_Returns400ValidationProblem()
    {
        var response = await _admin.GetAsync("/api/ServiceOrders?status=99");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);

        var problem = await response.Content.ReadFromJsonAsync<ValidationProblemDetails>();
        Assert.Contains("status", problem!.Errors.Keys);
    }

    [Fact]
    public async Task GetAll_ByCustomerId_ReturnsOnlyThatCustomersOrders()
    {
        var customer = await _admin.CreateCustomerAsync("Geçmişi Olan Müşteri");
        var first = await _admin.CreateServiceOrderAsync(customer.CustomerId);
        var second = await _admin.CreateServiceOrderAsync(customer.CustomerId);
        var otherCustomersOrder = await _admin.CreateServiceOrderAsync();

        var list = await _admin.GetFromJsonAsync<List<ServiceOrderListItemResponse>>(
            $"/api/ServiceOrders?customerId={customer.CustomerId}");

        // En yeni üstte (genel listedeki sıralama korunur).
        Assert.Equal(
            new[] { second.ServiceOrderId, first.ServiceOrderId },
            list!.Select(o => o.ServiceOrderId));
        Assert.DoesNotContain(list!, o => o.ServiceOrderId == otherCustomersOrder.ServiceOrderId);
    }

    [Fact]
    public async Task GetAll_ByCustomerIdAndStatus_AppliesBothFilters()
    {
        var customer = await _admin.CreateCustomerAsync();
        var received = await _admin.CreateServiceOrderAsync(customer.CustomerId);
        var canceled = await _admin.CreateServiceOrderAsync(customer.CustomerId);
        (await _admin.ChangeStatusAsync(canceled.ServiceOrderId, "Canceled")).EnsureSuccessStatusCode();

        var list = await _admin.GetFromJsonAsync<List<ServiceOrderListItemResponse>>(
            $"/api/ServiceOrders?customerId={customer.CustomerId}&status=Canceled");

        var item = Assert.Single(list!);
        Assert.Equal(canceled.ServiceOrderId, item.ServiceOrderId);
        Assert.NotEqual(received.ServiceOrderId, item.ServiceOrderId);
    }

    [Fact]
    public async Task GetAll_UnknownCustomerId_Returns200EmptyList()
    {
        var response = await _admin.GetAsync($"/api/ServiceOrders?customerId={Guid.NewGuid()}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var list = await response.Content.ReadFromJsonAsync<List<ServiceOrderListItemResponse>>();
        Assert.Empty(list!);
    }

    [Fact]
    public async Task GetAll_InvalidCustomerIdFormat_Returns400()
    {
        var response = await _admin.GetAsync("/api/ServiceOrders?customerId=abc");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    // ---------- Durum değiştirme ----------

    [Fact]
    public async Task ChangeStatus_ValidTransition_Returns200AndAddsHistory()
    {
        var serviceOrder = await _admin.CreateServiceOrderAsync();

        var response = await _admin.ChangeStatusAsync(serviceOrder.ServiceOrderId, "Diagnosed", "Ekran arızalı");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var updated = await response.Content.ReadFromJsonAsync<ServiceOrderResponse>();
        Assert.Equal("Diagnosed", updated!.Status);
        Assert.Equal(2, updated.StatusHistories.Count);
        Assert.Equal("Received", updated.StatusHistories[1].PreviousStatus);
    }

    [Fact]
    public async Task ChangeStatus_InvalidTransition_Returns409ProblemDetailsAndWritesNothing()
    {
        var serviceOrder = await _admin.CreateServiceOrderAsync();

        var response = await _admin.ChangeStatusAsync(serviceOrder.ServiceOrderId, "Delivered");

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);

        var problem = await response.Content.ReadFromJsonAsync<ProblemDetails>();
        Assert.Equal("Invalid status transition.", problem!.Title);

        // Başarısız istek veritabanına geçmiş kaydı yazmamalı.
        var current = await _admin.GetFromJsonAsync<ServiceOrderResponse>(
            $"/api/ServiceOrders/{serviceOrder.ServiceOrderId}");
        Assert.Equal("Received", current!.Status);
        Assert.Single(current.StatusHistories);
    }

    [Theory]
    [InlineData("{ \"newStatus\": 99 }")]
    [InlineData("{ \"newStatus\": \"Foo\" }")]
    [InlineData("{ }")]
    public async Task ChangeStatus_InvalidBody_Returns400(string body)
    {
        var serviceOrder = await _admin.CreateServiceOrderAsync();

        var response = await _admin.PatchAsync(
            $"/api/ServiceOrders/{serviceOrder.ServiceOrderId}/status",
            new StringContent(body, System.Text.Encoding.UTF8, "application/json"));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task ChangeStatus_TechnicianNotAssigned_Returns403ProblemDetails()
    {
        var serviceOrder = await _admin.CreateServiceOrderAsync();
        var otherTechnician = _factory.CreateClientAs("Technician");

        var response = await otherTechnician.ChangeStatusAsync(serviceOrder.ServiceOrderId, "Diagnosed");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);

        var problem = await response.Content.ReadFromJsonAsync<ProblemDetails>();
        Assert.Equal("Access denied.", problem!.Title);
    }

    [Fact]
    public async Task ChangeStatus_AssignedTechnician_Returns200()
    {
        var serviceOrder = await _admin.CreateServiceOrderAsync();
        var technicianId = await _admin.CreateUserAsync("Technician");
        (await _admin.AssignTechnicianAsync(serviceOrder.ServiceOrderId, technicianId)).EnsureSuccessStatusCode();

        var technician = _factory.CreateClientAs("Technician", technicianId);
        var response = await technician.ChangeStatusAsync(serviceOrder.ServiceOrderId, "Diagnosed");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    // ---------- Atama ----------

    [Fact]
    public async Task Assign_Reassign_ClosesPreviousAndKeepsSingleActiveAssignment()
    {
        var serviceOrder = await _admin.CreateServiceOrderAsync();
        var technician1 = await _admin.CreateUserAsync("Technician");
        var technician2 = await _admin.CreateUserAsync("Technician");

        (await _admin.AssignTechnicianAsync(serviceOrder.ServiceOrderId, technician1)).EnsureSuccessStatusCode();
        var response = await _admin.AssignTechnicianAsync(serviceOrder.ServiceOrderId, technician2);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var updated = await response.Content.ReadFromJsonAsync<ServiceOrderResponse>();
        Assert.Equal(technician2, updated!.AssignedTechnician!.TechnicianId);

        // Veritabanını doğrudan kontrol et: eski atama kapalı, tek aktif atama var.
        using var scope = _factory.Services.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var assignments = await dbContext.ServiceOrderAssignments
            .Where(a => a.ServiceOrderId == serviceOrder.ServiceOrderId)
            .ToListAsync();

        Assert.Equal(2, assignments.Count);
        Assert.NotNull(assignments.Single(a => a.TechnicianId == technician1).UnassignedAt);
        Assert.Null(assignments.Single(a => a.TechnicianId == technician2).UnassignedAt);
    }

    [Fact]
    public async Task Assign_ResponseContainsTechnicianNameAndAssignedAt()
    {
        var serviceOrder = await _admin.CreateServiceOrderAsync();
        var technicianId = await _admin.CreateUserAsync("Technician", "Ayşe Usta");

        var response = await _admin.AssignTechnicianAsync(serviceOrder.ServiceOrderId, technicianId);

        var updated = await response.Content.ReadFromJsonAsync<ServiceOrderResponse>();
        Assert.NotNull(updated!.AssignedTechnician);
        Assert.Equal(technicianId, updated.AssignedTechnician.TechnicianId);
        Assert.Equal("Ayşe Usta", updated.AssignedTechnician.FullName);
        Assert.NotEqual(default, updated.AssignedTechnician.AssignedAt);
    }

    [Fact]
    public async Task GetById_Unassigned_HasNullAssignedTechnician()
    {
        var serviceOrder = await _admin.CreateServiceOrderAsync();

        var fetched = await _admin.GetFromJsonAsync<ServiceOrderResponse>(
            $"/api/ServiceOrders/{serviceOrder.ServiceOrderId}");

        Assert.Null(fetched!.AssignedTechnician);
    }

    [Fact]
    public async Task GetAll_ListItemsContainAssignedTechnicianName()
    {
        var assigned = await _admin.CreateServiceOrderAsync();
        var unassigned = await _admin.CreateServiceOrderAsync();
        var technicianId = await _admin.CreateUserAsync("Technician", "Listede Görünen Usta");
        (await _admin.AssignTechnicianAsync(assigned.ServiceOrderId, technicianId)).EnsureSuccessStatusCode();

        var list = await _admin.GetFromJsonAsync<List<ServiceOrderListItemResponse>>("/api/ServiceOrders");

        var assignedItem = Assert.Single(list!, o => o.ServiceOrderId == assigned.ServiceOrderId);
        Assert.Equal("Listede Görünen Usta", assignedItem.AssignedTechnician!.FullName);

        var unassignedItem = Assert.Single(list!, o => o.ServiceOrderId == unassigned.ServiceOrderId);
        Assert.Null(unassignedItem.AssignedTechnician);
    }

    [Fact]
    public async Task Assign_SameTechnicianAgain_Returns409()
    {
        var serviceOrder = await _admin.CreateServiceOrderAsync();
        var technicianId = await _admin.CreateUserAsync("Technician");
        (await _admin.AssignTechnicianAsync(serviceOrder.ServiceOrderId, technicianId)).EnsureSuccessStatusCode();

        var response = await _admin.AssignTechnicianAsync(serviceOrder.ServiceOrderId, technicianId);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Assign_UserIsNotTechnician_Returns400()
    {
        var serviceOrder = await _admin.CreateServiceOrderAsync();
        var receptionistId = await _admin.CreateUserAsync("Receptionist");

        var response = await _admin.AssignTechnicianAsync(serviceOrder.ServiceOrderId, receptionistId);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);

        var problem = await response.Content.ReadFromJsonAsync<ProblemDetails>();
        Assert.Equal("Invalid technician.", problem!.Title);
    }

    [Fact]
    public async Task Assign_AsTechnician_Returns403()
    {
        var serviceOrder = await _admin.CreateServiceOrderAsync();
        var technician = _factory.CreateClientAs("Technician");

        var response = await technician.AssignTechnicianAsync(serviceOrder.ServiceOrderId, Guid.NewGuid());

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    // ---------- Teknisyenin iş listesi ----------

    [Fact]
    public async Task GetMy_ReturnsOnlyActiveOrdersAssignedToTechnician_OldestFirst()
    {
        var technician1 = await _admin.CreateUserAsync("Technician");
        var technician2 = await _admin.CreateUserAsync("Technician");

        var first = await _admin.CreateServiceOrderAsync();
        var second = await _admin.CreateServiceOrderAsync();
        var reassigned = await _admin.CreateServiceOrderAsync();
        var canceled = await _admin.CreateServiceOrderAsync();

        foreach (var order in new[] { first, second, reassigned, canceled })
        {
            (await _admin.AssignTechnicianAsync(order.ServiceOrderId, technician1)).EnsureSuccessStatusCode();
        }

        (await _admin.AssignTechnicianAsync(reassigned.ServiceOrderId, technician2)).EnsureSuccessStatusCode();
        (await _admin.ChangeStatusAsync(canceled.ServiceOrderId, "Canceled")).EnsureSuccessStatusCode();

        var technicianClient = _factory.CreateClientAs("Technician", technician1);
        var myOrders = await technicianClient.GetFromJsonAsync<List<ServiceOrderListItemResponse>>(
            "/api/ServiceOrders/my");

        Assert.Equal(
            new[] { first.ServiceOrderId, second.ServiceOrderId },
            myOrders!.Select(o => o.ServiceOrderId));

        Assert.All(myOrders!, o => Assert.Equal(technician1, o.AssignedTechnician!.TechnicianId));
    }

    [Fact]
    public async Task GetMy_AsAdmin_Returns403()
    {
        var response = await _admin.GetAsync("/api/ServiceOrders/my");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }
}
