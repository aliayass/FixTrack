using FixTrack.Infrastructure.Identity;
using FixTrack.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OpenIddict.Validation.AspNetCore;
using Testcontainers.PostgreSql;

namespace FixTrack.IntegrationTests.Infrastructure;

/// <summary>
/// API'yi test içinde gerçekten ayağa kaldırır.
/// - Docker'da geçici bir PostgreSQL başlatır ve migration'ları uygular.
/// - OpenIddict token doğrulamasını TestAuthHandler ile değiştirir.
/// Tüm test sınıfları bu nesneyi paylaşır (bkz. ApiCollection).
/// </summary>
public sealed class FixTrackApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    // docker-compose.yml ile aynı imaj.
    private readonly PostgreSqlContainer _database = new PostgreSqlBuilder("postgres:18-alpine")
        .Build();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        // "Development" olmadığı için Program.cs'teki seed ve Swagger adımları çalışmaz.
        builder.UseEnvironment("Testing");

        // API, geçici test veritabanına bağlanır.
        builder.UseSetting(
            "ConnectionStrings:DefaultConnection",
            _database.GetConnectionString());

        builder.ConfigureTestServices(services =>
        {
            // Controller'lar OpenIddict scheme'ini kullanıyor. Scheme'in adı aynı kalır,
            // ama isteği doğrulayan sınıf TestAuthHandler olur.
            services.PostConfigure<AuthenticationOptions>(options =>
            {
                var scheme = options.Schemes.Single(s =>
                    s.Name == OpenIddictValidationAspNetCoreDefaults.AuthenticationScheme);

                scheme.HandlerType = typeof(TestAuthHandler);
            });
        });
    }

    public async Task InitializeAsync()
    {
        await _database.StartAsync();

        using var scope = Services.CreateScope();

        var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await dbContext.Database.MigrateAsync();

        // Teknisyen kontrolü gibi işlemler rollerin var olmasını gerektirir.
        await IdentityRoleSeeder.SeedAsync(Services);
    }

    public new async Task DisposeAsync()
    {
        await base.DisposeAsync();
        await _database.DisposeAsync();
    }

    /// <summary>
    /// Belirtilen rol ve kullanıcı ID'si ile giriş yapmış gibi istek atan bir HttpClient döner.
    /// </summary>
    public HttpClient CreateClientAs(string role, Guid? userId = null)
    {
        var client = CreateClient();

        client.DefaultRequestHeaders.Add(
            TestAuthHandler.UserIdHeader,
            (userId ?? Guid.NewGuid()).ToString());

        client.DefaultRequestHeaders.Add(TestAuthHandler.RoleHeader, role);

        return client;
    }
}
