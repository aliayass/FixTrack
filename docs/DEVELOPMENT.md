# FixTrack Geliştirici Rehberi

Kurulum, çalıştırma, test ve API ayrıntıları. Kısa tanıtım için [README](../README.md), mimari kararların gerekçeleri için [DECISIONS.md](DECISIONS.md), geliştirme sırası için [ROADMAP.md](ROADMAP.md).

## İçindekiler

- [Proje Yapısı](#proje-yapısı)
- [Yerel Geliştirme Ortamı](#yerel-geliştirme-ortamı)
- [Demo Verisi](#demo-verisi)
- [Veritabanı ve Migration İşlemleri](#veritabanı-ve-migration-işlemleri)
- [Frontend](#frontend)
- [Kimlik Doğrulama](#kimlik-doğrulama)
- [Özellik Ayrıntıları](#özellik-ayrıntıları)
- [Güvenlik ve Yapılandırma](#güvenlik-ve-yapılandırma)
- [Test ve Derleme](#test-ve-derleme)
- [Git İş Akışı](#git-iş-akışı)

## Proje Yapısı

```text
FixTrack/
├── backend/
│   ├── FixTrack.slnx
│   ├── Dockerfile
│   ├── src/
│   │   ├── FixTrack.Domain/          # Entity'ler, enum'lar, iş kuralları (durum geçişleri, atama)
│   │   ├── FixTrack.Application/     # DTO'lar, servisler, interface'ler, iş exception'ları
│   │   ├── FixTrack.Infrastructure/  # EF Core, migration'lar, repository'ler, Identity, seeder'lar
│   │   └── FixTrack.API/             # Controller'lar, ProblemDetails, OpenIddict, Razor giriş sayfası
│   └── tests/
│       ├── FixTrack.Tests/              # Unit testler (Domain)
│       └── FixTrack.IntegrationTests/   # Integration testler (API + PostgreSQL)
├── frontend/
│   └── src/
│       ├── api/          # apiFetch + her endpoint için bir fonksiyon
│       ├── auth/         # OIDC oturumu (oidc-client-ts)
│       ├── components/
│       ├── hooks/
│       ├── lib/          # Biçimlendirme, durum geçişleri
│       └── pages/
├── docs/                 # DEVELOPMENT.md, DECISIONS.md, ROADMAP.md, screenshots/
├── .github/workflows/    # CI
├── docker-compose.yml
└── .env.example
```

### Katmanların sorumlulukları

| Katman | Sorumluluk |
|---|---|
| `FixTrack.Domain` | Entity'ler ve iş kuralları. `ServiceOrder` durumunu yalnızca `ChangeStatus`, atamayı yalnızca `AssignTechnician` ile değiştirir. Veritabanı veya HTTP bilmez. |
| `FixTrack.Application` | DTO'lar, servis ve repository interface'leri, kullanım senaryoları. EF Core'a bağımlı değildir. |
| `FixTrack.Infrastructure` | Repository'lerin EF Core ile gerçekleştirilmesi, `AppDbContext`, entity konfigürasyonları, migration'lar, Identity ve seeder'lar. |
| `FixTrack.API` | HTTP endpoint'leri, hata yönetimi, kimlik doğrulama yapılandırması, Dependency Injection kayıtları. |

Örnek istek akışı:

```text
HTTP Request → CustomersController → ICustomerService / CustomerService
    → ICustomerRepository / CustomerRepository → AppDbContext (EF Core) → PostgreSQL
```

## Yerel Geliştirme Ortamı

İki çalıştırma yolu vardır:

| Yol | Ne zaman? | Gereksinim |
|---|---|---|
| **A. Docker ile** | Projeyi denemek, demo | Docker Desktop (+ frontend için Node.js 20+) |
| **B. `dotnet run`** | Kod geliştirmek, debug | .NET 10 SDK + Docker (PostgreSQL için) + Node.js 20+ |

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
| `DEMO_STAFF_PASSWORD` | Demo personelin ortak şifresi; boşsa demo verisi oluşturulmaz |

`.env` Git'e eklenmez. Gerçek parolaları README'ye veya Git deposuna yazma.

### A. Docker ile (API + PostgreSQL)

```powershell
docker compose up --build
```

- PostgreSQL hazır olunca API başlar; migration'lar, roller, ilk Admin, OpenIddict client'ları ve demo verisi otomatik oluşturulur.
- API: `http://localhost:8080`, Swagger: `http://localhost:8080/swagger`
- Durdurmak: `Ctrl+C`, ardından `docker compose down` (veri korunur).

Frontend'i bu API'ye bağlamak için `frontend` klasöründe `.env.development.local` dosyası oluştur (Git'e eklenmez):

```text
VITE_API_URL=http://localhost:8080
```

> Bu yapılandırma **yerel geliştirme ve demo** içindir: konteyner Development ortamında ve HTTP üzerinden çalışır. Production için uygun değildir (bkz. [DECISIONS.md](DECISIONS.md) K-28).

### B. `dotnet run` ile geliştirme

#### 1. Sadece PostgreSQL'i başlatma

```powershell
docker compose up -d postgres
```

#### 2. API için User Secrets ayarlama

Projede `UserSecretsId` zaten tanımlıdır. Connection string'i yerel User Secrets deposuna ekle; parolayı `.env`'deki PostgreSQL parolasıyla eşleştir:

```powershell
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Port=5432;Database=fixtrack;Username=fixtrack_user;Password=YOUR_LOCAL_PASSWORD" --project .\backend\src\FixTrack.API\FixTrack.API.csproj
```

`YOUR_LOCAL_PASSWORD` yerine kendi yerel parolanı yaz. Aynı şekilde `BootstrapAdmin:Email`, `BootstrapAdmin:Password` ve `DemoData:StaffPassword` değerlerini de ekle.

#### 3. API'yi çalıştırma

Development ortamında migration'lar API başlarken otomatik uygulanır.

```powershell
dotnet run --project .\backend\src\FixTrack.API\FixTrack.API.csproj --launch-profile https
```

API `https://localhost:7157` adresinde açılır, Swagger UI `/swagger` adresindedir. Frontend varsayılan olarak bu adrese bağlanır (`frontend/.env.development`).

## Demo Verisi

Development ortamında veritabanı **boşsa** API ilk açılışta gerçekçi bir demo verisi oluşturur (`DemoDataSeeder`, K-38):

| Veri | İçerik |
|---|---|
| Personel | 2 resepsiyonist (Ayşe Kaya, Murat Demir), 3 teknisyen (Emre Aksoy, Burcu Tan, pasif: Okan Demirci) |
| Müşteriler | 12 müşteri |
| Servis kayıtları | 18 kayıt; her durumdan örnek, geçmiş tarihli servis defteri, atama ve yeniden atama geçmişi |

Demo personel `ad.soyad@fixtrack.local` e-postalarıyla giriş yapar (ör. `ayse.kaya@fixtrack.local`, `emre.aksoy@fixtrack.local`). Ortak şifre koda yazılmaz, yapılandırmadan okunur; ayarlanmamışsa demo verisi oluşturulmaz:

- Docker ile: `.env` → `DEMO_STAFF_PASSWORD`
- `dotnet run` ile: `dotnet user-secrets set "DemoData:StaffPassword" "<şifre>" --project .\backend\src\FixTrack.API\FixTrack.API.csproj`

Şifre Identity kurallarına uymalıdır (en az 8 karakter, büyük/küçük harf, rakam). Mevcut veri varken seeder hiçbir şey yapmaz; demo verisini yeniden oluşturmak için geliştirme veritabanını sıfırlamak gerekir (`docker compose down -v`, **tüm yerel veriyi siler**).

## Veritabanı ve Migration İşlemleri

`AppDbContext`, Infrastructure katmanında bulunur. Entity eşleştirmeleri `Persistence/Configurations` altında ayrı sınıflarla tanımlanır.

Yeni migration oluşturmak için repo kök dizininden:

```powershell
dotnet ef migrations add MIGRATION_NAME --project .\backend\src\FixTrack.Infrastructure\FixTrack.Infrastructure.csproj --startup-project .\backend\src\FixTrack.API\FixTrack.API.csproj --output-dir Persistence/Migrations
```

Migration'ı elle uygulamak için (Development'ta API başlarken zaten uygulanır):

```powershell
dotnet ef database update --project .\backend\src\FixTrack.Infrastructure\FixTrack.Infrastructure.csproj --startup-project .\backend\src\FixTrack.API\FixTrack.API.csproj
```

`docker compose down` volume içindeki veriyi korur. **`docker compose down -v` volume'u ve içindeki verileri siler.**

## Frontend

React arayüzü `frontend/` klasöründedir. Giriş OIDC Authorization Code + PKCE ile yapılır ve tüm ekranlar gerçek API ile çalışır. Teşhis/teklif ve müşteri onayı ekranları backend'i olmadığı için "Yakında" olarak işaretli ve kapalıdır.

Tüm API çağrıları `src/api/http.ts` içindeki `apiFetch` fonksiyonundan geçer: API adresini ve access token'ı ekler, ProblemDetails hatalarını `ApiError`'a çevirir, 401'de yeniden girişe yönlendirir. Backend'in İngilizce hata başlıkları `src/api/errors.ts` içinde Türkçe mesajlara çevrilir (K-35).

### Çalıştırma

Gereksinim: Node.js 20+ ve çalışan API. Komutlar `frontend` klasöründen çalıştırılır:

```powershell
cd frontend
npm install
npm run dev
```

Uygulama `http://localhost:5173` adresinde açılır. "Giriş yap" API'nin giriş sayfasına yönlendirir (bu sayfa React ekranıyla aynı tasarımdadır; şifre yalnızca API'ye gönderilir, K-36); girişten sonra `/callback` üzerinden uygulamaya dönülür.

Diğer komutlar: `npm run build` (tip kontrolü + production build), `npm run lint`.

### Ekranlar ve backend karşılıkları

| Ekran | Roller | Backend |
|---|---|---|
| Giriş / çıkış | Herkes | OIDC + PKCE, `/connect/logout` |
| Atölye panosu: durum sütunları, askı etiketleri, gün sayacı, teknisyen yükü | Herkes | ✅ |
| Servis defteri: liste, durum filtresi, arama | Herkes | ✅ |
| Cihaz kabul formu (canlı fiş önizleme) | Admin, Resepsiyon | ✅ |
| İş emri detayı: süreç çizgisi, tutanak, servis defteri | Herkes | ✅ |
| Durum değiştirme + teslim kontrol listesi | Herkes (Teknisyen: kendi işi) | ✅ |
| Teknisyen atama | Admin, Resepsiyon | ✅ |
| Tezgâhım: teknisyenin kendi işleri | Teknisyen | ✅ `GET /my` |
| Müşteriler: liste, arama, ekle/düzenle/sil, servis geçmişi | Herkes görür; düzenleme Admin, Resepsiyon; silme Admin | ✅ |
| Personel: hesap açma, rol, düzenleme, aktif/pasif | Admin | ✅ |
| Teşhis ve fiyat teklifi | Admin, Teknisyen | **Yok** ("Yakında") |
| Müşteri kararı (onay/red) | Admin, Resepsiyon | **Yok** ("Yakında") |

Durum geçiş kuralları `src/lib/status.ts` içindeki `allowedTransitions`'ta, backend'deki `ServiceOrder.AllowedTransitions` ile aynı tutulur. Kişi adları backend cevaplarında gelir (K-37).

Kimlik doğrulama parçaları:
- Backend: `fixtrack-spa` client'ı (public, PKCE, redirect `http://localhost:5173/callback`, çıkış dönüşü `/login`) ve Development'ta `http://localhost:5173` için CORS (`Cors:AllowedOrigins`, K-33).
- Frontend: `src/auth/OidcAuthProvider.tsx` (oturum), `src/auth/oidcConfig.ts` (ayarlar), `src/pages/CallbackPage.tsx` (giriş dönüşü). Token'lar `sessionStorage`'da; access token süresi dolmadan refresh token ile yenilenir (K-34).

## Kimlik Doğrulama

FixTrack, OAuth 2.0 / OpenID Connect için **OpenIddict**, kullanıcı ve rol yönetimi için **ASP.NET Core Identity** kullanır.

| Endpoint | Görev |
|---|---|
| `/Account/Login` | Kullanıcı girişi (cookie oturumu) |
| `/connect/authorize` | Authorization Code üretir |
| `/connect/token` | Access ve refresh token üretir; her seferinde kullanıcının aktif olduğu ve güncel rolleri kontrol edilir |
| `/connect/logout` | Oturumu kapatır (end session) |

- Akış: Authorization Code + PKCE
- Access token: 15 dakika, refresh token: 14 gün
- API istekleri `Authorization: Bearer <access_token>` header'ı ile yapılır
- Giriş sayfasındaki cookie oturumu ile API erişimi (Bearer token) ayrı authentication şemalarıyla yönetilir

### Postman ile token alma (Development)

| Alan | Değer |
|---|---|
| Grant type | Authorization Code (With PKCE) |
| Authorize using browser | İşaretli |
| Callback URL | `https://oauth.pstmn.io/v1/callback` (Postman otomatik doldurur) |
| Auth URL | `https://localhost:7157/connect/authorize` (Docker ile: `http://localhost:8080/connect/authorize`) |
| Access Token URL | `https://localhost:7157/connect/token` (Docker ile: `http://localhost:8080/connect/token`) |
| Client ID | `fixtrack-postman` |
| Client Secret | Boş (public client) |
| Client Authentication | Send client credentials in body |
| Scope | `openid profile roles offline_access` |

Başlangıç Admin hesabı Development ortamında otomatik oluşturulur: `dotnet run` ile User Secrets'taki `BootstrapAdmin:Email` / `BootstrapAdmin:Password`, Docker ile `.env`'deki `BOOTSTRAP_ADMIN_EMAIL` / `BOOTSTRAP_ADMIN_PASSWORD` değerleri kullanılır.

### Rol yetkileri

**Customers API**

| İşlem | Admin | Receptionist | Technician |
|---|---|---|---|
| Listeleme / detay | ✅ | ✅ | ✅ |
| Oluşturma / güncelleme | ✅ | ✅ | ❌ |
| Silme | ✅ | ❌ | ❌ |

**ServiceOrders API**

| İşlem | Admin | Receptionist | Technician |
|---|---|---|---|
| Listeleme / detay | ✅ | ✅ | ✅ |
| Oluşturma | ✅ | ✅ | ❌ |
| Durum değiştirme | ✅ | ✅ | ✅ (yalnızca kendisine atanmış servis) |
| Teknisyene atama | ✅ | ✅ | ❌ |
| Kendi iş listesi (`GET my`) | ❌ | ❌ | ✅ |

**Users API**

| İşlem | Admin | Receptionist | Technician |
|---|---|---|---|
| Personel listeleme | ✅ | ✅ | ❌ |
| Personel oluşturma / güncelleme | ✅ | ❌ | ❌ |

Token yoksa veya geçersizse API `401 Unauthorized`, token geçerli ama yetki yetersizse `403 Forbidden` döner.

## Özellik Ayrıntıları

### Müşteriler

- `GET`, `POST`, `PUT`, `DELETE /api/Customers`; liste ada göre sıralı döner.
- Servis kaydı olan müşteri silinemez (409); servis geçmişi korunur (K-24).

### Servis kayıtları

- Servis kaydı `Received` durumuyla oluşturulur; ilk durum geçmişi aynı transaction'da kaydedilir (K-14).
- Servis numarası `SRV-{yyyyMMdd}-{6 karakter}` formatındadır.
- Kaydı oluşturan ve durumu değiştiren kullanıcı her zaman access token'daki `sub` claim'inden alınır, istekten değil (K-07).
- Liste en yeni kayıt önce döner; `?status=` (geçersiz değer 400) ve `?customerId=` filtreleri birlikte kullanılabilir.
- Detay; müşteri, durum geçmişi (değiştiren kişinin adıyla) ve aktif teknisyenle birlikte döner.
- Durum geçiş kuralları `ServiceOrder` entity'sindedir; `Status` yalnızca `ChangeStatus` ile değişir ve her geçiş geçmişe yazılır (K-05). Kurala aykırı geçiş `409 Conflict` döner.
- JSON'da enum değerleri isimle gönderilir (`"Diagnosed"`); sayısal değerler reddedilir (K-12).

| Mevcut durum | Geçilebilecek durumlar |
|---|---|
| `Received` | `Diagnosed`, `Canceled` |
| `Diagnosed` | `WaitingForApproval`, `Repairing`, `Canceled` |
| `WaitingForApproval` | `Repairing`, `Canceled` |
| `Repairing` | `ReadyForPickup`, `Canceled` |
| `ReadyForPickup` | `Delivered`, `Canceled` |
| `Delivered`, `Canceled` | Son durum |

### Teknisyen atama

- Yeniden atamada eski atama kapatılır (`UnassignedAt`), geçmiş korunur.
- Tek aktif atama kuralı hem Domain'de (`AssignTechnician`) hem veritabanında (filtreli unique index) korunur (K-16).
- Atanan kullanıcının aktif ve Technician rolünde olduğu kontrol edilir.
- Teknisyen `GET /api/ServiceOrders/my` ile aktif işlerini en eskiden yeniye görür; ayrı bir öncelik kuyruğu yoktur (K-20).
- Kaynak bazlı yetkilendirme: Technician yalnızca kendisine atanmış servisin durumunu değiştirebilir (K-08).

### Personel

- Admin, `POST /api/Users` ile personel oluşturur; Identity hataları 400 ValidationProblem olarak döner.
- `PUT /api/Users/{id}` ile ad, rol ve aktiflik güncellenir; Admin kendi hesabını pasifleştiremez veya kendi Admin rolünü kaldıramaz.
- Pasif kullanıcı silinmez: giriş yapamaz, token yenileyemez, kendisine iş atanamaz; geçmiş kayıtlar korunur (K-29, K-30).

### Hata yönetimi

- Tüm hata cevapları ProblemDetails (RFC 7807) formatında döner.
- İş kuralı exception'ları `ApiExceptionHandler` içinde merkezi olarak 400/403/409'a çevrilir; controller'larda `try/catch` yoktur (K-23).
- Beklenmeyen hatalar 500 döner; iç detay istemciye gösterilmez, log'a yazılır (`traceId` ile eşleştirilebilir).

## Güvenlik ve Yapılandırma

- `.env` ve `.env.*` dosyaları Git dışında tutulur; `.env.example` istisnadır.
- Yerel gizli değerler (connection string, admin ve demo şifreleri) User Secrets veya `.env` ile verilir; kaynak koda, README'ye veya commit mesajlarına yazılmaz.
- OpenIddict geliştirme sertifikaları, HTTP üzerinden token ve başlangıçta otomatik migration yalnızca Development içindir. Production için kalıcı sertifikalar, HTTPS ve kontrollü migration adımı gerekir.

## Test ve Derleme

```powershell
dotnet build backend/FixTrack.slnx
dotnet test backend/FixTrack.slnx
```

| Proje | Tür | Gereksinim |
|---|---|---|
| `backend/tests/FixTrack.Tests` | Unit test (Domain kuralları) | Yok; birkaç saniyede çalışır |
| `backend/tests/FixTrack.IntegrationTests` | Integration test (API uçtan uca) | **Docker çalışıyor olmalı** |

Sadece unit testler:

```powershell
dotnet test backend/tests/FixTrack.Tests
```

Integration testleri API'yi test içinde ayağa kaldırır (`WebApplicationFactory`), Testcontainers ile Docker'da geçici bir PostgreSQL başlatıp migration'ları uygular ve istekleri gerçek middleware zincirinden (yetkilendirme, doğrulama, ProblemDetails) geçirir. OAuth akışı yerine test başlıklarıyla (`X-Test-UserId`, `X-Test-Role`) kimlik verilir (K-25). Aynı testler her PR'da GitHub Actions'ta çalışır (K-26).

## Git İş Akışı

Her özellik veya düzeltme bir GitHub issue'su ile başlar, ayrı bir branch'te (`feature/...`, `fix/...`, `test/...`, `chore/...`, `docs/...`) geliştirilir ve Pull Request ile `main`'e squash merge edilir (K-21). Ayrıntılar: [ROADMAP.md](ROADMAP.md).

| Prefix | Kullanım |
|---|---|
| `feat:` | Yeni özellik |
| `fix:` | Hata düzeltmesi |
| `refactor:` | Davranışı değiştirmeden kod düzenlemesi |
| `test:` | Test ekleme veya düzenleme |
| `docs:` | Dokümantasyon değişikliği |
| `chore:` | Araç, yapılandırma veya bakım işi |

Commit öncesinde `.env`, connection string, parola ve token gibi gizli bilgilerin stage edilmediği `git status` ve `git diff --cached` ile kontrol edilir.
