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

    [Fact]
    public async Task Create_AsAdmin_Returns201AndUserIsListedInRole()
    {
        var technicianId = await _admin.CreateUserAsync("Technician");

        var technicians = await _admin.GetFromJsonAsync<List<UserResponse>>("/api/Users?role=Technician");

        Assert.Contains(technicians!, u => u.UserId == technicianId && u.Role == "Technician");
    }

    [Fact]
    public async Task Create_DuplicateEmail_Returns400WithIdentityError()
    {
        var request = new CreateUserRequest
        {
            Email = $"duplicate-{Guid.NewGuid():N}@fixtrack.test",
            Password = ApiTestHelpers.TestPassword,
            Role = "Technician"
        };
        (await _admin.PostAsJsonAsync("/api/Users", request)).EnsureSuccessStatusCode();

        var response = await _admin.PostAsJsonAsync("/api/Users", request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);

        var problem = await response.Content.ReadFromJsonAsync<ValidationProblemDetails>();
        Assert.Contains("DuplicateUserName", problem!.Errors.Keys);
    }

    [Fact]
    public async Task Create_WeakPassword_Returns400()
    {
        var response = await _admin.PostAsJsonAsync("/api/Users", new CreateUserRequest
        {
            Email = $"weak-{Guid.NewGuid():N}@fixtrack.test",
            Password = "kisa",
            Role = "Technician"
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Theory]
    [InlineData("Receptionist")]
    [InlineData("Technician")]
    public async Task Create_AsNonAdmin_Returns403(string role)
    {
        var client = _factory.CreateClientAs(role);

        var response = await client.PostAsJsonAsync("/api/Users", new CreateUserRequest
        {
            Email = $"forbidden-{Guid.NewGuid():N}@fixtrack.test",
            Password = ApiTestHelpers.TestPassword,
            Role = "Technician"
        });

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
}
