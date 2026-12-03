# FixTrack Karar Kaydı

Bu belge projede alınan önemli gereksinim ve mimari kararlarını kısaca kaydeder: **ne** karar verildi, **neden** ve **nerede** uygulandı. Kararlar konu başlıklarına göre gruplanır; numaralar (K-01, K-02, ...) eklenme sırasını gösterir. Bir karar değişirse eski kayıt silinmez; yeni bir kayıt eklenir ve eskisi "Değiştirildi" olarak işaretlenir.

---

## Mimari

### K-01: Katmanlı mimari (Domain, Application, Infrastructure, API)

- **Karar:** Kod dört katmana ayrılır. Bağımlılıklar içe doğrudur: Domain hiçbir katmanı bilmez, Application sadece Domain'i bilir, Infrastructure ve API dış katmanlardır.
- **Neden:** İş kuralları veritabanı, HTTP veya kimlik sisteminden bağımsız kalır; değiştirmesi ve test etmesi kolaylaşır.
- **Nerede:** `backend/src/FixTrack.*` projeleri.

### K-02: Repository entity döner, servis DTO'ya çevirir

- **Karar:** Repository'ler EF Core sorgularını yapar ve entity döner. Uygulama servisleri entity'yi response DTO'suna çevirir.
- **Neden:** Veri erişimi ile uygulama akışı ayrılır; repository Application'daki DTO'ları bilmek zorunda kalmaz.
- **Nerede:** `Infrastructure/Persistence/Repositories`, `Application/Services` (`MapToResponse`, `MapToListItem`).

### K-03: Dış sistemlere Application katmanından interface ile erişim

- **Karar:** Application bir dış sisteme (veritabanı, Identity) ihtiyaç duyduğunda kendi katmanında bir interface tanımlar; implementasyon Infrastructure'da yazılır, API'de DI ile bağlanır (Dependency Inversion).
- **Neden:** Application, Infrastructure'a bağımlı olmadan çalışır; dış sistem değişirse sadece implementasyon değişir.
- **Nerede:** `IServiceOrderRepository`, `ICustomerRepository`, `IUserRoleService` → Infrastructure'daki implementasyonlar; kayıtlar `Program.cs`'te.

### K-04: İş kuralı yoksa ara katman yok

- **Karar:** Personel yönetiminde (`UsersController`) `UserManager` doğrudan controller'dan kullanılır; ayrı bir servis/interface açılmaz.
- **Neden:** Bu endpoint'lerde projeye ait bir iş kuralı yok; şifre, benzersiz e-posta ve rol işlemlerini Identity yapıyor. Ek katman sadece çağrıyı iletirdi.
- **Nerede:** `API/Controllers/UsersController.cs`.

### K-05: İş kuralları Domain entity'sinde, durum alanı kapsüllü

- **Karar:** Servis durumu geçiş kuralları ve atama kuralları `ServiceOrder` entity'sinin metotlarındadır. `Status` alanı `private set`; sadece `ChangeStatus` ile değişir.
- **Neden:** Kural tek yerde durur, atlanamaz (derleyici engeller) ve veritabanı olmadan unit test edilebilir.
- **Nerede:** `Domain/Entities/ServiceOrder.cs` (`AllowedTransitions`, `ChangeStatus`, `AssignTechnician`, `GetActiveAssignment`, `IsAssignedTo`).

---

## Güvenlik ve kimlik

### K-06: OpenIddict ile Authorization Code + PKCE, API'de Bearer token

- **Karar:** Kimlik ASP.NET Core Identity ile yönetilir. Token'ları OpenIddict üretir (Authorization Code + PKCE, refresh token). API controller'ları OpenIddict validation scheme'i ile korunur.
- **Neden:** Tarayıcı tabanlı istemci (React) için önerilen OAuth 2.0 akışı; şifre istemciye verilmez.
- **Nerede:** `Program.cs`, `AuthorizationController`, controller'lardaki `[Authorize(AuthenticationSchemes = ...)]`.

### K-07: Kullanıcı kimliği her zaman token'dan

- **Karar:** "İşlemi yapan kullanıcı" (`CreatedByUserId`, `ChangedByUserId`, `AssignedByUserId`, `/my` listesi) istek gövdesinden veya URL'den değil, doğrulanmış token'daki `sub` claim'inden okunur.
- **Neden:** İstemci başkasının kimliğine bürünemez.
- **Nerede:** `ServiceOrdersController.TryGetCurrentUserId`.

### K-08: Rol bazlı ve kaynak bazlı yetkilendirme

- **Karar:** Erişim önce rolle (`[Authorize(Roles = ...)]`) sınırlanır. Veriye bağlı kurallar (teknisyen sadece kendisine atanmış servisin durumunu değiştirebilir) kayıt okunduktan sonra kodla kontrol edilir.
- **Neden:** "Bu kayıt senin mi?" sorusu rolle cevaplanamaz.
- **Nerede:** Controller attribute'ları; `ServiceOrderService.ChangeStatusAsync` + `ServiceOrder.IsAssignedTo`.

