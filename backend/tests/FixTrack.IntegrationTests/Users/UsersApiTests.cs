using System.Net;
using System.Net.Http.Json;
using FixTrack.Application.DTOs.Users;
using FixTrack.IntegrationTests.Infrastructure;
using Microsoft.AspNetCore.Mvc;

namespace FixTrack.IntegrationTests.Users;

[Collection(ApiCollection.Name)]
public class UsersApiTests
{
    private readonly FixTrackApiFactory _factory;
    private readonly HttpClient _admin;

    public UsersApiTests(FixTrackApiFactory factory)
    {
        _factory = factory;
        _admin = factory.CreateClientAs("Admin");
    }

    // ---------- Oluşturma ve listeleme ----------

    [Fact]
    public async Task Create_AsAdmin_UserIsListedWithFullNameAndActive()
    {
        var technicianId = await _admin.CreateUserAsync("Technician", "Mehmet Usta");

        var technicians = await _admin.GetFromJsonAsync<List<UserResponse>>("/api/Users?role=Technician");

        var technician = Assert.Single(technicians!, u => u.UserId == technicianId);
        Assert.Equal("Mehmet Usta", technician.FullName);
        Assert.Equal("Technician", technician.Role);
        Assert.True(technician.IsActive);
    }

    [Fact]
    public async Task Create_MissingFullName_Returns400()
    {
        var response = await _admin.PostAsJsonAsync("/api/Users", new
        {
            email = $"noname-{Guid.NewGuid():N}@fixtrack.test",
            password = ApiTestHelpers.TestPassword,
            role = "Technician"
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);

        var problem = await response.Content.ReadFromJsonAsync<ValidationProblemDetails>();
        Assert.Contains("FullName", problem!.Errors.Keys);
    }

    [Fact]
    public async Task Create_DuplicateEmail_Returns400WithIdentityError()
    {
        var request = NewCreateRequest("Technician");
        (await _admin.PostAsJsonAsync("/api/Users", request)).EnsureSuccessStatusCode();

        var response = await _admin.PostAsJsonAsync("/api/Users", request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);

        var problem = await response.Content.ReadFromJsonAsync<ValidationProblemDetails>();
        Assert.Contains("DuplicateUserName", problem!.Errors.Keys);
    }

    [Fact]
    public async Task Create_WeakPassword_Returns400()
    {
        var request = NewCreateRequest("Technician");
        request.Password = "kisa";

        var response = await _admin.PostAsJsonAsync("/api/Users", request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Theory]
    [InlineData("Receptionist")]
    [InlineData("Technician")]
    public async Task Create_AsNonAdmin_Returns403(string role)
    {
        var client = _factory.CreateClientAs(role);

        var response = await client.PostAsJsonAsync("/api/Users", NewCreateRequest("Technician"));

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task GetAll_InvalidRole_Returns400()
    {
        var response = await _admin.GetAsync("/api/Users?role=Manager");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task GetAll_AsTechnician_Returns403()
    {
        var technician = _factory.CreateClientAs("Technician");

        var response = await technician.GetAsync("/api/Users");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    // ---------- Güncelleme ----------

    [Fact]
    public async Task Update_NameRoleAndActive_Returns200AndIsReflectedInList()
    {
        var userId = await _admin.CreateUserAsync("Technician", "Eski Ad");

        var response = await _admin.UpdateUserAsync(userId, "Yeni Ad", "Receptionist", isActive: false);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        // Rol değiştiği için artık Receptionist listesinde, Technician listesinde değil.
        var receptionists = await _admin.GetFromJsonAsync<List<UserResponse>>("/api/Users?role=Receptionist");
        var technicians = await _admin.GetFromJsonAsync<List<UserResponse>>("/api/Users?role=Technician");

        var updated = Assert.Single(receptionists!, u => u.UserId == userId);
        Assert.Equal("Yeni Ad", updated.FullName);
        Assert.False(updated.IsActive);
        Assert.DoesNotContain(technicians!, u => u.UserId == userId);
    }

    [Fact]
    public async Task Update_MissingIsActive_Returns400()
    {
        var userId = await _admin.CreateUserAsync("Technician");

        var response = await _admin.PutAsJsonAsync($"/api/Users/{userId}", new
        {
            fullName = "Ad",
            role = "Technician"
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Update_NotExistingUser_Returns404()
    {
        var response = await _admin.UpdateUserAsync(Guid.NewGuid(), "Ad", "Technician", isActive: true);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Update_AdminDeactivatesOwnAccount_Returns409()
    {
        // İsteği yapan Admin'in veritabanında gerçekten var olması gerekiyor.
        var adminId = await _admin.CreateUserAsync("Admin", "Kendisi");
        var self = _factory.CreateClientAs("Admin", adminId);

        var response = await self.UpdateUserAsync(adminId, "Kendisi", "Admin", isActive: false);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Update_AdminRemovesOwnAdminRole_Returns409()
    {
        var adminId = await _admin.CreateUserAsync("Admin", "Kendisi");
        var self = _factory.CreateClientAs("Admin", adminId);

        var response = await self.UpdateUserAsync(adminId, "Kendisi", "Technician", isActive: true);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Update_AsReceptionist_Returns403()
    {
        var userId = await _admin.CreateUserAsync("Technician");
        var receptionist = _factory.CreateClientAs("Receptionist");

        var response = await receptionist.UpdateUserAsync(userId, "Ad", "Technician", isActive: false);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    // ---------- Pasif kullanıcının etkisi ----------

    [Fact]
    public async Task Assign_InactiveTechnician_Returns400()
    {
        var technicianId = await _admin.CreateUserAsync("Technician");
        (await _admin.UpdateUserAsync(technicianId, "Ayrılan Teknisyen", "Technician", isActive: false))
            .EnsureSuccessStatusCode();
        var serviceOrder = await _admin.CreateServiceOrderAsync();

        var response = await _admin.AssignTechnicianAsync(serviceOrder.ServiceOrderId, technicianId);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    private static CreateUserRequest NewCreateRequest(string role)
    {
        return new CreateUserRequest
        {
            FullName = "Test Personel",
            Email = $"{role.ToLowerInvariant()}-{Guid.NewGuid():N}@fixtrack.test",
            Password = ApiTestHelpers.TestPassword,
            Role = role
        };
    }
}
