# FixTrack

[![CI](https://github.com/aliayass/FixTrack/actions/workflows/ci.yml/badge.svg)](https://github.com/aliayass/FixTrack/actions/workflows/ci.yml)

**FixTrack**, teknik servis atölyeleri için bir servis takip uygulamasıdır. Cihaz kabulünden teslime kadar her servis kaydının durumu, sorumlu teknisyeni ve kim ne zaman ne yaptığı tek yerde tutulur.

ASP.NET Core (.NET 10) ile Clean Architecture, OpenIddict ile OAuth 2.0 / OpenID Connect, PostgreSQL ve React ile geliştirildi. İş kuralları Domain'de, unit ve integration testleriyle korunur; her PR'da GitHub Actions'ta çalışır.

## Ekran Görüntüleri

| Atölye panosu | Atölye panosu (koyu tema) |
|---|---|
| ![Atölye panosu](docs/screenshots/dashboard.png) | ![Atölye panosu, koyu tema](docs/screenshots/dashboard-dark.png) |
| **İş emri detayı (resepsiyon)** | **Tezgâhım (teknisyen)** |
| ![İş emri detayı](docs/screenshots/service-order-detail.png) | ![Tezgâhım](docs/screenshots/my-services.png) |

## Ne Yapar?

| Rol | Yapabildikleri |
|---|---|
| **Resepsiyon** | Müşteri kaydı, cihaz kabulü (canlı fiş önizleme), teknisyene atama, teslim |
| **Teknisyen** | Kendisine atanan işleri görme (Tezgâhım), yalnızca kendi işlerinin durumunu ilerletme |
| **Admin** | Yukarıdakilerin hepsi + personel hesabı açma, rol değiştirme, pasifleştirme |

- **Atölye panosu:** Cihazlar bulundukları aşamaya göre sütunlarda; atölyede geçen gün sayısı, 7 günü aşan işler ve teknisyen iş yükü.
- **Servis defteri:** Her durum değişikliği; önceki/yeni durum, yapan kişi, zaman ve notla kaydedilir.
- **Kurallı durum akışı:** Geçersiz geçişler (ör. teslim edilmiş cihazı onarıma almak) API tarafından reddedilir.
- **Atama geçmişi:** Bir servisin aynı anda tek aktif teknisyeni olur; yeniden atamada eski atama silinmez, kapatılır.
- **Pasif personel:** Silinmez, geçmiş kayıtlar korunur; giriş yapamaz ve kendisine iş atanamaz.

## Teknik Öne Çıkanlar

- **Clean Architecture:** Domain → Application → Infrastructure → API. İş kuralları entity içinde: `Status` yalnızca `ChangeStatus` ile değişir ve her geçiş geçmişe yazılır.
- **OAuth 2.0 / OIDC:** OpenIddict ile Authorization Code + PKCE, 15 dakikalık access token ve refresh token. Kimlik sunucusu ve API aynı uygulamada; React public client olarak bağlanır.
- **İki katmanlı yetkilendirme:** Rol bazlı (`[Authorize(Roles = ...)]`) + kaynak bazlı (teknisyen yalnızca kendisine atanmış servisi değiştirebilir, aksi halde 403).
- **Güncel yetki kontrolü:** Token yenilenirken kullanıcının hâlâ aktif olduğu ve rolleri veritabanından tekrar okunur; pasifleştirilen personel en geç access token süresi dolunca erişimini kaybeder.
- **Merkezi hata yönetimi:** Tüm hatalar ProblemDetails (RFC 7807) formatında; controller'larda `try/catch` yok. Frontend bu hataları Türkçe mesajlara çevirir.
- **Veri bütünlüğü iki yerde:** "Tek aktif atama" kuralı hem Domain'de hem PostgreSQL'de filtreli unique index ile korunur.
- **Testler:** 69 test. Domain unit testleri + gerçek PostgreSQL'e karşı (Testcontainers) uçtan uca API integration testleri.
- **CI ve Docker:** Her PR'da backend build + tüm testler, frontend lint + tip kontrolü + build (GitHub Actions); multi-stage Dockerfile, root olmayan kullanıcı; `docker compose up` ile API + veritabanı + demo verisi.

Her kararın gerekçesi ve alternatifleri: [docs/DECISIONS.md](docs/DECISIONS.md) (K-01 … K-39).

## Mimari

```mermaid
flowchart LR
    subgraph Browser["Tarayıcı"]
        SPA["React SPA<br/>(Vite, oidc-client-ts)"]
    end

    subgraph API["FixTrack.API (ASP.NET Core)"]
        Auth["OpenIddict<br/>+ Identity<br/>/connect/*, /Account/Login"]
        Ctrl["Controllers<br/>+ ProblemDetails"]
    end

    App["FixTrack.Application<br/>servisler, DTO'lar, interface'ler"]
    Dom["FixTrack.Domain<br/>entity'ler, iş kuralları"]
    Infra["FixTrack.Infrastructure<br/>EF Core, repository'ler"]
    DB[("PostgreSQL")]

    SPA -- "Bearer token" --> Ctrl
    SPA -- "Authorization Code + PKCE" --> Auth
    Ctrl --> App
    App --> Dom
    Infra -. "interface'leri uygular" .-> App
    Infra --> DB
    Auth --> DB
```

Application katmanı EF Core'u bilmez; repository ve kullanıcı dizini gibi interface'leri tanımlar, Infrastructure bunları gerçekleştirir.

### Giriş akışı

```mermaid
sequenceDiagram
    participant U as Kullanıcı
    participant R as React SPA
    participant A as FixTrack.API (OpenIddict)

    U->>R: "Giriş yap"
    R->>A: /connect/authorize (code_challenge)
    A->>U: Giriş sayfası (/Account/Login)
    U->>A: E-posta + şifre
    A->>R: /callback?code=...
    R->>A: /connect/token (code + code_verifier)
    A->>R: access token (15 dk) + refresh token
    R->>A: /api/... Authorization: Bearer
```

Şifre yalnızca API'nin giriş sayfasına girilir; React uygulaması şifreyi hiç görmez (K-36).

### Servis durum akışı

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Received
    Received --> Diagnosed
    Diagnosed --> WaitingForApproval
    Diagnosed --> Repairing
    WaitingForApproval --> Repairing
    Repairing --> ReadyForPickup
    ReadyForPickup --> Delivered
    Delivered --> [*]
    Received --> Canceled
    Diagnosed --> Canceled
    WaitingForApproval --> Canceled
    Repairing --> Canceled
    ReadyForPickup --> Canceled
    Canceled --> [*]
```

## Teknolojiler

| Alan | Teknoloji |
|---|---|
| Backend | C#, .NET 10, ASP.NET Core Web API, Entity Framework Core 10, Npgsql |
| Kimlik | ASP.NET Core Identity, OpenIddict (OAuth 2.0 / OpenID Connect) |
| Veritabanı | PostgreSQL 18 |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, React Router, oidc-client-ts |
| Test | xUnit, WebApplicationFactory, Testcontainers |
| DevOps | Docker, Docker Compose, GitHub Actions |

## Hızlı Başlangıç

Gereksinim: Docker Desktop ve Node.js 20+.

```powershell
git clone https://github.com/aliayass/FixTrack.git
cd FixTrack
Copy-Item .env.example .env   # değerleri doldur (DEMO_STAFF_PASSWORD dahil)
docker compose up --build
```

API `http://localhost:8080` adresinde açılır; ilk açılışta veritabanı şeması, roller, ilk Admin ve demo verisi (5 personel, 12 müşteri, 18 servis kaydı) otomatik oluşturulur.

Frontend için `frontend/.env.development.local` dosyasına `VITE_API_URL=http://localhost:8080` yazıp:

```powershell
cd frontend
npm install
npm run dev
```

`http://localhost:5173` adresinden demo personelle giriş yapılır (ör. resepsiyon `ayse.kaya@fixtrack.local`, teknisyen `emre.aksoy@fixtrack.local`; şifre `.env`'deki `DEMO_STAFF_PASSWORD`).

`dotnet run` ile geliştirme, Postman ile token alma, migration ve test komutları: [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Dokümanlar

| Belge | İçerik |
|---|---|
| [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) | Kurulum, proje yapısı, API ve rol yetkileri, testler, Git akışı |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Mimari ve gereksinim kararları, gerekçeleri ve uygulandıkları yer |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Geliştirme fazları ve çalışma akışı (issue → branch → PR → squash merge) |

## Proje Durumu

Servis yönetimi, kimlik doğrulama, testler, CI/Docker ve React arayüzü tamamlandı. Teşhis/fiyat teklifi ve müşteri onayı ekranları tasarımda hazır, backend'i ihtiyaç olursa eklenecek ("Yakında"). Docker yapılandırması yerel geliştirme ve demo içindir; production için HTTPS, kalıcı sertifikalar ve kontrollü migration gerekir (K-28).