### K-09: Koddan 403 için `Forbid()` değil `StatusCode(403)`

- **Karar:** Koddan verilen yetki reddi `Forbid()` ile değil, doğrudan 403 durum koduyla döner.
- **Neden:** Varsayılan authentication scheme Identity cookie'si; `Forbid()` 403 yerine AccessDenied sayfasına 302 yönlendirmesi üretir.
- **Nerede:** İlk olarak `ServiceOrdersController.ChangeStatus` içinde `StatusCode(403)`; K-23 ile `ServiceOrderAccessDeniedException` → `ApiExceptionHandler` (403 ProblemDetails) oldu.

### K-10: DTO ile giriş ve çıkış kontrolü

- **Karar:** İstekler ve cevaplar için ayrı DTO'lar kullanılır; entity doğrudan alınmaz veya döndürülmez.
- **Neden:** İstemci `Status`, `CreatedByUserId` gibi alanları gönderemez (over-posting); `PasswordHash` gibi alanlar dışarı çıkmaz.
- **Nerede:** `Application/DTOs`.

---

## API tasarımı

### K-11: HTTP durum kodlarının anlamı

| Kod | Ne zaman? |
|---|---|
| 400 | İstek hatalı (eksik/geçersiz alan, geçersiz enum, teknisyen olmayan kullanıcı) |
| 401 | Token yok veya geçersiz |
| 403 | Token geçerli ama yetki yok (rol veya kaynak) |
| 404 | Kaynak bulunamadı |
| 409 | İstek doğru ama kaynağın mevcut durumuyla çelişiyor (geçersiz durum geçişi, aynı teknisyene tekrar atama, servis kaydı olan müşteriyi silme) |

- **Nerede:** Özel exception'lar `InvalidStatusTransitionException`, `InvalidAssignmentException` (409), `InvalidTechnicianException` (400), `ServiceOrderAccessDeniedException` (403); HTTP koduna çevrilmeleri `ApiExceptionHandler`'da (K-23).

### K-12: Enum'lar JSON'da isimle, değer tipleri nullable + `[Required]`

- **Karar:** `JsonStringEnumConverter(allowIntegerValues: false)`; istekteki zorunlu enum ve `Guid` alanları nullable tanımlanır (`ServiceStatus?`, `Guid?`).
- **Neden:** `"Diagnosed"` okunabilir, sayılar tanımsız değerlere yol açar. Değer tipleri null olamadığı için nullable yapılmazsa `[Required]` eksik alanı yakalamaz.
- **Nerede:** `Program.cs`, `ChangeServiceStatusRequest`, `AssignTechnicianRequest`, `CreateServiceOrderRequest.CustomerId` (bu alan ilk yazıldığında nullable değildi; eksik `customerId` 400 yerine 404 dönüyordu. Hata integration testiyle bulunup düzeltildi.)

### K-23: Merkezi hata yönetimi: `IExceptionHandler` + ProblemDetails

- **Karar:** Tüm hata cevapları ProblemDetails (RFC 7807) formatındadır. İş kuralı exception'ları tek bir `IExceptionHandler` sınıfında HTTP koduna çevrilir; controller'larda `try/catch` yoktur. Beklenmeyen exception'lar 500 döner, mesajı istemciye gösterilmez, tamamı log'a yazılır. Controller içindeki doğrulama hataları (`?status=`, `?role=`) `ValidationProblem` ile, model doğrulama hatalarıyla aynı formatta döner.
- **Alternatifler:** (1) Her controller'da `try/catch`: tekrar eder, yeni bir endpoint'te unutulabilir. (2) Elle yazılmış middleware: çalışır, ama .NET 8 ile gelen `IExceptionHandler` + `AddProblemDetails` aynı işi daha az kodla ve framework'ün standart yoluyla yapar. (3) Result pattern (exception yerine sonuç nesnesi): daha "saf" ama her katmanda ek tip ve kontrol gerektirir; bu ölçek için fazla.
- **Neden:** İstemci (React) tek bir hata formatı işler; exception → HTTP kodu eşlemesi tek yerde durur; iç detaylar sızmaz. Cevaptaki `traceId`, istemcinin gördüğü hatayı log kaydıyla eşleştirmeyi sağlar.
- **Nerede:** `API/ErrorHandling/ApiExceptionHandler.cs`; `Program.cs` (`AddProblemDetails`, `AddExceptionHandler`, `UseExceptionHandler`, `UseStatusCodePages`).

### K-13: Liste ve detay için ayrı DTO; sayfalama yok

