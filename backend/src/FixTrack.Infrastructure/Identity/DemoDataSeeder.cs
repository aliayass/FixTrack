using FixTrack.Domain.Entities;
using FixTrack.Domain.Enums;
using FixTrack.Infrastructure.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace FixTrack.Infrastructure.Identity;

/// <summary>
/// Development ortamı için gerçekçi demo verisi: personel, müşteriler, servis kayıtları,
/// durum geçmişi ve atamalar.
/// - Yalnızca veritabanında hiç müşteri yoksa çalışır; mevcut veriye dokunmaz.
/// - Durum değişiklikleri ve atamalar Domain metotlarıyla (ChangeStatus, AssignTechnician) yapılır;
///   böylece iş kuralları ve servis defteri tutarlı kalır.
/// - Domain'de "şimdi" olarak atanan zaman damgaları (kabul, geçmiş, atama) kayıttan önce
///   EF üzerinden geçmiş tarihlere çekilir; gün sayaçları ve gecikme göstergeleri anlamlı olur.
/// - Demo personelin şifresi koda yazılmaz: DemoData:StaffPassword yapılandırmasından okunur.
/// </summary>
public static class DemoDataSeeder
{
    private const string Admin = "Admin";
    private const string Receptionist = "Receptionist";
    private const string Technician = "Technician";

    private sealed record StaffSeed(string Key, string FullName, string Email, string Role, bool IsActive = true);

    private sealed record CustomerSeed(string FullName, string Phone, string? Email, int CreatedDaysAgo);

    // Bir servis kaydının hikâyesi: kabulden itibaren saat cinsinden olaylar.
    private abstract record Step(double HoursAfterReceived);
    private sealed record StatusStep(double HoursAfterReceived, ServiceStatus Status, string By, string? Note) : Step(HoursAfterReceived);
    private sealed record AssignStep(double HoursAfterReceived, string Technician, string By) : Step(HoursAfterReceived);

    private sealed record OrderSeed(
        int Customer,
        double ReceivedDaysAgo,
        string ReceivedBy,
        string DeviceType,
        string Brand,
        string Model,
        string? SerialNumber,
        string PhysicalCondition,
        string Complaint,
        string? Accessories,
        Step[] Steps);

    private static readonly StaffSeed[] Staff =
    [
        new("ayse", "Ayşe Kaya", "ayse.kaya@fixtrack.local", Receptionist),
        new("murat", "Murat Demir", "murat.demir@fixtrack.local", Receptionist),
        new("emre", "Emre Aksoy", "emre.aksoy@fixtrack.local", Technician),
        new("burcu", "Burcu Tan", "burcu.tan@fixtrack.local", Technician),
        // İşten ayrılmış teknisyen: geçmiş kayıtlarda adı görünür, giriş yapamaz, iş atanamaz.
        new("okan", "Okan Demirci", "okan.demirci@fixtrack.local", Technician, IsActive: false),
    ];

    private static readonly CustomerSeed[] Customers =
    [
        new("Ahmet Yıldız", "0532 418 27 65", "ahmet.yildiz@gmail.com", 58),
        new("Zeynep Arslan", "0541 902 13 48", "zeynep.arslan@outlook.com", 52),
        new("Mehmet Öztürk", "0555 307 64 21", null, 47),
        new("Elif Çelik", "0533 761 05 92", "elif.celik@gmail.com", 40),
        new("Burak Şahin", "0507 248 39 16", null, 36),
        new("Selin Aydın", "0544 615 80 37", "selin.aydin@yahoo.com", 31),
        new("Can Koç", "0536 492 71 58", "can.koc@gmail.com", 27),
        new("Deniz Kurt", "0552 183 46 09", null, 22),
        new("Fatma Polat", "0538 970 22 64", "fatma.polat@hotmail.com", 18),
        new("Kerem Erdoğan", "0545 326 91 73", "kerem.erdogan@gmail.com", 12),
        new("Merve Güneş", "0531 854 07 39", null, 7),
        new("Oğuzhan Yalçın", "0506 739 58 12", "oguzhan.yalcin@gmail.com", 3),
    ];

