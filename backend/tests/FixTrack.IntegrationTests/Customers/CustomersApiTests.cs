using System.Net;
using System.Net.Http.Json;
using FixTrack.Application.DTOs.Customers;
using FixTrack.Application.DTOs.ServiceOrders;
using FixTrack.IntegrationTests.Infrastructure;
using Microsoft.AspNetCore.Mvc;

namespace FixTrack.IntegrationTests.Customers;

[Collection(ApiCollection.Name)]
public class CustomersApiTests
{
    private readonly FixTrackApiFactory _factory;

    public CustomersApiTests(FixTrackApiFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task GetCustomers_WithoutAuthentication_Returns401()
    {
        var client = _factory.CreateClient();

        var response = await client.GetAsync("/api/Customers");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task CreateCustomer_AsReceptionist_Returns201AndCustomerCanBeRead()
    {
        var client = _factory.CreateClientAs("Receptionist");

        var createResponse = await client.PostAsJsonAsync("/api/Customers", new CreateCustomerRequest
        {
            FullName = "Ayşe Yılmaz",
            PhoneNumber = "05550000001"
        });

        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);

        var created = await createResponse.Content.ReadFromJsonAsync<CustomerResponse>();
        Assert.NotNull(created);

        // Location header'ındaki adresten aynı müşteri okunabilmeli.
        var getResponse = await client.GetAsync(createResponse.Headers.Location);
        var fetched = await getResponse.Content.ReadFromJsonAsync<CustomerResponse>();

        Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode);
        Assert.Equal("Ayşe Yılmaz", fetched!.FullName);
    }

    [Fact]
    public async Task CreateCustomer_AsTechnician_Returns403()
    {
        var client = _factory.CreateClientAs("Technician");

        var response = await client.PostAsJsonAsync("/api/Customers", new CreateCustomerRequest
        {
            FullName = "Yetkisiz Kayıt",
            PhoneNumber = "05550000002"
        });

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task CreateCustomer_MissingFullName_Returns400ValidationProblem()
    {
        var client = _factory.CreateClientAs("Admin");

        var response = await client.PostAsJsonAsync("/api/Customers", new
        {
            PhoneNumber = "05550000003"
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);

        var problem = await response.Content.ReadFromJsonAsync<ValidationProblemDetails>();
        Assert.NotNull(problem);
        Assert.Contains("FullName", problem.Errors.Keys);
    }

    [Fact]
    public async Task GetCustomer_NotExisting_Returns404ProblemDetails()
    {
        var client = _factory.CreateClientAs("Admin");

        var response = await client.GetAsync($"/api/Customers/{Guid.NewGuid()}");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task DeleteCustomer_WithoutServiceOrders_Returns204()
    {
        var client = _factory.CreateClientAs("Admin");
        var customer = await CreateCustomerAsync(client, "Silinecek Müşteri");

        var response = await client.DeleteAsync($"/api/Customers/{customer.CustomerId}");

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
    }

    [Fact]
    public async Task DeleteCustomer_WithServiceOrders_Returns409ProblemDetails()
    {
        // Arrange: müşteri + bu müşteriye ait bir servis kaydı
        var client = _factory.CreateClientAs("Admin");
        var customer = await CreateCustomerAsync(client, "Servis Kaydı Olan Müşteri");

        var serviceOrderResponse = await client.PostAsJsonAsync("/api/ServiceOrders", new CreateServiceOrderRequest
        {
            CustomerId = customer.CustomerId,
            DeviceType = "Laptop",
            Brand = "TestBrand",
            Model = "TestModel",
            PhysicalCondition = "Çizik yok",
            CustomerComplaint = "Açılmıyor"
        });
        Assert.Equal(HttpStatusCode.Created, serviceOrderResponse.StatusCode);

        // Act
        var response = await client.DeleteAsync($"/api/Customers/{customer.CustomerId}");

        // Assert: 500 değil, ProblemDetails formatında 409
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);

        var problem = await response.Content.ReadFromJsonAsync<ProblemDetails>();
        Assert.NotNull(problem);
        Assert.Equal("Customer cannot be deleted.", problem.Title);
        Assert.True(problem.Extensions.ContainsKey("traceId"));
    }

    private static async Task<CustomerResponse> CreateCustomerAsync(HttpClient client, string fullName)
    {
        var response = await client.PostAsJsonAsync("/api/Customers", new CreateCustomerRequest
        {
            FullName = fullName,
            PhoneNumber = "05551112233"
        });

        response.EnsureSuccessStatusCode();

        return (await response.Content.ReadFromJsonAsync<CustomerResponse>())!;
    }
}