- **Karar:** Listeler özet DTO (`ServiceOrderListItemResponse`), detay tam DTO (`ServiceOrderResponse`) döner. Sayfalama şimdilik yok.
- **Neden:** Liste gereksiz veri taşımaz. Kayıt sayısı az; sayfalama ihtiyaç doğunca eklenir.
- **Nerede:** `Application/DTOs/ServiceOrders`.

---

## Veri

### K-14: Servis kaydı ve ilk geçmiş tek transaction'da

- **Karar:** İlişkili kayıtlar navigation property ile eklenir ve tek `SaveChanges` ile yazılır.
- **Neden:** Ya hepsi yazılır ya hiçbiri; yarım kayıt kalmaz.
- **Nerede:** `ServiceOrderService.CreateAsync`, `ChangeStatusAsync`, `AssignTechnicianAsync`.

### K-15: Uygulamada üretilen Guid anahtarlar `ValueGeneratedNever`

- **Karar:** Anahtarı C#'ta (`Guid.NewGuid()`) üretilen ve takip edilen bir entity'nin koleksiyonuna eklenen entity'ler `ValueGeneratedNever()` ile yapılandırılır.
- **Neden:** Aksi halde EF Core anahtarı dolu yeni kaydı mevcut sanıp INSERT yerine UPDATE üretir.
- **Nerede:** `ServiceStatusHistoryConfiguration`, `ServiceOrderAssignmentConfiguration` (+ boş migration'lar).

### K-16: Tek aktif atama, geçmiş korunur

- **Karar:** Bir servisin aynı anda tek aktif teknisyeni olur; bir teknisyenin birden fazla işi olabilir. Yeniden atamada eski atama silinmez, `UnassignedAt` ile kapatılır. Kural Domain'de, son savunma hattı veritabanında (filtreli unique index).
- **Neden:** Sorumluluk net olur, atama geçmişi kaybolmaz; eşzamanlı isteklerde bile iki aktif atama yazılamaz.
- **Nerede:** `ServiceOrder.AssignTechnician`, `ServiceOrderAssignmentConfiguration` (`HasFilter("\"UnassignedAt\" IS NULL")`).

---

## Gereksinim kararları

### K-24: Servis kaydı olan müşteri silinemez

- **Karar:** Müşteri silinmeden önce servis kaydı olup olmadığı kontrol edilir; varsa `CustomerHasServiceOrdersException` → 409. Veritabanındaki `Restrict` FK son savunma hattı olarak kalır.
- **Alternatifler:** (1) Müşteriyle birlikte servis kayıtlarını da silmek (cascade): servis geçmişi kaybolur, kabul edilemez. (2) `DbUpdateException`'ı yakalayıp 409'a çevirmek: Application katmanı veritabanı hatalarını yorumlamak zorunda kalır ve hangi kısıtın ihlal edildiğini anlamak için hata metnine bakmak gerekir. (3) Soft delete (pasif müşteri): şu an ihtiyaç yok.
- **Neden:** Servis geçmişi korunur; istemci 500 yerine ne yapması gerektiğini anlatan bir 409 alır.
- **Nerede:** `CustomerService.DeleteAsync`, `ICustomerRepository.HasServiceOrdersAsync`, `ApiExceptionHandler`.

### K-17: Servis durumu akışı

- **Karar:** `Received → Diagnosed → (WaitingForApproval) → Repairing → ReadyForPickup → Delivered`; `Delivered` ve `Canceled` dışındaki her durumdan `Canceled`'a geçilebilir. `Delivered` ve `Canceled` son durumdur. Mevcut `ServiceStatus` enum'u değiştirilmeden kullanıldı.
- **Nerede:** `ServiceOrder.AllowedTransitions`; README'deki geçiş tablosu.

### K-18: Kim ne yapabilir?

- **Karar:** Liste ve detayı tüm personel görür. Servis kaydını ve atamayı Admin ile Receptionist yapar. Durum değiştirmeyi Admin ve Receptionist her serviste, Technician sadece kendisine atanmış serviste yapar. Personeli sadece Admin oluşturur.
- **Neden:** Küçük bir serviste teknisyenin başka cihaza bakabilmesi faydalı; asıl risk değiştirmekte.
- **Nerede:** README'deki rol tabloları.

### K-19: Personel yönetimi atamadan önce

- **Karar:** Faz 1.4 olarak personel oluşturma ve listeleme eklendi; atama 1.5'e kaydı.
- **Neden:** Teknisyen oluşturmanın yolu yoktu. Bu, test kolaylığı değil ürünün gerçek bir eksiğiydi.

### K-20: Öncelikli iş kuyruğu yok

- **Karar:** Teknisyenin işleri `/my` listesinde en eskiden yeniye sıralanır; ayrıca öncelik veya sıra numarası tutulmaz.
- **Neden:** Somut ihtiyaç yok. Gerekirse `ServiceOrder`'a `Priority` alanı eklenerek mevcut tasarım bozulmadan genişletilebilir.

---

## Süreç

### K-21: Issue → branch → PR → squash merge

- **Karar:** Her iş GitHub issue'su, ayrı branch ve PR ile ilerler; `main`'e squash merge edilir. Commit mesajları Conventional Commits önekiyle ve Türkçe yazılır.
- **Neden:** `main` her zaman çalışır durumda kalır; her özellik tek, anlamlı bir commit olarak geçmişte görünür.

### K-22: Unit testler sağlamlaştırmadan önce

- **Karar:** Domain unit testleri Faz 2'ye alındı; ProblemDetails ve integration testleri Faz 3'e kaydı.
- **Neden:** Elle Postman testleri her özellikte uzuyordu. Domain kuralları veritabanı gerektirmeden saniyeler içinde test edilebiliyor ve sonraki refactoring'lerde güvenlik ağı oluyor.
- **Nerede:** `backend/tests/FixTrack.Tests/Domain`.

### K-25: Integration testleri: gerçek API, gerçek PostgreSQL, sahte kimlik

- **Karar:** Integration testleri ayrı bir projede (`FixTrack.IntegrationTests`). API, `WebApplicationFactory` ile test sürecinin içinde ayağa kalkar; veritabanı Testcontainers ile Docker'da başlatılan geçici bir PostgreSQL'dir. OAuth akışı yerine, OpenIddict scheme'inin handler'ı `TestAuthHandler` ile değiştirilir; kullanıcı ID'si ve rol istek başlıklarından okunur. Tüm test sınıfları tek bir API + veritabanı örneğini paylaşır; her test kendi verisini oluşturur.
- **Alternatifler:** (1) EF Core InMemory veya SQLite: hızlı ama filtreli unique index, `Restrict` FK ve PostgreSQL'e özgü davranışları çalıştırmaz; testler geçip gerçek ortamda hata çıkabilir. (2) Testte gerçek token almak: tarayıcı ve login sayfası gerektirir; token akışı ayrıca Postman ile doğrulandı. (3) Her test için veritabanını sıfırlamak: daha izole ama daha yavaş ve ek araç gerektirir; testlerin benzersiz veri oluşturması şimdilik yeterli.
- **Neden:** Testler üretimdekiyle aynı veritabanı motorunda, aynı middleware zinciri (yetkilendirme, ProblemDetails, model doğrulama) üzerinden çalışır. Unit testler ayrı projede kaldığı için Docker gerektirmeden hızlı çalışmaya devam eder.
- **Sınır:** OAuth/OpenIddict token üretimi ve doğrulaması bu testlerin kapsamında değildir.
- **Nerede:** `backend/tests/FixTrack.IntegrationTests/Infrastructure` (`FixTrackApiFactory`, `TestAuthHandler`, `ApiCollection`).

### K-26: GitHub Actions ile CI, Docker'dan önce

- **Karar:** Her PR'da ve `main`'e her push'ta GitHub Actions, `ubuntu-latest` üzerinde restore → build (Release) → test çalıştırır. Integration testleri de CI'da çalışır (runner'da Docker hazır gelir; Testcontainers PostgreSQL'i orada başlatır). CI, Faz 4'te Dockerfile'dan önce yapıldı.
- **Alternatifler:** Azure DevOps, Jenkins vb.: ek hesap/sunucu gerektirir; repo zaten GitHub'da.
- **Neden:** "Benim makinemde çalışıyor" sorununu ve testlerin çalıştırılmasının unutulmasını önler; kırık kod `main`'e girmeden PR ekranında görünür. Tek bir YAML dosyasıyla anında fayda sağlar.
- **Nerede:** `.github/workflows/ci.yml`; README'deki CI rozeti.

### K-27: Multi-stage Dockerfile, root olmayan kullanıcı

- **Karar:** API imajı iki aşamada oluşturulur: SDK imajında restore + publish, sadece ASP.NET runtime imajında çalıştırma. Önce `.csproj`'lar kopyalanıp restore edilir, sonra kaynak kod. Uygulama imajdaki `app` kullanıcısıyla (root değil) çalışır. Testler imaja girmez.
- **Neden:** Son imaj küçük (~370 MB; SDK'lı imaj 1 GB'ın üzerinde) ve derleme araçları içermez. Kod değiştiğinde paket katmanı önbellekten gelir. Konteyner ele geçirilse bile yetkiler kısıtlı kalır.
- **Nerede:** `backend/Dockerfile`, `backend/.dockerignore`.

### K-28: docker-compose yerel geliştirme/demo içindir

- **Karar:** `docker compose up` API'yi PostgreSQL ile birlikte **Development** ortamında çalıştırır. Development'ta: (1) migration'lar uygulama başlarken otomatik uygulanır, (2) OpenIddict'in HTTPS zorunluluğu kapatılır (konteyner HTTP). Gizli değerler kökteki `.env`'den ortam değişkeni olarak verilir; değişkenlerin listesi `.env.example`'da.
- **Alternatifler:** (1) Konteynere geliştirme sertifikası bağlayıp HTTPS açmak: sertifika dışa aktarma ve şifre yönetimi gerektirir, yerel demo için fazla karmaşık. (2) Migration'ları ayrı bir konteyner/komutla uygulamak: production için doğru yol, yerel kullanım için ek adım.
- **Sınır:** Production'da başlangıçta migration yapılmaz (birden fazla örnek aynı anda şemayı değiştirmeye çalışabilir; şema değişikliği kontrollü bir adım olmalı) ve token'lar asla HTTP üzerinden taşınmaz. Her iki davranış da `IsDevelopment()` ile sınırlandırılmıştır. Konteynerde Data Protection anahtarları ve OpenIddict geliştirme sertifikaları kalıcı değildir; konteyner yeniden oluşturulunca oturumlar ve token'lar geçersiz olur.
- **Nerede:** `docker-compose.yml`, `.env.example`, `Program.cs` (`MigrateAsync`, `DisableTransportSecurityRequirement`).

### K-29: Personel ad soyad ve aktif/pasif; pasif kullanıcı silinmez

- **Karar:** `ApplicationUser`'a `FullName` ve `IsActive` eklendi. Personel silinmez, pasifleştirilir. Admin `PUT /api/Users/{id}` ile ad, rol ve aktifliği günceller; kendi hesabını pasifleştiremez veya kendi Admin rolünü kaldıramaz (409).
- **Neden:** Ekranlar kişi adı gösteriyor. Silmek yerine pasifleştirmek, servis/atama/durum geçmişindeki kullanıcı ID'lerinin anlamını korur. Kendi hesabını kilitleme koruması, sistemin yöneticisiz kalmasını önler.
- **Migration notu:** EF, yeni `bool` kolonu için `defaultValue: false` üretti; bu, mevcut tüm kullanıcıları pasif yapardı. Migration elle `true` olarak düzeltildi. Modelde `HasDefaultValue(true)` kullanılmadı: EF, `bool`'un CLR varsayılanı olan `false`'u "ayarlanmamış" sayıp INSERT'e eklemez ve pasif kullanıcı oluşturulamazdı; varsayılan C#'ta (`= true`) verildi.
- **Nerede:** `ApplicationUser`, `ApplicationUserConfiguration`, `UsersController`, migration `AddUserFullNameAndIsActive`.

### K-30: Pasif kullanıcı kuralı tek noktada: `IUserConfirmation` + token endpoint passthrough

- **Karar:** Identity'nin `RequireConfirmedAccount` ayarı açıldı ve `IUserConfirmation` yerine `ActiveUserConfirmation` (aktif mi?) kaydedildi. Böylece `SignInManager.CanSignInAsync` "aktif mi?" sorusunu cevaplar ve şu üç yerde kullanılır: login sayfası, `/connect/authorize` (açık cookie oturumu) ve `/connect/token` (yeni: token endpoint passthrough ile `AuthorizationController.Exchange`). Token verilirken claim'ler eski token'dan kopyalanmaz, kullanıcı veritabanından yeniden okunur. Pasif teknisyene iş de atanamaz (`IUserRoleService.IsActiveUserInRoleAsync`).
- **Alternatifler:** (1) Kontrolü sadece login sayfasına koymak: açık cookie oturumu ve 14 günlük refresh token ile pasif kullanıcı token almaya devam ederdi. (2) Her API isteğinde kullanıcıyı veritabanından okumak: her istekte ek sorgu; 15 dakikalık gecikme bu proje için kabul edilebilir.
- **Sınır:** Zaten verilmiş bir access token süresi dolana kadar (en fazla 15 dakika) geçerli kalır. Rol değişikliği de en geç bir sonraki token yenilemede etkili olur.
- **Nerede:** `ActiveUserConfirmation`, `Program.cs` (`RequireConfirmedAccount`, `EnableTokenEndpointPassthrough`), `AuthorizationController` (`Authorize`, `Exchange`, `CreateIdentityAsync`), `Login.cshtml.cs`.

### K-31: Teknisyen adları Identity'den toplu okunur (`IUserDirectory`)

- **Karar:** Servis kayıtlarında sadece teknisyen ID'si tutulur; ad soyad cevap hazırlanırken Application'daki `IUserDirectory` ile Identity'den okunur. Bir listedeki tüm aktif teknisyen ID'leri toplanır ve adlar **tek sorguda** (`WHERE Id IN (...)`) alınır. Atanmış teknisyen yoksa sorgu atılmaz. `ServiceOrderResponse.AssignedTechnicianId` alanı, frontend'in beklediği `AssignedTechnician { TechnicianId, FullName, AssignedAt }` nesnesiyle değiştirildi ve liste DTO'suna da eklendi.
- **Alternatifler:** (1) `ServiceOrderAssignment`'tan `ApplicationUser`'a navigation: Domain, Infrastructure'daki Identity sınıfını göremez. (2) Repository'de Identity tablosuyla JOIN yapıp doğrudan DTO üretmek: K-02'deki "repository entity döner" desenini bozar. (3) Adı atama kaydına kopyalamak: kullanıcı adını değiştirince eski kayıtlar güncelliğini yitirir.
- **Neden:** Katman kuralı korunur, N+1 sorgu oluşmaz, ad her zaman güncel gelir.
- **Kapsam dışı:** Atama geçmişinin (`assignments`) listelenmesi; frontend'de opsiyonel, gerekince eklenir.
- **Nerede:** `IUserDirectory`, `UserDirectory`, `AssignedTechnicianResponse`, `ServiceOrderService` (`ToResponseAsync`, `ToListItemsAsync`, `GetTechnicianNamesAsync`), `ServiceOrderRepository` (liste sorgularında aktif atama `Include`'u).

### K-32: Müşteri servis geçmişi, mevcut listeye filtre olarak

- **Karar:** Müşterinin servis geçmişi ayrı bir endpoint yerine mevcut listeye eklenen `?customerId=` filtresiyle alınır; `?status=` ile birlikte kullanılabilir. Olmayan müşteri ID'si 200 ve boş liste döner; geçersiz GUID formatı model binding'de 400 olur.
- **Alternatifler:** `GET /api/Customers/{id}/service-orders` alt kaynağı: REST açısından geçerli, ama aynı sorgunun ikinci bir giriş noktası olurdu. Filtreler için ayrı bir parametre nesnesi (`ServiceOrderFilter`): iki filtre için gereksiz; filtre sayısı artarsa eklenir.
- **Neden:** Filtre semantiği: koşula uyan kayıt yoksa sonuç boş listedir; 404 URL'deki kaynağın kendisi bulunamadığında kullanılır. `CustomerId` foreign key'i üzerinde EF'in oluşturduğu index olduğu için ek migration gerekmez.
- **Nerede:** `ServiceOrderRepository.GetAllAsync`, `ServiceOrdersController.GetAll`.

### K-33: React için ayrı public client ve CORS (Vite proxy değil)

- **Karar:** React uygulaması için Postman'den ayrı bir OpenIddict client'ı (`fixtrack-spa`: public, PKCE zorunlu, redirect `http://localhost:5173/callback`) kaydedildi. Tarayıcının farklı origin'deki API'ye erişebilmesi için CORS kullanıldı; izin verilen origin'ler yapılandırmadan okunur (`Cors:AllowedOrigins`, sadece `appsettings.Development.json`'da tanımlı). `UseCors`, kimlik doğrulamadan önce çalışır. `AllowCredentials` kapalı: token header'da (Bearer) taşınır, cookie ile değil.
- **Alternatifler:** (1) Vite proxy: tarayıcı tek origin görür, CORS gerekmez; ama OpenIddict'in issuer ve yönlendirme adresleri proxy arkasında karışır ve geliştirme ortamı production'dan farklılaşır. (2) Postman client'ına React adresini eklemek: bir istemcinin ayarını değiştirirken diğerini bozma riski.
- **Neden:** SPA ile API'nin farklı adreslerde çalışması gerçek kurulumlarda yaygın; aynı ayar Docker'daki API için de geçerli. Ayar yoksa hiçbir origin'e izin verilmemesi güvenli varsayılandır. Public client'ta secret tutulamaz; kodun ele geçirilmesine karşı koruma PKCE ve kayıtlı redirect URI'lerdir.
- **Nerede:** `OpenIddictClientSeeder` (`CreateOrUpdateAsync`), `Program.cs` (`AddCors`, `UseCors("Frontend")`), `appsettings.Development.json`.

### K-34: React'te OIDC girişi `oidc-client-ts` ile; gerçek çıkış için end session endpoint'i

- **Karar:** Authorization Code + PKCE akışı elle yazılmadı; `oidc-client-ts` (+ `react-oidc-context`) kullanıldı. Kütüphanenin oturumu, uygulamanın kendi `AuthContext` arayüzüne bir adaptörle (`OidcAuthProvider`) çevrildi; sayfalar kütüphaneyi bilmez. Kullanıcı bilgisi (ad, e-posta, rol) **id_token**'dan okunur. Token'lar `sessionStorage`'da tutulur; access token süresi dolmadan refresh token ile yenilenir. Backend'de `name` claim'i ad soyad (boşsa e-posta) oldu, standart `email` scope'u ve claim'i eklendi. Çıkış için OpenIddict end session endpoint'i (`/connect/logout`) eklendi: API'deki cookie oturumu kapatılır ve kayıtlı `post_logout_redirect_uri`'ye (`/login`) dönülür.
- **Alternatifler:** (1) Akışı elle yazmak (PKCE, state, token değişimi, yenileme): öğretici ama güvenlik kodunu sıfırdan yazmak hataya açık. (2) Token'ları sadece bellekte tutmak: XSS'e karşı daha dayanıklı, ama her sayfa yenilemede yeniden giriş gerekir. (3) Çıkışta sadece token'ı silmek: API'deki cookie oturumu (8 saat) açık kalır ve bir sonraki girişte şifre sorulmaz.
- **Neden:** Yaygın ve test edilmiş bir kütüphane güvenlik hatası riskini azaltır. Access token'larımız şifreli olduğu için istemcinin okuyabileceği bilgi id_token'da olmalı. `sessionStorage`, sekme kapanınca silinen ve yenilemede oturumu koruyan makul bir denge.
- **Sınır / risk:** `sessionStorage`, sayfada XSS açığı olursa JavaScript tarafından okunabilir; kullanıcı girdilerinin güvenli gösterilmesi (React'in varsayılan kaçışlaması) bu yüzden önemlidir. Geliştirme modundaki `StrictMode` nedeniyle token yenileme isteği iki kez gidebilir; production build'de görülmez.
- **Nerede:** `frontend/src/auth` (`oidcConfig.ts`, `OidcAuthProvider.tsx`, `AuthContext.ts`, `RequireAuth.tsx`), `frontend/src/pages/CallbackPage.tsx`, `AuthorizationController` (`CreateIdentityAsync`, `Logout`), `Program.cs` (`email` scope, end session endpoint), `OpenIddictClientSeeder`.

### K-35: Frontend'de tek API katmanı (`apiFetch`) ve Türkçe hata eşlemesi

- **Karar:** Tüm API çağrıları `src/api/http.ts` içindeki `apiFetch`'ten geçer: API adresi ve `Authorization: Bearer` eklenir, JSON hazırlanır/çözülür, başarısız cevaplar (ProblemDetails) `ApiError`'a (status, mesaj, alan hataları, title, traceId) çevrilir, ağ hatası `status 0` olur. 401'de katman yalnızca kayıtlı bir handler'ı çağırır (`setUnauthorizedHandler`); yeniden girişe yönlendirmeyi oturum yöneticisi (`OidcAuthProvider`) yapar. Access token, React dışından okunabilmesi için kütüphanenin `sessionStorage`'daki kaydından alınır. Backend'in İngilizce ProblemDetails başlıkları `errors.ts`'te Türkçe mesajlara çevrilir; 500'lerde kullanıcıya `traceId` gösterilir.
- **Alternatifler:** (1) Her API fonksiyonunda `fetch`'i ayrı yazmak: token, hata çözümleme ve 401 davranışı 20 yerde tekrar eder. (2) Axios gibi bir kütüphane: interceptor'lar sağlar ama bu ihtiyaç için `fetch` üzerine ince bir katman yeterli. (3) Backend'de mesajları Türkçe üretmek: API'nin dili istemcinin diline bağlanır; çeviri arayüzün işi.
- **Neden:** Backend'deki merkezi hata yönetiminin (K-23) karşılığı: hata formatı tek yerde yorumlanır, sayfalar sadece `errorMessage`/`fieldErrors` kullanır. Katman React'i bilmediği için test edilebilir ve yeniden kullanılabilir kalır.
- **Nerede:** `frontend/src/api/http.ts`, `frontend/src/api/errors.ts`, `frontend/src/auth/OidcAuthProvider.tsx`, `frontend/src/api/customers.ts`.

### K-36: Giriş formu kimlik sunucusunda kalır; tasarımı frontend'e uyarlanır

- **Karar:** Login formu React'e taşınmadı. API'deki Razor sayfası (`/Account/Login`) React'teki giriş ekranıyla aynı tasarıma getirildi (renkler, IBM Plex yazı tipleri, yerleşim, sistem temasına göre açık/koyu). Sayfa yalnızca kendine ait düz CSS kullanır; form mantığı (`Login.cshtml.cs`) değişmedi.
- **Alternatifler:** (1) React'te form + password grant: OAuth 2.1'de kaldırıldı; şifre SPA'nın JavaScript'inden geçer, PKCE ve tek oturum avantajı kaybolur. (2) React formundan API login'ine cross-origin POST: cookie, CSRF ve SameSite sorunları; kimlik sunucusunun arayüzünü SPA'da yeniden yazmak. (3) API'ye Tailwind build'i eklemek: tek sayfa için Node ve ek build adımı.
- **Neden:** OIDC'de şifreyi yalnızca kimlik sunucusu görür. Kullanıcı açısından iki ekran aynı ürün gibi görünür, güvenlik modeli değişmez.
- **Sınır:** React'teki elle seçilen tema (açık/koyu) bu sayfaya taşınmaz (farklı origin, ayrı localStorage); sayfa sistem temasını izler.
- **Nerede:** `backend/src/FixTrack.API/Pages/Account/Login.cshtml`.

### K-37: Kişi adları backend cevabında; mock veri kaldırıldı

- **Karar:** Servis detayında gösterilen kişilerin adları backend'den gelir: `CreatedByFullName`, durum geçmişinde `ChangedByFullName` (atanan teknisyenin adı zaten K-31 ile geliyordu). Detaydaki tüm kişi ID'leri toplanıp adları tek sorguda okunur. Frontend'de adı boş eski hesaplar için yedek metin ("Adı tanımsız personel") API katmanında uygulanır; personel yönetimi listesinde ise ham değer korunur, yedek metin sadece görüntüde kullanılır (aksi halde düzenleme formuna girip gerçek ad olarak kaydedilirdi). Panoda teknisyen yükü servis listesindeki `assignedTechnician` bilgisinden hesaplanır; personel listesi yalnızca Admin/Receptionist için istenir, teknisyene yeni yetki açılmadı. Teşhis/teklif ve müşteri onayı ekranları "Yakında" olarak kapalı; `src/mocks` tamamen silindi.
- **Alternatifler:** (1) Frontend'in tüm personeli çekip ID → ad eşlemesi yapması: teknisyenin personel listesine erişimi yok ve her sayfada ek istek. (2) Teknisyene `GET /api/users` yetkisi vermek: sadece ad göstermek için gereğinden geniş yetki.
- **Neden:** Ekranın ihtiyaç duyduğu veri tek cevapta gelir; yetkiler değişmez; N+1 yok.
- **Nerede:** `ServiceOrderService.ToResponseAsync`, `ServiceOrderResponse`, `ServiceStatusHistoryResponse`; `frontend/src/api/serviceOrders.ts`, `staff.ts`, `lib/format.ts` (`personName`), `pages/DashboardPage.tsx`, `pages/service-orders/ServiceOrderDetailPage.tsx`.

### K-38: Demo verisi kodla üretilir (DemoDataSeeder), yalnızca boş veritabanına

- **Karar:** Development'ta veritabanında hiç müşteri yoksa API açılışında gerçekçi demo verisi oluşturulur: 5 personel (biri pasif), 12 müşteri, her durumdan 18 servis kaydı, geçmiş tarihli servis defteri ve yeniden atama geçmişi. Durum değişiklikleri ve atamalar Domain metotlarıyla (`ChangeStatus`, `AssignTechnician`) yapılır; `private set` olan zaman damgaları (`ReceivedAt`, `ChangedAt`) kayıttan önce EF `Entry(...).Property(...)` ile geçmişe çekilir. Demo personelin şifresi yapılandırmadan okunur (`DemoData:StaffPassword` / `DEMO_STAFF_PASSWORD`); ayarlanmamışsa seeder çalışmaz.
- **Alternatifler:** (1) Mevcut kayıtları SQL ile düzeltmek: iş kuralları ve servis defteri atlanır, tek seferlik kalır. (2) Elle arayüzden girmek: tekrarlanamaz. (3) SQL betiği: geçmiş tutarlılığı ve kimlik (şifre hash'i) elle yönetilmek zorunda kalır.
- **Neden:** Repoyu klonlayan herkes `docker compose up` ile dolu ve anlamlı bir uygulama görür (portfolio, ekran görüntüleri, demo). Veri iş kurallarından geçtiği için tutarlıdır. Mevcut veriye dokunmadığı için güvenlidir.
- **Sınır:** Yalnızca Development. Integration testleri `Testing` ortamında çalıştığı için etkilenmez.
- **Nerede:** `Infrastructure/Identity/DemoDataSeeder.cs`, `Program.cs`, `docker-compose.yml`, `.env.example`.

### K-39: Frontend için ayrı CI job'ı: lint + tip kontrolü + build

- **Karar:** `ci.yml`'a backend job'ıyla paralel çalışan bir `frontend` job'ı eklendi: Node 24, `npm ci` → `npm run lint` → `npm run build` (`tsc -b` tip kontrolünü de yapar). Mevcut `build-and-test` job'ının adı değiştirilmedi. `paths` filtresi kullanılmadı; her PR'da iki job da çalışır.
- **Alternatifler:** (1) Ayrı bir workflow dosyası: aynı tetikleyiciler iki yerde tekrar eder. (2) `paths: frontend/**` filtresi: required check olarak işaretlenen job, filtrelenen PR'larda hiç başlamaz ve PR "bekliyor" durumunda kalır.
- **Neden:** Tip hatası veya lint ihlali olan frontend kodu `main`'e girmeden PR ekranında görünür. `npm ci` lock dosyasına birebir uyar; `setup-node` npm önbelleğini lock dosyasının hash'ine göre saklar.
- **Sınır:** Frontend'de henüz test yok; eklendiğinde job'a `npm test` adımı yeterli.
- **Nerede:** `.github/workflows/ci.yml` (`frontend` job'ı).