    // Müşteri numaraları Customers dizisindeki sıradır (0'dan başlar).
    private static readonly OrderSeed[] Orders =
    [
        // ---------- Teslim edildi ----------
        new(0, 34, "ayse", "Laptop", "Lenovo", "ThinkPad T14 Gen 2", "PF3K8Z1A", "Kasa sağlam, alt kapakta hafif çizik", "Klavyede bazı tuşlar basmıyor (E, R, T).", "Şarj adaptörü",
        [
            new AssignStep(1, "okan", "ayse"),
            new StatusStep(5, ServiceStatus.Diagnosed, "okan", "Klavye flex kablosu hasarlı, klavye değişimi gerekiyor."),
            new StatusStep(6, ServiceStatus.WaitingForApproval, "okan", "Klavye değişimi için 1.850 TL teklif iletildi."),
            new StatusStep(30, ServiceStatus.Repairing, "ayse", "Müşteri telefonla onay verdi."),
            new StatusStep(52, ServiceStatus.ReadyForPickup, "okan", "Klavye değiştirildi, tüm tuşlar test edildi."),
            new StatusStep(75, ServiceStatus.Delivered, "ayse", "Cihaz müşteriye teslim edildi."),
        ]),
        new(1, 26, "murat", "Telefon", "Apple", "iPhone 12", "F17DK2X9P0", "Ön camda çatlak", "Ekran kırık, dokunmatik yer yer çalışmıyor.", "Kılıf",
        [
            new AssignStep(0.5, "emre", "murat"),
            new StatusStep(3, ServiceStatus.Diagnosed, "emre", "Ekran paneli değişmeli, Face ID sağlam."),
            new StatusStep(3.5, ServiceStatus.Repairing, "emre", "Müşteri kabul sırasında onay vermişti, onarıma geçildi."),
            new StatusStep(26, ServiceStatus.ReadyForPickup, "emre", "Yeni ekran takıldı, kalibrasyon yapıldı."),
            new StatusStep(50, ServiceStatus.Delivered, "murat", null),
        ]),
        new(4, 15, "ayse", "Oyun konsolu", "Sony", "PlayStation 5", "E01-1234567", "Kasa sağlam", "Aşırı ısınıyor, fan çok sesli çalışıyor.", "Güç kablosu",
        [
            new AssignStep(2, "burcu", "ayse"),
            new StatusStep(20, ServiceStatus.Diagnosed, "burcu", "Fan tozla tıkanmış, termal macun kurumuş."),
            new StatusStep(21, ServiceStatus.Repairing, "burcu", "Bakım ücretine müşteri kabulde onay vermişti."),
            new StatusStep(30, ServiceStatus.ReadyForPickup, "burcu", "Genel temizlik ve termal macun yenilendi; yük testi yapıldı."),
            new StatusStep(70, ServiceStatus.Delivered, "ayse", "Müşteriye teslim edildi."),
        ]),

        // ---------- İptal ----------
        new(2, 21, "murat", "Tablet", "Samsung", "Galaxy Tab A8", null, "Kasa köşesinde ezik", "Cihaz hiç açılmıyor.", null,
        [
            new AssignStep(1, "emre", "murat"),
            new StatusStep(8, ServiceStatus.Diagnosed, "emre", "Anakart arızası; onarım maliyeti cihaz değerine yakın."),
            new StatusStep(9, ServiceStatus.WaitingForApproval, "emre", "Anakart değişimi için 3.400 TL teklif."),
            new StatusStep(40, ServiceStatus.Canceled, "murat", "Müşteri fiyatı onaylamadı, cihazı işlem yapılmadan geri aldı."),
        ]),
        new(6, 4, "ayse", "Yazıcı", "HP", "LaserJet Pro M15w", "VNC3R12345", "Kasa sağlam", "Kağıt sıkıştırıyor.", "Güç kablosu, USB kablosu",
        [
            new StatusStep(3, ServiceStatus.Canceled, "ayse", "Müşteri garanti kapsamında yetkili servise götürmeye karar verdi."),
        ]),

        // ---------- Teslime hazır ----------
        new(3, 6, "ayse", "Laptop", "Apple", "MacBook Air M1", "C02DM1ABQ6L4", "Kasa sağlam", "Batarya çok çabuk bitiyor, 1 saat dayanıyor.", "Şarj adaptörü",
        [
            new AssignStep(1, "burcu", "ayse"),
            new StatusStep(6, ServiceStatus.Diagnosed, "burcu", "Batarya sağlığı %61; batarya değişimi gerekiyor."),
            new StatusStep(7, ServiceStatus.WaitingForApproval, "burcu", "Batarya değişimi için 4.200 TL teklif."),
            new StatusStep(28, ServiceStatus.Repairing, "ayse", "Müşteri e-posta ile onayladı."),
            new StatusStep(96, ServiceStatus.ReadyForPickup, "burcu", "Orijinal batarya takıldı, döngü sayısı sıfırlandı."),
        ]),
        new(8, 3, "murat", "Telefon", "Xiaomi", "Redmi Note 11", null, "Arka kapakta çizikler", "Şarj soketi gevşek, şarj olmuyor.", "Şarj kablosu",
        [
            new AssignStep(1, "emre", "murat"),
            new StatusStep(4, ServiceStatus.Diagnosed, "emre", "Şarj soketi bozuk."),
            new StatusStep(4.5, ServiceStatus.Repairing, "emre", null),
            new StatusStep(30, ServiceStatus.ReadyForPickup, "emre", "Şarj soketi değiştirildi, hızlı şarj test edildi."),
        ]),

        // ---------- Tamirde ----------
        new(5, 9, "ayse", "Laptop", "Asus", "ROG Strix G15", "M9NRKD012345", "Menteşe gevşek", "Ekran menteşesi kırık, ekran sallanıyor.", "Şarj adaptörü, çanta",
        [
            new AssignStep(1, "okan", "ayse"),
            new StatusStep(10, ServiceStatus.Diagnosed, "okan", "Sol menteşe ve menteşe yuvası kırık."),
            new StatusStep(11, ServiceStatus.WaitingForApproval, "okan", "Menteşe ve kasa onarımı için 2.300 TL teklif."),
            new StatusStep(34, ServiceStatus.Repairing, "murat", "Müşteri onayladı; parça siparişi verildi."),
            // Okan işten ayrılınca iş Burcu'ya devredildi (yeniden atama).
            new AssignStep(80, "burcu", "ayse"),
        ]),
        new(9, 2, "murat", "Masaüstü", "Monster", "Tulpar Desktop", null, "Kasa sağlam", "Bilgisayar açılıyor ama görüntü gelmiyor.", null,
        [
            new AssignStep(1, "burcu", "murat"),
            new StatusStep(5, ServiceStatus.Diagnosed, "burcu", "Ekran kartı arızalı değil; RAM modülü hatalı."),
            new StatusStep(6, ServiceStatus.Repairing, "burcu", "RAM değişimi kabulde onaylanmıştı."),
        ]),
        new(1, 1.5, "ayse", "Akıllı saat", "Apple", "Watch Series 7", null, "Ekranda çizik", "Saat şarj olmuyor.", "Şarj kablosu",
        [
            new AssignStep(0.5, "emre", "ayse"),
            new StatusStep(3, ServiceStatus.Diagnosed, "emre", "Şarj bobini temassız; temizlik ve test yapılacak."),
            new StatusStep(4, ServiceStatus.Repairing, "emre", null),
        ]),

        // ---------- Onay bekliyor ----------
        new(7, 5, "murat", "Telefon", "Samsung", "Galaxy S21", "R58R12ABCDE", "Arka cam kırık", "Arka kamera bulanık çekiyor.", "Kılıf",
        [
            new AssignStep(1, "emre", "murat"),
            new StatusStep(7, ServiceStatus.Diagnosed, "emre", "Ana kamera modülünde odak motoru arızalı."),
            new StatusStep(8, ServiceStatus.WaitingForApproval, "emre", "Kamera modülü + arka cam için 3.150 TL teklif iletildi."),
        ]),
        new(10, 2.5, "ayse", "Laptop", "HP", "Pavilion 15", "5CD1234ABC", "Kasada ezik", "Bilgisayar çok yavaş, fan sürekli çalışıyor.", "Şarj adaptörü",
        [
            new AssignStep(1, "burcu", "ayse"),
            new StatusStep(6, ServiceStatus.Diagnosed, "burcu", "HDD sağlığı kötü; SSD'ye geçiş ve temizlik öneriliyor."),
            new StatusStep(7, ServiceStatus.WaitingForApproval, "burcu", "512 GB SSD + kurulum için 2.600 TL teklif."),
        ]),

        // ---------- Teşhis edildi ----------
        new(11, 1, "murat", "Tablet", "Apple", "iPad Air (5. nesil)", null, "Kasa sağlam", "Ses gelmiyor, hoparlörler çalışmıyor.", "Kalem",
        [
            new AssignStep(0.5, "emre", "murat"),
            new StatusStep(5, ServiceStatus.Diagnosed, "emre", "Hoparlör kablosu kopuk."),
        ]),
        new(0, 3, "ayse", "Telefon", "Apple", "iPhone 13", "G6TZ2ABCD1", "Ekranda çizik", "Face ID çalışmıyor.", null,
        [
            new AssignStep(2, "burcu", "ayse"),
            new StatusStep(9, ServiceStatus.Diagnosed, "burcu", "TrueDepth kamera modülü arızalı; orijinal parça gerekecek."),
        ]),

        // ---------- Teslim alındı ----------
        // 9 gündür bekleyen ve atanmamış iş: panoda "7 günü aşan" ve "Atanmamış iş" uyarılarında görünür.
        new(3, 9, "murat", "Yazıcı", "Canon", "PIXMA G3410", null, "Kasa sağlam", "Renkli baskı alamıyor, siyah baskı soluk.", "Güç kablosu", []),
        new(6, 0.6, "ayse", "Laptop", "Dell", "Inspiron 15 3520", "7HJK2M3", "Çizikler mevcut", "Wi-Fi bağlantısı sürekli kopuyor.", "Şarj adaptörü",
        [
            new AssignStep(0.2, "emre", "ayse"),
        ]),
        new(4, 0.2, "murat", "Oyun konsolu", "Nintendo", "Switch OLED", null, "Kasa sağlam", "Sol Joy-Con kendi kendine hareket ediyor (drift).", "Joy-Con'lar, kutu", []),
        new(2, 0.1, "ayse", "Telefon", "Huawei", "P30 Lite", null, "Ekran kırık", "Telefon suya düştü, açılmıyor.", null, []),
    ];

