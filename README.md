# FixTrack

[![CI](https://github.com/aliayass/FixTrack/actions/workflows/ci.yml/badge.svg)](https://github.com/aliayass/FixTrack/actions/workflows/ci.yml)

**FixTrack**, teknik servis ve onarım süreçlerini takip etmek için geliştirilen bir web uygulamasıdır. Projenin amacı; müşteri ve cihaz kayıtlarını, servis emirlerini, teknisyen atamalarını ve servis durum geçmişini tek bir sistem üzerinden yönetebilen, katmanlı mimariye sahip ve ileride genişletilebilecek bir uygulama ortaya çıkarmaktır.

Proje şu anda geliştirme aşamasındadır. Katmanlı backend altyapısı, Customer CRUD API'si, OAuth 2.0 tabanlı kimlik doğrulama ve rol bazlı yetkilendirme, personel kullanıcısı yönetimi ile servis emri oluşturma, listeleme, detay, durum değiştirme, teknisyene atama ve teknisyenin kendi iş listesi tamamlanmıştır. Tüm hata cevapları ProblemDetails formatında döner. Domain kuralları unit testlerle, endpoint'ler gerçek PostgreSQL üzerinde çalışan integration testleriyle doğrulanır. Her PR'da GitHub Actions ile build ve tüm testler otomatik çalışır. API ve PostgreSQL `docker compose up` ile tek komutla ayağa kalkar. React frontend'in statik tasarımı (örnek veriyle) hazırdır; sıradaki adım frontend'in API'ye bağlanmasıdır.

## İçindekiler

- [Projenin Amacı](#projenin-amacı)
- [Planlanan Özellikler](#planlanan-özellikler)
- [Teknolojiler](#teknolojiler)
- [Mimari](#mimari)
- [Proje Yapısı](#proje-yapısı)
- [Şu Ana Kadar Yapılanlar](#şu-ana-kadar-yapılanlar)
- [Geliştirme Yol Haritası](#geliştirme-yol-haritası)
- [Yerel Geliştirme Ortamı](#yerel-geliştirme-ortamı)
- [Veritabanı ve Migration İşlemleri](#veritabanı-ve-migration-işlemleri)
- [Frontend](#frontend)
- [Kimlik Doğrulama](#kimlik-doğrulama)
- [Güvenlik ve Yapılandırma](#güvenlik-ve-yapılandırma)
- [Test ve Derleme](#test-ve-derleme)
- [Git İş Akışı](#git-iş-akışı)

## Projenin Amacı

Teknik servis süreçlerinde müşteri bilgileri, teslim alınan cihazlar, arıza açıklamaları, teknisyen atamaları ve onarımın güncel durumu farklı yerlerde tutulabiliyor. FixTrack, bu süreçleri düzenli ve izlenebilir hâle getirmeyi hedefler.

Uygulamanın temel hedefleri:

- Müşteri bilgilerini merkezi olarak yönetmek.
- Müşterilere ait birden fazla servis emri oluşturabilmek.
- Cihazın marka, model, seri numarası ve fiziksel durum gibi bilgilerini kaydetmek.
- Müşterinin arıza/şikâyet açıklamasını ve teslim ettiği aksesuarları takip etmek.
- Servis emirlerini teknisyenlere atamak ve geçmiş atamaları korumak.
- Servis durumundaki değişiklikleri tarihçesiyle saklamak.
- İlerleyen aşamalarda kullanıcı rolleri ve yetkilendirme ile farklı kullanıcıların kendi sorumluluklarına uygun işlemler yapmasını sağlamak.
- Web arayüzü üzerinden kullanılabilen, API odaklı bir backend sunmak.

FixTrack öncelikle öğrenme ve portföy amacıyla geliştirilmektedir. Bununla birlikte hedef, yalnızca örnek CRUD ekranlarından oluşan bir proje değil; veri ilişkileri, iş kuralları, hata yönetimi, testler ve dağıtım süreçleri düşünülmüş gerçekçi bir uygulama geliştirmektir.

## Planlanan Özellikler

Aşağıdaki özellikler ürünün hedeflenen davranışlarını gösterir. Tamamlanmış olarak işaretlenmeyen özellikler henüz geliştirme planındadır.

### Müşteri Yönetimi

- Müşteri oluşturma, listeleme, detay görüntüleme, güncelleme ve silme.
- Müşterinin servis geçmişine erişme.

### Servis Emri Yönetimi

- Müşteri adına servis emri oluşturma.
- Cihaz ve arıza bilgilerini kaydetme.
- Teşhis, tahmini maliyet ve tahmini teslim tarihi bilgilerini yönetme.
- Servis emrinin mevcut durumunu takip etme.

### Teknisyen Atama

- Servis emrini bir teknisyene atama.
- Aktif atamayı sonlandırıp başka teknisyene atama yapabilme.
- Önceki atama kayıtlarını saklama.

İlk sürümde bir servis emrinin aynı anda en fazla bir aktif teknisyeni olması hedeflenmiştir. Veri modeli, ihtiyaç ortaya çıktığında birden fazla teknisyen desteği eklenebilecek şekilde geliştirilmeye açıktır.

### Servis Durum Geçmişi

- Durum değişikliklerini kaydetme.
- Önceki ve yeni durumu, işlemi yapan kullanıcıyı, zamanı ve isteğe bağlı açıklamayı saklama.
- Servis emrinin geçmiş hareketlerini görüntüleme.

### Kullanıcı ve Yetkilendirme

- Kullanıcı kaydı ve oturum açma.
- Yönetici ve teknisyen gibi roller.
- Kullanıcının rolüne göre endpoint ve işlem yetkilendirmesi.

### Web Arayüzü

- React ve TypeScript tabanlı frontend.
- Müşteri ve servis emri yönetim ekranları.
- Teknisyen atama ve servis durum takibi ekranları.
- Rol bazlı yönetim arayüzü.

## Teknolojiler

### Backend

- **C#** – Uygulama geliştirme dili.
- **.NET 10 / ASP.NET Core Web API** – HTTP API ve uygulama altyapısı.
- **Entity Framework Core 10** – ORM ve veritabanı işlemleri.
- **Npgsql** – PostgreSQL için EF Core sağlayıcısı.
- **ASP.NET Core Identity** – Kullanıcı, parola ve rol yönetimi.
- **OpenIddict** – OAuth 2.0 / OpenID Connect sunucusu ve token doğrulama.
- **Swagger (Swashbuckle)** – Development ortamında API dokümantasyonu ve test arayüzü.
- **xUnit** – Test projesinde kullanılan test altyapısı; kapsamlı testler geliştirme planındadır.

### Veritabanı ve araçlar

- **PostgreSQL 18** – İlişkisel veritabanı.
- **Docker Compose** – Yerel PostgreSQL konteynerini çalıştırmak için.
- **User Secrets** – Yerel geliştirmede API connection string gibi gizli değerleri saklamak için.
- **Visual Studio** – Geliştirme ortamı.
- **Git ve GitHub** – Sürüm kontrolü ve kaynak kod yönetimi.

### Frontend

- **React 19 + TypeScript** – Arayüz.
- **Vite** – Geliştirme sunucusu ve build.
- **Tailwind CSS 4** – Stil (açık/koyu tema, atölye/iş emri görsel dili, IBM Plex yazı tipleri).
- **React Router** – Sayfa yönlendirme.

- **oidc-client-ts / react-oidc-context** – OIDC giriş (Authorization Code + PKCE).

Tüm ekranlar gerçek API'ye bağlıdır; teşhis/teklif ve müşteri onayı ekranları "Yakında" olarak işaretlidir. Ayrıntılar: [Frontend](#frontend).

## Mimari

Backend, sorumlulukları birbirinden ayırmak amacıyla katmanlı bir yapı kullanır.

```text
API
  └── HTTP isteklerini karşılar, servisleri çağırır ve HTTP yanıtlarını üretir.

Application
  └── DTO'ları, interface'leri ve uygulama servislerini içerir.

Domain
  └── Uygulamanın temel entity ve enum tanımlarını içerir.

Infrastructure
  └── EF Core, DbContext, veritabanı eşleştirmeleri ve repository implementasyonlarını içerir.

PostgreSQL
  └── Kalıcı veriyi saklar.
```

### Katmanların sorumlulukları

| Katman | Sorumluluk |
|---|---|
| `FixTrack.Domain` | Temel iş nesneleri (entity'ler) ve enum'lar. Veritabanı veya HTTP ayrıntılarını içermez. |
| `FixTrack.Application` | DTO'lar, servis ve repository interface'leri, uygulama kullanım senaryoları. |
| `FixTrack.Infrastructure` | Application tarafından tanımlanan repository sözleşmelerinin EF Core ile gerçekleştirilmesi, `AppDbContext`, entity konfigürasyonları ve migration'lar. |
| `FixTrack.API` | ASP.NET Core giriş noktası, HTTP endpoint'leri, yapılandırma ve Dependency Injection kayıtları. |
| `FixTrack.Tests` | Uygulama için otomatik testlerin bulunacağı test projesi. |

### Customer işlemi için hedeflenen akış

```text
HTTP Request
    ↓
CustomersController
    ↓
ICustomerService / CustomerService
    ↓
ICustomerRepository
    ↓
CustomerRepository
    ↓
AppDbContext (EF Core)
    ↓
PostgreSQL
```

Controller HTTP katmanıyla, Service uygulama akışıyla, Repository ise veri erişimiyle ilgilenir. Application katmanı somut EF Core implementasyonuna bağımlı değildir; Infrastructure bu interface'leri gerçekleştirir.

## Proje Yapısı

```text
FixTrack/
├── backend/
│   ├── FixTrack.slnx
│   ├── src/
│   │   ├── FixTrack.API/
│   │   ├── FixTrack.Application/
│   │   │   ├── DTOs/
│   │   │   │   └── Customers/
│   │   │   ├── Interfaces/
│   │   │   │   ├── Repositories/
│   │   │   │   └── Services/
│   │   │   └── Services/
│   │   ├── FixTrack.Domain/
│   │   │   ├── Entities/
│   │   │   └── Enums/
│   │   └── FixTrack.Infrastructure/
│   │       └── Persistence/
│   │           ├── Configurations/
│   │           ├── Migrations/
│   │           └── Repositories/
│   └── tests/
│       ├── FixTrack.Tests/              # Unit testler
│       └── FixTrack.IntegrationTests/   # Integration testler
├── frontend/
│   └── src/
│       ├── api/          # API fonksiyonları (şimdilik mock)
│       ├── auth/         # Oturum (şimdilik mock)
│       ├── components/
│       ├── mocks/        # Örnek veri
│       └── pages/
├── docs/                 # ROADMAP.md, DECISIONS.md
├── .github/workflows/    # CI
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

## Şu Ana Kadar Yapılanlar

Bu bölüm, repodaki mevcut geliştirme durumunu özetler.

### Solution ve Katmanlar

- [x] .NET 10 solution oluşturuldu.
- [x] Domain, Application, Infrastructure ve API projeleri oluşturuldu.
- [x] Test projesi solution'a eklendi.
- [x] Projeler arasındaki temel referanslar düzenlendi.

### Domain Modeli

- [x] `Customer` entity'si oluşturuldu.
- [x] `ServiceOrder` entity'si oluşturuldu.
- [x] `ServiceOrderAssignment` entity'si oluşturuldu.
- [x] `ServiceStatusHistory` entity'si oluşturuldu.
- [x] `ApprovalDecision` ve `ServiceStatus` enum'ları oluşturuldu.

### Veritabanı

- [x] PostgreSQL için Docker Compose yapılandırması hazırlandı.
- [x] EF Core PostgreSQL sağlayıcısı eklendi.
- [x] `AppDbContext` oluşturuldu.
- [x] Entity konfigürasyonları `IEntityTypeConfiguration<T>` üzerinden ayrıştırıldı.
- [x] İlk EF Core migration oluşturuldu ve veritabanına uygulandı.
- [x] Tablolar, foreign key ilişkileri ve indeksler kontrol edildi.
- [x] Aktif servis emri atamasının tekil olmasını sağlayan filtreli unique index tanımlandı.
- [x] API connection string'i yerel geliştirme için User Secrets üzerinden yapılandırıldı.

### Customer Uygulama Altyapısı

- [x] `CreateCustomerRequest`, `UpdateCustomerRequest` ve `CustomerResponse` DTO'ları oluşturuldu.
- [x] `ICustomerRepository` interface'i tanımlandı.
- [x] `CustomerRepository` EF Core ile gerçekleştirildi.
- [x] `ICustomerService` interface'i tanımlandı.
- [x] `CustomerService` içerisinde oluşturma, listeleme, ID ile getirme, güncelleme ve silme akışları yazıldı.
- [x] Entity ile response DTO arasındaki dönüşüm eklendi.
- [x] Repository ve Service için Dependency Injection kayıtları eklendi.
- [x] `CustomersController` ile `GET`, `POST`, `PUT`, `DELETE` endpoint'leri eklendi.
- [x] Swagger UI üzerinden endpoint'ler test edilebilir hale getirildi (Development).
- [x] Müşteri listesi ada göre sıralı döner.
- [x] Servis kaydı olan müşteri silinemez (409); servis geçmişi korunur.

### Servis Emri Uygulama Altyapısı

- [x] `CreateServiceOrderRequest`, `ServiceOrderResponse`, `ServiceOrderListItemResponse` ve `ServiceStatusHistoryResponse` DTO'ları oluşturuldu.
- [x] `IServiceOrderRepository` / `ServiceOrderRepository` eklendi.
- [x] `IServiceOrderService` / `ServiceOrderService` eklendi.
- [x] Servis emri `Received` durumuyla oluşturulur; ilk durum geçmişi aynı transaction'da kaydedilir.
- [x] Servis numarası `SRV-{yyyyMMdd}-{6 karakter}` formatında üretilir.
- [x] Oluşturan kullanıcı, access token'daki `sub` claim'inden alınır.
- [x] Servis listesi en yeni kayıt önce döner; `?status=` (geçersiz değer 400) ve `?customerId=` (müşterinin servis geçmişi) filtreleri birlikte kullanılabilir.
- [x] Servis detayı müşteri bilgisi ve durum geçmişiyle birlikte döner (`Include`).
- [x] Durum geçiş kuralları `ServiceOrder` entity'sinde tanımlandı; `Status` yalnızca `ChangeStatus` metoduyla değişir ve her geçiş geçmişe yazılır.
- [x] Kurala aykırı geçiş `409 Conflict` döner; `Delivered` olunca `DeliveredAt` doldurulur.
- [x] JSON'da enum değerleri isimle gönderilir (`"Diagnosed"`); sayısal değerler reddedilir.
- [x] Servis emri teknisyene atanabilir; yeniden atamada eski atama kapatılır (`UnassignedAt`), geçmiş korunur.
- [x] Tek aktif atama kuralı hem Domain'de (`AssignTechnician`) hem veritabanında (filtreli unique index) korunur.
- [x] Atanan kullanıcının Technician rolünde olduğu, Application katmanındaki `IUserRoleService` soyutlamasıyla kontrol edilir.
- [x] Servis listesinde, `/my` listesinde ve detayında aktif teknisyen (`assignedTechnician`: ID, ad soyad, atanma tarihi) döner; adlar tek sorguda okunur (`IUserDirectory`).
- [x] Teknisyen `GET /api/ServiceOrders/my` ile aktif işlerini (Delivered/Canceled hariç) en eskiden yeniye görür.
- [x] Kaynak bazlı yetkilendirme: Technician yalnızca kendisine atanmış servisin durumunu değiştirebilir (aksi halde 403).
- [x] `ServiceOrdersController` ile `GET`, `GET my`, `GET {id}`, `POST`, `PATCH {id}/status` ve `POST {id}/assignments` endpoint'leri eklendi.

#### Servis durumu geçişleri

| Mevcut durum | Geçilebilecek durumlar |
|---|---|
| `Received` | `Diagnosed`, `Canceled` |
| `Diagnosed` | `WaitingForApproval`, `Repairing`, `Canceled` |
| `WaitingForApproval` | `Repairing`, `Canceled` |
| `Repairing` | `ReadyForPickup`, `Canceled` |
| `ReadyForPickup` | `Delivered`, `Canceled` |
| `Delivered`, `Canceled` | Son durum |

### Kimlik Doğrulama ve Yetkilendirme

- [x] ASP.NET Core Identity ile kullanıcı ve rol yönetimi (Admin, Receptionist, Technician).
- [x] Razor Pages login sayfası ve cookie oturumu.
- [x] OpenIddict ile Authorization Code + PKCE akışı, access ve refresh token.
- [x] API, Bearer token ile korunuyor (token yoksa 401).
- [x] Customer endpoint'lerinde rol bazlı yetkilendirme (yetki yoksa 403).
- [x] Admin, `POST /api/Users` ile personel (Admin, Receptionist, Technician) oluşturabilir; Identity hataları 400 ValidationProblem olarak döner.
- [x] `GET /api/Users?role=` ile rol bazlı personel listesi (Admin, Receptionist); ad soyad ve aktiflik bilgisiyle.
- [x] Admin, `PUT /api/Users/{id}` ile personelin adını, rolünü ve aktifliğini günceller; kendi hesabını pasifleştiremez veya kendi Admin rolünü kaldıramaz.
- [x] Pasif kullanıcı giriş yapamaz, token yenileyemez ve kendisine iş atanamaz; kullanıcı silinmediği için geçmiş kayıtlar korunur.

### Hata Yönetimi

- [x] Tüm hata cevapları ProblemDetails (RFC 7807) formatında döner.
- [x] İş kuralı exception'ları `ApiExceptionHandler` içinde merkezi olarak 400/403/409'a çevrilir; controller'larda `try/catch` yoktur.
- [x] Beklenmeyen hatalar 500 döner; iç detay istemciye gösterilmez, log'a yazılır (`traceId` ile eşleştirilebilir).

### Otomatik Testler

- [x] xUnit ile Domain unit testleri (veritabanı ve ağ bağlantısı gerektirmez).
- [x] Servis durumu geçiş kuralları: geçerli/geçersiz geçişler, geçmiş kaydı, `DeliveredAt`, son durumlar.
- [x] Teknisyen atama kuralları: ilk atama, yeniden atama, aynı teknisyen, kapanmış servis, `IsAssignedTo`.
- [x] Integration test altyapısı: `WebApplicationFactory` + Testcontainers PostgreSQL + test kimlik doğrulaması.
- [x] Customers API integration testleri (401/403/400/404/409, oluşturma ve silme).
- [x] ServiceOrders API integration testleri: oluşturma, geçersiz istekler, durum geçişleri, kaynak bazlı 403, yeniden atamada veritabanında tek aktif atama, teknisyenin iş listesi.
- [x] Users API integration testleri: oluşturma, Identity hataları, rol filtresi, yetkiler.

### Proje ve Geliştirme Araçları

- [x] `.gitignore` ile `.env`, .NET derleme çıktıları ve yerel IDE dosyaları hariç tutuldu.
- [x] İlk Git commit'i oluşturuldu.
- [x] GitHub repository bağlantısı hazırlandı.
- [x] GitHub Actions CI: her PR'da ve `main`'e her push'ta build, unit ve integration testleri temiz bir Linux ortamında çalışır (`.github/workflows/ci.yml`).
- [x] API için multi-stage Dockerfile (root olmayan kullanıcı, katman önbelleği).
- [x] `docker compose up` ile API + PostgreSQL; Development'ta migration ve seed başlangıçta otomatik.
- [x] İlk solution build işlemi başarıyla tamamlandı.

## Geliştirme Yol Haritası

Detaylı yol haritası, fazlar ve geliştirme akışı (issue → branch → PR → merge) için: [docs/ROADMAP.md](docs/ROADMAP.md)

Projede alınan mimari ve gereksinim kararları, gerekçeleri ve uygulandıkları yerler için: [docs/DECISIONS.md](docs/DECISIONS.md)

## Yerel Geliştirme Ortamı

İki çalıştırma yolu vardır:

| Yol | Ne zaman? | Gereksinim |
|---|---|---|
| **A. Docker ile tek komut** | Projeyi denemek, demo | Sadece Docker Desktop |
| **B. `dotnet run`** | Kod geliştirmek, debug | .NET 10 SDK + Docker (PostgreSQL için) |

### Ortak: repoyu klonlama ve `.env`

```bash
git clone https://github.com/aliayass/FixTrack.git
cd FixTrack
```

Kökteki `.env.example` dosyasını `.env` adıyla kopyala ve değerleri doldur:

```powershell
Copy-Item .env.example .env
```

| Değişken | Açıklama |
|---|---|
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | Yerel PostgreSQL bilgileri |
| `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD` | Docker ile çalıştırmada ilk Admin hesabı (en az 8 karakter, büyük/küçük harf ve rakam) |

`.env` Git'e eklenmez. Gerçek parolaları README'ye veya Git deposuna yazma.

### A. Docker ile tek komut (API + PostgreSQL)

```powershell
docker compose up --build
```

- PostgreSQL hazır olunca API başlar; migration'lar, roller, ilk Admin ve Postman client'ı otomatik oluşturulur.
- API: `http://localhost:8080`, Swagger: `http://localhost:8080/swagger`
- Postman'de Auth URL ve Token URL olarak `http://localhost:8080/connect/authorize` ve `http://localhost:8080/connect/token` kullanılır; giriş `.env`'deki Admin bilgileriyle yapılır.
- Durdurmak: `Ctrl+C`, ardından `docker compose down` (veri korunur).

> Bu yapılandırma **yerel geliştirme ve demo** içindir: konteyner Development ortamında ve HTTP üzerinden çalışır. Production için uygun değildir (bkz. [DECISIONS.md](docs/DECISIONS.md) K-28).

### B. `dotnet run` ile geliştirme

#### 1. Sadece PostgreSQL'i başlatma

```powershell
docker compose up -d postgres
```

#### 2. API için User Secrets ayarlama

Projede `UserSecretsId` zaten tanımlıysa yeniden `user-secrets init` çalıştırmana gerek yoktur. Yeni bir projede bu kimlik henüz tanımlı değilse şu komutla oluşturabilirsin:

```powershell
dotnet user-secrets init --project .\backend\src\FixTrack.API\FixTrack.API.csproj
```

Connection string'i yerel User Secrets deposuna ekle. Parolayı `.env` dosyasında kullandığın yerel PostgreSQL parolasıyla eşleştir:

```powershell
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Port=5432;Database=fixtrack;Username=fixtrack_user;Password=YOUR_LOCAL_PASSWORD" --project .\backend\src\FixTrack.API\FixTrack.API.csproj
```

`YOUR_LOCAL_PASSWORD` yerine kendi yerel parolanı yaz. Bu komuta gerçek parolanı bir README veya Git dosyasına ekleme.

İlk Admin hesabı için `BootstrapAdmin:Email` ve `BootstrapAdmin:Password` değerlerini de aynı şekilde User Secrets'a ekle.

#### 3. API'yi çalıştırma

Development ortamında migration'lar API başlarken otomatik uygulanır; ayrıca `dotnet ef database update` çalıştırmak gerekmez.

```powershell
dotnet run --project .\backend\src\FixTrack.API\FixTrack.API.csproj
```

API'nin yerel adresi kullanılan launch profile'a göre terminalde gösterilir. Development ortamında Swagger UI `/swagger` adresinden açılır. Customer endpoint'leri Bearer token gerektirir; token almak için [Kimlik Doğrulama](#kimlik-doğrulama) bölümüne bakın.

### Demo verisi

Development ortamında veritabanı **boşsa** API ilk açılışta gerçekçi bir demo verisi oluşturur (`DemoDataSeeder`):

| Veri | İçerik |
|---|---|
| Personel | 2 resepsiyonist (Ayşe Kaya, Murat Demir), 3 teknisyen (Emre Aksoy, Burcu Tan, pasif: Okan Demirci) |
| Müşteriler | 12 müşteri |
| Servis kayıtları | 18 kayıt; her durumdan örnek, geçmiş tarihli servis defteri, atama ve yeniden atama geçmişi |

Demo personel `ad.soyad@fixtrack.local` e-postalarıyla giriş yapar (ör. `ayse.kaya@fixtrack.local`). Ortak şifre koda yazılmaz, yapılandırmadan okunur; ayarlanmamışsa demo verisi oluşturulmaz:

- Docker ile: `.env` → `DEMO_STAFF_PASSWORD`
- `dotnet run` ile: `dotnet user-secrets set "DemoData:StaffPassword" "<şifre>" --project .\backend\src\FixTrack.API\FixTrack.API.csproj`

Şifre Identity kurallarına uymalıdır (en az 8 karakter, büyük/küçük harf, rakam). Mevcut veri varken seeder hiçbir şey yapmaz; demo verisini yeniden oluşturmak için geliştirme veritabanını sıfırlamak gerekir (`docker compose down -v`, **tüm yerel veriyi siler**).

## Veritabanı ve Migration İşlemleri

`AppDbContext`, Infrastructure katmanında bulunur. Entity eşleştirmeleri `Persistence/Configurations` altında ayrı sınıflarla tanımlanır ve assembly üzerinden yüklenir.

Yeni migration oluşturmak için repo kök dizininden:

```powershell
dotnet ef migrations add MIGRATION_NAME --project .\backend\src\FixTrack.Infrastructure\FixTrack.Infrastructure.csproj --startup-project .\backend\src\FixTrack.API\FixTrack.API.csproj --output-dir Persistence/Migrations
```

Migration'ı veritabanına uygulamak için:

```powershell
dotnet ef database update --project .\backend\src\FixTrack.Infrastructure\FixTrack.Infrastructure.csproj --startup-project .\backend\src\FixTrack.API\FixTrack.API.csproj
```

Docker container'ını durdurmak için:

```bash
docker compose down
```

Bu komut named volume içindeki PostgreSQL verisini korur. **`docker compose down -v` komutu volume'u ve içindeki verileri siler.** Geliştirme verilerini kaybetmek istemiyorsanız `-v` kullanmayın.

## Frontend

React arayüzü `frontend/` klasöründedir. Giriş gerçektir (OIDC Authorization Code + PKCE, `oidc-client-ts`) ve **tüm ekranlar gerçek API ile çalışır**; mock veri kaldırılmıştır. Teşhis/teklif ve müşteri onayı ekranları tasarımda durur ama backend'i olmadığı için "Yakında" olarak işaretli ve kapalıdır.

Tüm API çağrıları `src/api/http.ts` içindeki `apiFetch` fonksiyonundan geçer: API adresini ve access token'ı ekler, ProblemDetails hatalarını `ApiError`'a çevirir, 401'de yeniden girişe yönlendirir. Backend'in İngilizce hata başlıkları `src/api/errors.ts` içinde Türkçe mesajlara çevrilir.

### Çalıştırma

Gereksinim: Node.js 20+ ve çalışan API (`dotnet run --launch-profile https` → `https://localhost:7157`). Komutlar `frontend` klasörünün içinden çalıştırılır:

```powershell
cd frontend
npm install
npm run dev
```

Uygulama `http://localhost:5173` adresinde açılır. "Giriş yap" FixTrack'in (API'nin) giriş sayfasına yönlendirir (bu sayfa React ekranıyla aynı tasarımdadır; şifre yalnızca API'ye gönderilir, bkz. K-36); girişten sonra `/callback` üzerinden uygulamaya dönülür. API adresi `frontend/.env.development` dosyasındaki `VITE_API_URL` ile verilir (Docker ile: `http://localhost:8080`).

Diğer komutlar: `npm run build` (tip kontrolü + production build), `npm run lint`.

### Ekranlar ve backend karşılıkları

| Ekran | Roller | Backend |
|---|---|---|
| Giriş / çıkış | Herkes | Var (OIDC + PKCE, `/connect/logout`) |
| Atölye panosu: durum sütunları, askı etiketleri, gün sayacı | Herkes | Var |
| Servis defteri: liste, durum filtresi, arama | Herkes | Var |
| Cihaz kabul formu (canlı fiş önizleme) | Admin, Resepsiyon | Var |
| İş emri detayı: süreç çizgisi, tutanak, servis defteri | Herkes | Var |
| Durum değiştirme + teslim kontrol listesi | Herkes (Teknisyen: kendi işi) | Var |
| Teknisyen atama | Admin, Resepsiyon | Var |
| Tezgâhım: teknisyenin kendi işleri | Teknisyen | Var (`GET /my`) |
| Müşteriler: liste, arama, ekle/düzenle/sil | Herkes görür; düzenleme Admin, Resepsiyon; silme Admin | Var |
| Personel: hesap açma, rol, düzenleme, aktif/pasif | Admin | Var |
| Müşteri kartı: servis geçmişi | Herkes | Var (`?customerId=`) |
| Teşhis ve fiyat teklifi | Admin, Teknisyen | **Yok** ("Yakında") |
| Müşteri kararı (onay/red) | Admin, Resepsiyon | **Yok** ("Yakında") |

Durum geçiş kuralları `src/lib/status.ts` içindeki `allowedTransitions`'ta, backend'deki `ServiceOrder.AllowedTransitions` ile aynı tutulur. Kişi adları (kaydı açan, durum değiştiren, atanan teknisyen) backend cevaplarında gelir; adı tanımlanmamış eski hesaplarda arayüz "Adı tanımsız personel" gösterir.

Yapı:
- `src/api/*.ts`: Her endpoint için bir fonksiyon; hepsi `apiFetch`'ten geçer.
- Backend: `fixtrack-spa` client'ı (public, PKCE, redirect `http://localhost:5173/callback`, çıkış dönüşü `/login`) ve Development'ta `http://localhost:5173` için CORS (`appsettings.Development.json` → `Cors:AllowedOrigins`).
- Frontend: `src/auth/OidcAuthProvider.tsx` (oturum), `src/auth/oidcConfig.ts` (ayarlar), `src/pages/CallbackPage.tsx` (giriş dönüşü). Token'lar `sessionStorage`'da; access token süresi dolmadan refresh token ile yenilenir.

## Kimlik Doğrulama

FixTrack, OAuth 2.0 / OpenID Connect için **OpenIddict**, kullanıcı ve rol yönetimi için **ASP.NET Core Identity** kullanır.

| Endpoint | Görev |
|---|---|
| `/Account/Login` | Kullanıcı girişi (cookie oturumu) |
| `/connect/authorize` | Authorization Code üretir |
| `/connect/token` | Access ve refresh token üretir |

- Akış: Authorization Code + PKCE
- Access token: 15 dakika, refresh token: 14 gün
- API istekleri `Authorization: Bearer <access_token>` header'ı ile yapılır
- Web oturumu (cookie) ile API erişimi (Bearer token) ayrı authentication şemalarıyla yönetilir

### Postman ile token alma (Development)

| Alan | Değer |
|---|---|
| Grant type | Authorization Code (With PKCE) |
| Authorize using browser | İşaretli |
| Callback URL | Postman tarafından otomatik doldurulur (`https://oauth.pstmn.io/v1/callback`) |
| Auth URL | `https://localhost:7157/connect/authorize` (Docker ile: `http://localhost:8080/connect/authorize`) |
| Access Token URL | `https://localhost:7157/connect/token` (Docker ile: `http://localhost:8080/connect/token`) |
| Client ID | `fixtrack-postman` |
| Client Secret | Boş (public client) |
| Client Authentication | Send client credentials in body |
| Scope | `openid profile roles offline_access` |

Başlangıç Admin hesabı Development ortamında otomatik oluşturulur: `dotnet run` ile User Secrets'taki `BootstrapAdmin:Email` / `BootstrapAdmin:Password`, Docker ile `.env`'deki `BOOTSTRAP_ADMIN_EMAIL` / `BOOTSTRAP_ADMIN_PASSWORD` değerleri kullanılır.

### Roller ve Customer API yetkileri

| İşlem | Admin | Receptionist | Technician |
|---|---|---|---|
| Listeleme / detay | ✅ | ✅ | ✅ |
| Oluşturma / güncelleme | ✅ | ✅ | ❌ |
| Silme | ✅ | ❌ | ❌ |

### Roller ve ServiceOrder API yetkileri

| İşlem | Admin | Receptionist | Technician |
|---|---|---|---|
| Listeleme / detay | ✅ | ✅ | ✅ |
| Oluşturma | ✅ | ✅ | ❌ |
| Durum değiştirme | ✅ | ✅ | ✅ (yalnızca kendisine atanmış servis) |
| Teknisyene atama | ✅ | ✅ | ❌ |
| Kendi iş listesi (`GET my`) | ❌ | ❌ | ✅ |

### Roller ve Users API yetkileri

| İşlem | Admin | Receptionist | Technician |
|---|---|---|---|
| Personel listeleme | ✅ | ✅ | ❌ |
| Personel oluşturma / güncelleme | ✅ | ❌ | ❌ |

Token yoksa veya geçersizse API `401 Unauthorized`, token geçerli ama rol yetersizse `403 Forbidden` döner.

## Güvenlik ve Yapılandırma

- `.env` ve `.env.*` dosyaları `.gitignore` ile Git dışında tutulur; `.env.example` istisnadır.
- API connection string gibi yerel gizli değerler ASP.NET Core User Secrets ile saklanır.
- Gizli değerler kaynak koda, README'ye, commit mesajlarına veya GitHub'a eklenmemelidir.
- Production ortamında User Secrets yerine ortama uygun güvenli bir secret yönetimi kullanılmalıdır.
- Kullanıcı ve teknisyen foreign key ilişkileri, ilgili kullanıcı modeli ve kimlik doğrulama tasarımı tamamlandığında ele alınacaktır.

## Test ve Derleme

Backend solution'ını derlemek için:

```powershell
cd backend
dotnet build
```

Testleri çalıştırmak için (repo kökünden):

```powershell
dotnet test backend/FixTrack.slnx
```

İki test projesi vardır:

| Proje | Tür | Gereksinim |
|---|---|---|
| `backend/tests/FixTrack.Tests` | Unit test (Domain kuralları) | Yok; birkaç saniyede çalışır |
| `backend/tests/FixTrack.IntegrationTests` | Integration test (API uçtan uca) | **Docker çalışıyor olmalı** (geçici PostgreSQL konteyneri başlatılır) |

Sadece unit testleri çalıştırmak için:

```powershell
dotnet test backend/tests/FixTrack.Tests
```

Integration testleri API'yi test içinde ayağa kaldırır, Docker'da geçici bir PostgreSQL başlatıp migration'ları uygular ve istekleri gerçek middleware zincirinden (yetkilendirme, doğrulama, ProblemDetails) geçirir. OAuth akışı yerine test başlıklarıyla (`X-Test-UserId`, `X-Test-Role`) kimlik verilir. Konteyner test bitince silinir.

## Git İş Akışı

Her özellik veya düzeltme GitHub issue'su ile başlar, ayrı bir branch'te (`feature/...`, `fix/...`, `chore/...`) geliştirilir ve Pull Request ile `main`'e birleştirilir. Ayrıntılar: [docs/ROADMAP.md](docs/ROADMAP.md).

Önerilen commit türleri:

| Prefix | Kullanım |
|---|---|
| `feat:` | Yeni özellik |
| `fix:` | Hata düzeltmesi |
| `refactor:` | Davranışı değiştirmeden kod düzenlemesi |
| `test:` | Test ekleme veya düzenleme |
| `docs:` | Dokümantasyon değişikliği |
| `chore:` | Araç, yapılandırma veya bakım işi |

Örnek akış:

```bash
git switch main
git pull
git switch -c feature/ornek-ozellik
# ... geliştirme ...
git status
git diff
git add <dosyalar>
git diff --cached
git commit -m "feat: add example feature"
git push -u origin feature/ornek-ozellik
# GitHub'da Pull Request aç → review → Squash and merge
```

Commit öncesinde özellikle `.env`, connection string, parola ve token gibi gizli bilgilerin stage edilmediği kontrol edilmelidir.

---

**Proje durumu:** Aktif geliştirme aşamasında. Yol haritası, uygulama ilerledikçe güncellenecektir.
