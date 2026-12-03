# FixTrack Yol Haritası

Bu belge FixTrack'in geliştirme sırasını ve her özellikte izlenen çalışma akışını tanımlar. Durumlar ilerledikçe güncellenir.

## Mevcut durum

| Alan | Durum |
|---|---|
| Katmanlı mimari (Domain, Application, Infrastructure, API) | ✅ |
| PostgreSQL + EF Core + migration'lar | ✅ |
| Customer CRUD API | ✅ |
| ASP.NET Core Identity (kullanıcı, rol, login) | ✅ |
| OpenIddict: Authorization Code + PKCE, refresh token | ✅ |
| Bearer token ile korunan API (401) | ✅ |
| Rol bazlı yetkilendirme (403) | ✅ |
| Servis kaydı oluşturma | ✅ |
| Servis listeleme ve detay | ✅ |
| Servis durumu değiştirme (geçiş kuralları Domain'de) | ✅ |
| Personel kullanıcısı oluşturma ve listeleme | ✅ |
| Teknisyene atama | ✅ |
| Teknisyenin kendisine atanan servisleri görmesi | ✅ |
| Domain unit testleri | ✅ |
| Merkezi hata yönetimi (ProblemDetails) | ✅ |
| Customer API'nin gözden geçirilmesi | ✅ |
| Integration testleri | ✅ |
| CI: GitHub Actions (her PR'da build + test) | ✅ |
| API için Dockerfile ve docker-compose | ✅ |
| React frontend: statik tasarım (mock veri) | ✅ |
| React frontend: API entegrasyonu | ⏳ Sıradaki |

---

## Bölüm 1: Her özellik için çalışma akışı

```text
1. Issue   → GitHub'da işi tanımla (ne, neden, kabul kriterleri)
2. Branch  → main'den ayrı bir dal aç
3. Kod     → küçük, tek amaçlı commit'lerle geliştir
4. Test    → build + Postman (+ otomatik testler)
5. PR      → Pull Request aç, açıklamasını yaz
6. Review  → kodu PR ekranında gözden geçir
7. Merge   → Squash and merge, branch'i sil
```

### Branch isimlendirme

| Önek | Kullanım |
|---|---|
| `feature/` | Yeni özellik |
| `fix/` | Hata düzeltme |
| `test/` | Yalnızca test ekleme veya düzenleme |
| `chore/` | Temizlik, yapılandırma, dokümantasyon |

### Commit mesajları

Conventional Commits: `feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`.
Commit öncesi her zaman `git status` ve `git diff` ile kontrol edilir.

### Bitti tanımı (Definition of Done)

Bir özellik aşağıdakilerin hepsi sağlandığında "bitti" sayılır:

- [ ] Kabul kriterlerinin hepsi sağlanıyor
- [ ] Build hatasız
- [ ] Mutlu senaryo ve hata senaryoları test edildi
- [ ] Rol kontrolü düşünüldü
- [ ] Gereksiz veya ölü kod yok
- [ ] PR açıklaması yazıldı ve merge edildi

---

## Bölüm 2: Fazlar

### Faz 0: Temizlik ve dokümantasyon

- [x] Boş `AccountController` dosyasını sil
- [x] `AuthorizationController` içindeki kullanılmayan `parameters` değişkenini kaldır
- [x] README'yi güncel duruma getir ve Authentication bölümü ekle
- [x] Bu yol haritasını repoya ekle

### Faz 1: Servis yönetimi

Her madde ayrı issue, branch ve PR olarak ilerler.

| # | Özellik | Ana öğrenme konusu | Durum |
|---|---|---|---|
| 1.1 | Servis kaydı oluşturma (+ ilk durum geçmişi) | İlişkili entity'ler, iki tabloya birlikte kayıt | ✅ |
| 1.2 | Servis listeleme ve detay | `Include`, DTO mapping, filtreleme | ✅ |
| 1.3 | Servis durumu değiştirme (+ geçmiş kaydı) | Durum geçiş kuralları | ✅ |
| 1.4 | Personel kullanıcısı oluşturma ve listeleme (Admin) | `UserManager`, Identity hata sonuçları | ✅ |
| 1.5 | Teknisyene atama | Tek aktif atama kuralı, unique index | ✅ |
| 1.6 | Teknisyenin kendisine atanan servisleri görmesi | Token'dan kullanıcı kimliği okuma, kaynak bazlı yetkilendirme | ✅ |

### Faz 2: Domain unit testleri

Elle yapılan Postman testleri her özellikte uzadığı için unit testler sağlamlaştırmadan önceye alındı.

- [x] Test projesinin hazırlanması
- [x] Durum geçiş kuralları (`ChangeStatus`)
- [x] Atama kuralları (`AssignTechnician`, `IsAssignedTo`)

Hedef yüzde yüz coverage değil; en önemli kuralların korunmasıdır.

### Faz 3: Sağlamlaştırma

- [x] Merkezi hata yönetimi (ProblemDetails); controller'lardaki `try/catch` blokları kaldırılır
- [x] İstek validasyonu (DataAnnotations); integration testleriyle doğrulandı
- [x] Customer API'nin bu kurallarla gözden geçirilmesi
- [x] Integration test: kritik endpoint'ler uçtan uca
  - [x] Altyapı (WebApplicationFactory, Testcontainers PostgreSQL, test kimlik doğrulaması)
  - [x] Customers API
  - [x] ServiceOrders API (durum, atama, teknisyen kısıtları)
  - [x] Users API

### Faz 4: Docker ve CI

CI, anında fayda sağladığı (her PR'da 52 test) için Docker'dan önce yapıldı.

- [x] GitHub Actions: her PR'da ve main'e her push'ta build + unit + integration test
- [x] API için Dockerfile
- [x] API + PostgreSQL için docker-compose

### Faz 5: React frontend

**5a. Statik tasarım (mock veri)**: `frontend/`

- [x] Vite + React + TypeScript + Tailwind kurulumu
- [x] Login ekranı (mock, rol seçerek)
- [x] Müşteri listesi ve formları
- [x] Servis listesi, detay, cihaz kabul formu
- [x] Durum değiştirme, teknisyen atama, Tezgâhım, personel ekranları
- [x] Role göre menü ve ekranlar

**5b. API entegrasyonu**

- [ ] Backend: SPA için OpenIddict client + CORS
- [ ] Login: OIDC Authorization Code + PKCE (`MockAuthProvider` yerine)
- [ ] `src/api/*` fonksiyonlarını mevcut endpoint'lere bağlama (müşteri, servis, durum, atama, `/my`, personel)
- [ ] 401/403/400/409 ProblemDetails cevaplarının arayüzde gösterilmesi
- [ ] Frontend ile backend arasındaki farkların giderilmesi (README → Frontend)

**5c. Tasarımda olup backend'de olmayanlar** (ihtiyaca göre ayrı fazlar)

- [ ] Müşterinin servis geçmişi (`?customerId=` filtresi)
- [ ] Teşhis ve fiyat teklifi
- [ ] Müşteri onayı
- [ ] Personel düzenleme, aktif/pasif

### Faz 6: Portfolio

- [ ] README: açıklama, mimari diyagram, kurulum, ekran görüntüleri
- [ ] Kısa demo videosu veya GIF
- [ ] CV maddeleri ve proje anlatımı

---

## Kurallar

1. Bir anda tek iş: bir PR merge edilmeden yenisine başlanmaz.
2. Önce gereksinim, sonra kod.
3. İhtiyaç yoksa ekleme yok: yeni paket, katman veya pattern ancak somut bir sorunu çözüyorsa eklenir.
4. `main` her zaman çalışır durumdadır; yarım iş yalnızca branch'te durur.