    public static async Task SeedAsync(
        IServiceProvider services,
        IConfiguration configuration)
    {
        using var scope = services.CreateScope();

        var logger = scope.ServiceProvider
            .GetRequiredService<ILoggerFactory>()
            .CreateLogger(typeof(DemoDataSeeder));

        var context = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        if (await context.Customers.AnyAsync())
        {
            // Veritabanında veri var: demo verisi asla mevcut verinin üzerine yazılmaz.
            return;
        }

        var password = configuration["DemoData:StaffPassword"];

        if (string.IsNullOrWhiteSpace(password))
        {
            logger.LogWarning(
                "Demo verisi oluşturulmadı: DemoData:StaffPassword yapılandırılmamış.");
            return;
        }

        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();

        var users = await CreateStaffAsync(userManager, password);

        // Bootstrap Admin de kayıtlarda "işlemi yapan" olarak kullanılabilir.
        var adminEmail = configuration["BootstrapAdmin:Email"];
        var admin = adminEmail is null ? null : await userManager.FindByEmailAsync(adminEmail);
        if (admin is not null)
        {
            users["admin"] = admin.Id;
        }

        var now = DateTime.UtcNow;

        var customers = Customers
            .Select(seed => new Customer
            {
                FullName = seed.FullName,
                PhoneNumber = seed.Phone,
                Email = seed.Email
            })
            .ToList();

        context.Customers.AddRange(customers);

        for (var i = 0; i < customers.Count; i++)
        {
            context.Entry(customers[i]).Property(c => c.CreatedAt).CurrentValue =
                now.AddDays(-Customers[i].CreatedDaysAgo);
        }

        foreach (var seed in Orders)
        {
            AddServiceOrder(context, seed, customers[seed.Customer], users, now);
        }

        await context.SaveChangesAsync();

        logger.LogInformation(
            "Demo verisi oluşturuldu: {StaffCount} personel, {CustomerCount} müşteri, {OrderCount} servis kaydı.",
            Staff.Length,
            customers.Count,
            Orders.Length);
    }

