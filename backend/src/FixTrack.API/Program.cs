using FixTrack.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity;
using FixTrack.Application.Interfaces.Repositories;
using FixTrack.Application.Interfaces.Services;
using FixTrack.Application.Services;
using FixTrack.Infrastructure.Persistence;
using FixTrack.Infrastructure.Persistence.Repositories;
using Microsoft.EntityFrameworkCore;
using System.Text.Json.Serialization;
using FixTrack.Application.Interfaces.Identity;
using FixTrack.API.ErrorHandling;


var builder = WebApplication.CreateBuilder(args);

// Controller kayıtları
builder.Services.AddControllers()
    .AddJsonOptions(options =>
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter(allowIntegerValues: false)));

// CORS: tarayıcıdaki React uygulamasının API'ye erişebilmesi için.
// İzin verilen origin'ler yapılandırmadan okunur (Development: http://localhost:5173).
// Ayar yoksa (Testing, Production) hiçbir origin'e izin verilmez.
var allowedOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins")
    .Get<string[]>() ?? [];

builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
        policy.WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod());
});

// Hata yönetimi: tüm hata cevapları ProblemDetails formatında
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<ApiExceptionHandler>();

// Razor Pages kayıtları
builder.Services.AddRazorPages();

// Swagger kayıtları
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// Database bağlantısı
var connectionString = builder.Configuration
    .GetConnectionString("DefaultConnection");

builder.Services.AddDbContext<AppDbContext>(options =>
{
    options.UseNpgsql(connectionString);
    options.UseOpenIddict<Guid>();
});
// OpenIddict yapılandırması
builder.Services.AddOpenIddict()

    // OpenIddict veritabanı altyapısı
    .AddCore(options =>
    {
        options.UseEntityFrameworkCore()
            .UseDbContext<AppDbContext>()
            .ReplaceDefaultEntities<Guid>();
    })

    // OpenIddict Authorization Server
    .AddServer(options =>
    {
        // Endpoint adresleri
        options.SetAuthorizationEndpointUris("/connect/authorize");
        options.SetTokenEndpointUris("/connect/token");
        options.SetEndSessionEndpointUris("/connect/logout");

        // Desteklenen OAuth akışları
        options.AllowAuthorizationCodeFlow();
        options.AllowRefreshTokenFlow();

        // Authorization Code akışında PKCE zorunlu
        options.RequireProofKeyForCodeExchange();

        // Desteklenen scope'lar
        options.RegisterScopes(
            "openid",
            "profile",
            "email",
            "roles",
            "offline_access");

        // Token süreleri
        options.SetAccessTokenLifetime(TimeSpan.FromMinutes(15));
        options.SetRefreshTokenLifetime(TimeSpan.FromDays(14));

        // Geliştirme ortamı için sertifikalar
        options.AddDevelopmentEncryptionCertificate();
        options.AddDevelopmentSigningCertificate();

        // ASP.NET Core entegrasyonu
        // Token endpoint passthrough: token verilmeden/yenilenmeden önce kullanıcının hâlâ
        // aktif olduğu ve güncel rolleri AuthorizationController.Exchange içinde kontrol edilir.
        var aspNetCore = options.UseAspNetCore()
            .EnableAuthorizationEndpointPassthrough()
            .EnableTokenEndpointPassthrough()
            .EnableEndSessionEndpointPassthrough();

        // Konteynerde HTTPS yok. HTTP'yi sadece Development'ta kabul et;
        // production'da token'lar asla HTTP üzerinden taşınmamalı.
        if (builder.Environment.IsDevelopment())
        {
            aspNetCore.DisableTransportSecurityRequirement();
        }
    })
    .AddValidation(options =>
    {
        options.UseLocalServer();
        options.UseAspNetCore();
    });

builder.Services.AddDataProtection();

// Identity yapılandırması
builder.Services.AddIdentityCore<ApplicationUser>(options =>
{
    // Kullanıcı ayarları
    options.User.RequireUniqueEmail = true;

    // Giriş öncesi IUserConfirmation sorulur; ActiveUserConfirmation pasif kullanıcıyı reddeder.
    options.SignIn.RequireConfirmedAccount = true;

    // Parola politikası
    options.Password.RequiredLength = 8;
    options.Password.RequireDigit = true;
    options.Password.RequireLowercase = true;
    options.Password.RequireUppercase = true;
    options.Password.RequireNonAlphanumeric = false;

    // Hesap kilitleme politikası
    options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
    options.Lockout.MaxFailedAccessAttempts = 5;
    options.Lockout.AllowedForNewUsers = true;
})
.AddRoles<IdentityRole<Guid>>()
.AddEntityFrameworkStores<AppDbContext>()
.AddDefaultTokenProviders()
.AddSignInManager();

builder.Services
    .AddAuthentication(IdentityConstants.ApplicationScheme)
    .AddIdentityCookies();

builder.Services.ConfigureApplicationCookie(options =>
{
    options.LoginPath = "/Account/Login";
    options.LogoutPath = "/Account/Logout";

    options.Cookie.HttpOnly = true;
    options.Cookie.Name = "FixTrack.Auth";
    options.ExpireTimeSpan = TimeSpan.FromHours(8);
    options.SlidingExpiration = true;
});


builder.Services.AddAuthorization();

// Dependency Injection kayıtları
builder.Services.AddScoped<ICustomerRepository, CustomerRepository>();
builder.Services.AddScoped<ICustomerService, CustomerService>();
builder.Services.AddScoped<IServiceOrderRepository, ServiceOrderRepository>();
builder.Services.AddScoped<IServiceOrderService, ServiceOrderService>();
builder.Services.AddScoped<IUserRoleService, UserRoleService>();
builder.Services.AddScoped<IUserDirectory, UserDirectory>();
builder.Services.AddScoped<IUserConfirmation<ApplicationUser>, ActiveUserConfirmation>();

var app = builder.Build();

// Middleware

// Exception'ları ApiExceptionHandler'a yönlendirir; pipeline'ın en başında olmalı.
app.UseExceptionHandler();

// Gövdesi boş hata cevaplarına (ör. [Authorize] kaynaklı 401/403) ProblemDetails ekler.
app.UseStatusCodePages();

if (app.Environment.IsDevelopment())
{
    // Development'ta veritabanı şeması başlangıçta güncellenir (yerel geliştirme ve docker-compose için).
    // Production'da migration'lar ayrı ve kontrollü bir adımda uygulanmalıdır.
    using (var scope = app.Services.CreateScope())
    {
        var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await dbContext.Database.MigrateAsync();
    }

    await IdentityRoleSeeder.SeedAsync(app.Services);

    await BootstrapAdminSeeder.SeedAsync(
       app.Services,
       app.Configuration);

    await OpenIddictClientSeeder.SeedAsync(app.Services);

    // Veritabanı boşsa gerçekçi demo verisi (personel, müşteri, servis kayıtları).
    // Personel şifresi DemoData:StaffPassword yapılandırmasından okunur; yoksa atlanır.
    await DemoDataSeeder.SeedAsync(app.Services, app.Configuration);

    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();

// Kimlik doğrulamadan önce: tarayıcının preflight (OPTIONS) isteği token taşımaz,
// CORS bu isteği yetkilendirmeye gelmeden cevaplamalı.
app.UseCors("Frontend");

app.UseAuthentication();

app.UseAuthorization();

app.MapControllers();

app.MapRazorPages();

app.Run();