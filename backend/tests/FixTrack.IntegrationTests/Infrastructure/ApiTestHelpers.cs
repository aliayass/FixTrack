using System.Net.Http.Json;
using FixTrack.Application.DTOs.Customers;
using FixTrack.Application.DTOs.ServiceOrders;
using FixTrack.Application.DTOs.Users;

namespace FixTrack.IntegrationTests.Infrastructure;

/// <summary>
/// Testlerin "Arrange" adımında sık tekrar eden API çağrıları.
/// Her çağrı benzersiz veri üretir; testler birbirinin verisine bağımlı olmaz.
/// </summary>
public static class ApiTestHelpers
{
    public const string TestPassword = "Test12345";

    public static async Task<CustomerResponse> CreateCustomerAsync(
        this HttpClient client,
        string fullName = "Test Müşteri")
    {
        var response = await client.PostAsJsonAsync("/api/Customers", new CreateCustomerRequest
        {
            FullName = fullName,
            PhoneNumber = "05551112233"
        });

        response.EnsureSuccessStatusCode();

        return (await response.Content.ReadFromJsonAsync<CustomerResponse>())!;
    }

    public static async Task<ServiceOrderResponse> CreateServiceOrderAsync(this HttpClient client)
    {
        var customer = await client.CreateCustomerAsync();

        return await client.CreateServiceOrderAsync(customer.CustomerId);
    }

    /// <summary>Var olan bir müşteri için servis kaydı oluşturur.</summary>
    public static async Task<ServiceOrderResponse> CreateServiceOrderAsync(
        this HttpClient client,
        Guid customerId)
    {
        var response = await client.PostAsJsonAsync("/api/ServiceOrders", new CreateServiceOrderRequest
        {
            CustomerId = customerId,
            DeviceType = "Laptop",
            Brand = "TestBrand",
            Model = "TestModel",
            PhysicalCondition = "Çizik yok",
            CustomerComplaint = "Açılmıyor"
        });

        response.EnsureSuccessStatusCode();

        return (await response.Content.ReadFromJsonAsync<ServiceOrderResponse>())!;
    }

    /// <summary>
    /// Users API üzerinden gerçek bir Identity kullanıcısı oluşturur ve ID'sini döner.
    /// Atama gibi işlemler kullanıcının veritabanında gerçekten var olmasını gerektirir.
    /// </summary>
    public static async Task<Guid> CreateUserAsync(
        this HttpClient adminClient,
        string role,
        string fullName = "Test Personel")
    {
        var response = await adminClient.PostAsJsonAsync("/api/Users", new CreateUserRequest
        {
            FullName = fullName,
            Email = $"{role.ToLowerInvariant()}-{Guid.NewGuid():N}@fixtrack.test",
            Password = TestPassword,
            Role = role
        });

        response.EnsureSuccessStatusCode();

        return (await response.Content.ReadFromJsonAsync<UserResponse>())!.UserId;
    }

    public static Task<HttpResponseMessage> UpdateUserAsync(
        this HttpClient adminClient,
        Guid userId,
        string fullName,
        string role,
        bool isActive)
    {
        return adminClient.PutAsJsonAsync($"/api/Users/{userId}", new UpdateUserRequest
        {
            FullName = fullName,
            Role = role,
            IsActive = isActive
        });
    }

    public static Task<HttpResponseMessage> ChangeStatusAsync(
        this HttpClient client,
        Guid serviceOrderId,
        string newStatus,
        string? note = null)
    {
        return client.PatchAsJsonAsync(
            $"/api/ServiceOrders/{serviceOrderId}/status",
            new { newStatus, note });
    }

    public static Task<HttpResponseMessage> AssignTechnicianAsync(
        this HttpClient client,
        Guid serviceOrderId,
        Guid technicianId)
    {
        return client.PostAsJsonAsync(
            $"/api/ServiceOrders/{serviceOrderId}/assignments",
            new { technicianId });
    }
}