    private static async Task<Dictionary<string, Guid>> CreateStaffAsync(
        UserManager<ApplicationUser> userManager,
        string password)
    {
        var users = new Dictionary<string, Guid>();

        foreach (var seed in Staff)
        {
            var user = await userManager.FindByEmailAsync(seed.Email);

            if (user is null)
            {
                user = new ApplicationUser
                {
                    UserName = seed.Email,
                    Email = seed.Email,
                    EmailConfirmed = true,
                    FullName = seed.FullName,
                    IsActive = seed.IsActive
                };

                var result = await userManager.CreateAsync(user, password);

                if (!result.Succeeded)
                {
                    var errors = string.Join(", ", result.Errors.Select(e => e.Description));
                    throw new InvalidOperationException(
                        $"Demo personel oluşturulamadı ({seed.Email}): {errors}");
                }

                await userManager.AddToRoleAsync(user, seed.Role);
            }

            users[seed.Key] = user.Id;
        }

        return users;
    }

    private static void AddServiceOrder(
        AppDbContext context,
        OrderSeed seed,
        Customer customer,
        IReadOnlyDictionary<string, Guid> users,
        DateTime now)
    {
        var receivedAt = now.AddDays(-seed.ReceivedDaysAgo);
        var receivedBy = users[seed.ReceivedBy];

        var order = new ServiceOrder
        {
            ServiceNumber = $"SRV-{receivedAt:yyyyMMdd}-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}",
            CustomerId = customer.CustomerId,
            Customer = customer,
            CreatedByUserId = receivedBy,
            DeviceType = seed.DeviceType,
            Brand = seed.Brand,
            Model = seed.Model,
            SerialNumber = seed.SerialNumber,
            PhysicalCondition = seed.PhysicalCondition,
            CustomerComplaint = seed.Complaint,
            ReceivedAccessories = seed.Accessories
        };

        // Uygulamadaki gibi: kayıt açılırken ilk durum geçmişi yazılır.
        var firstHistory = new ServiceStatusHistory
        {
            ServiceOrderId = order.ServiceOrderId,
            PreviousStatus = null,
            NewStatus = ServiceStatus.Received,
            ChangedByUserId = receivedBy,
            Note = "Servis kaydı oluşturuldu."
        };
        order.StatusHistories.Add(firstHistory);

        // Domain metotları "şimdi"yi kullanır; gerçek tarihler kayıttan önce ayarlanmak üzere toplanır.
        var historyTimes = new List<(ServiceStatusHistory History, DateTime At)> { (firstHistory, receivedAt) };
        var assignmentTimes = new List<(ServiceOrderAssignment Assignment, DateTime At)>();
        var unassignmentTimes = new List<(ServiceOrderAssignment Assignment, DateTime At)>();
        DateTime? deliveredAt = null;

        foreach (var step in seed.Steps)
        {
            var at = receivedAt.AddHours(step.HoursAfterReceived);

            switch (step)
            {
                case StatusStep status:
                    order.ChangeStatus(status.Status, users[status.By], status.Note);
                    historyTimes.Add((order.StatusHistories.Last(), at));

                    if (status.Status == ServiceStatus.Delivered)
                    {
                        deliveredAt = at;
                    }

                    break;

                case AssignStep assign:
                    var previous = order.GetActiveAssignment();
                    order.AssignTechnician(users[assign.Technician], users[assign.By]);
                    assignmentTimes.Add((order.GetActiveAssignment()!, at));

                    if (previous is not null)
                    {
                        unassignmentTimes.Add((previous, at));
                    }

                    break;
            }
        }

        context.ServiceOrders.Add(order);

        context.Entry(order).Property(o => o.ReceivedAt).CurrentValue = receivedAt;

        if (deliveredAt.HasValue)
        {
            order.DeliveredAt = deliveredAt;
        }

        foreach (var (history, at) in historyTimes)
        {
            context.Entry(history).Property(h => h.ChangedAt).CurrentValue = at;
        }

        foreach (var (assignment, at) in assignmentTimes)
        {
            assignment.AssignedAt = at;
        }

        foreach (var (assignment, at) in unassignmentTimes)
        {
            assignment.UnassignedAt = at;
        }
    }
}
