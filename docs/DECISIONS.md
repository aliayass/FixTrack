# FixTrack Karar Kaydı

Bu belge projede alınan önemli gereksinim ve mimari kararlarını kısaca kaydeder: **ne** karar verildi, **neden** ve **nerede** uygulandı. Yeni kararlar en alta eklenir. Bir karar değişirse eski kayıt silinmez; yeni bir kayıt eklenir ve eskisi "Değiştirildi" olarak işaretlenir.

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

- **Karar:** Controller içinden yetki reddi `StatusCode(StatusCodes.Status403Forbidden, ...)` ile döner.
- **Neden:** Varsayılan authentication scheme Identity cookie'si; `Forbid()` 403 yerine AccessDenied sayfasına 302 yönlendirmesi üretir.
- **Nerede:** `ServiceOrdersController.ChangeStatus`.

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
| 409 | İstek doğru ama kaynağın mevcut durumuyla çelişiyor (geçersiz durum geçişi, aynı teknisyene tekrar atama) |

- **Nerede:** Tüm controller'lar; özel exception'lar `InvalidStatusTransitionException`, `InvalidAssignmentException` (409), `InvalidTechnicianException` (400), `ServiceOrderAccessDeniedException` (403).

### K-12: Enum'lar JSON'da isimle, değer tipleri nullable + `[Required]`

- **Karar:** `JsonStringEnumConverter(allowIntegerValues: false)`; istekteki zorunlu enum ve `Guid` alanları nullable tanımlanır (`ServiceStatus?`, `Guid?`).
- **Neden:** `"Diagnosed"` okunabilir, sayılar tanımsız değerlere yol açar. Değer tipleri null olamadığı için nullable yapılmazsa `[Required]` eksik alanı yakalamaz.
- **Nerede:** `Program.cs`, `ChangeServiceStatusRequest`, `AssignTechnicianRequest`.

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
