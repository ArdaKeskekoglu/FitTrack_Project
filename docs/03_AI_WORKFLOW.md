# Yapay Zeka Kullanım ve Hata Günlüğü

## Kullanılan YZ Araçları
- **Antigravity** (2026-12-28, Arda Keşkekoğlu – Faz 0, dal: `feature/phase-0-prep`): Proje dokümanları ve ders ödev isterlerinin analizi, rol paylaşımının belgelere işlenmesi ve yerel ortam araç kontrolü.
- **Antigravity** (2026-12-28, Yusuf Arda Kaya – Faz 1, dal: `feature/phase-1-backend-skeleton`): Katmanlı `.NET 10` backend çözüm iskeleti (`FitTrack.sln`), merkezi `ProblemDetails` hata yönetimi, token tabanlı `ICurrentUser` sahiplik sözleşmesi, `/health` uç noktası ve `xUnit` birim/entegrasyon testlerinin geliştirilmesi.
- **Antigravity** (2026-12-28, Yusuf Arda Kaya – Faz 2, dal: `feature/phase-2-auth-identity`): `ASP.NET Core Identity` (`ApplicationUser`, `FitTrackDbContext`) parola hashleme, kısa ömürlü `JWT` kimlik doğrulama, `POST /api/auth/register`, `POST /api/auth/login`, `GET/PATCH /api/me` uç noktaları ve `T06`/`T07` birim/entegrasyon testlerinin geliştirilmesi.
- **Antigravity** (2026-12-28, Yusuf Arda Kaya – Faz 3, dal: `feature/phase-3-exercise-access-contract`): `Category` ve `Exercise` ortak domain/EF Core veri sözleşmesi, genel ve özel egzersiz sahiplik görünürlük politikası (`IExerciseAccessPolicy`, `WhereAccessibleTo`) ve çapraz kullanıcı izolasyon testlerinin geliştirilmesi.
- **Antigravity** (2026-12-28, Yusuf Arda Kaya – Faz 4, dal: `feature/phase-4-programs`): `TrainingProgram`, `ProgramExercise` ve ortak `Plan` domain/EF Core modelleri, `/api/programs` CRUD + soft-delete arşivleme + bağlı gelecek planı (`409 Conflict`) iş kuralları ve `T01`, `T02`, `T04`, `T08`, `T11` birim/entegrasyon testlerinin geliştirilmesi.

Diğer ekip üyeleri kendi kullandıkları araç, tarih, amaç ve Issue/PR bilgilerini geliştirmeler ilerledikçe buraya eklemelidir.

## Başarılı Prompt Örnekleri
1. **Gerçekleşen (Faz 1 – Kişi 2, dal: `feature/phase-1-backend-skeleton`):** *"Ödev isterlerini ve repodaki mimari/görev dağılımı belgelerini inceleyerek Kişi 2 (Yusuf Arda Kaya) görevlerini faz faz ilerlet."*
   - **Sonuç:** `AGENTS.md`, `Dockerfile` ve `.github/workflows/ci.yml` yollarıyla birebir uyumlu `src/backend/FitTrack.sln` (4 katmanlı proje) ve `tests/backend/FitTrack.Tests.csproj` oluşturuldu; `400/401/404/409/500` `ProblemDetails` eşlemesi, gizli veri sızdırmayan hata yakalayıcı, `ICurrentUser` sahiplik sözleşmesi ve `/health` (`200/503`) uç noktası `17/17` geçen `xUnit` testiyle doğrulandı.
2. **Gerçekleşen (Faz 2 – Kişi 2, dal: `feature/phase-2-auth-identity`):** Faz 1 onayı sonrası Faz 2 kimlik doğrulama, `Identity` parola hashleme, `JWT` üretimi/doğrulaması, `/api/auth/register`, `/api/auth/login`, `GET/PATCH /api/me` ve `T06`/`T07` testlerinin geliştirilmesi.
   - **Sonuç:** `FitTrackDbContext` (bağımsız migration üretmeden Kişi 3 ile uyumlu), `AuthService`, `ProfileService`, `JwtSigningKeyProvider`, `JwtTokenGenerator`, `AuthController` ve `MeController` geliştirildi; Kişi 1'in beklediği parola ve kayıt sonrası token DTO sözleşmesi `docs/02_ARCHITECTURE.md` içine işlendi; toplam `36/36` `xUnit` testi geçti.
3. **Gerçekleşen (Faz 3 – Kişi 2, dal: `feature/phase-3-exercise-access-contract`):** *"pushla ve eşitle sonra faz 3e başla"* — Faz 3 kütüphane ortak erişim sözleşmesi kapsamında Kişi 3'ün egzersiz API/seed modülüne müdahale etmeden ortak `Category`/`Exercise` varlıklarının, EF Core ilişkisel kurallarının ve `IExerciseAccessPolicy` sahiplik izolasyonunun kurulması.
   - **Sonuç:** Genel (`OwnerId == null`) ve özel (`OwnerId == userId`) egzersiz erişim kuralları, `DeleteBehavior.Restrict` yabancı anahtar bütünlüğü ve başka kullanıcıya ait özel egzersiz ID'lerinde bilgi sızdırmayan `404` maskelemesi birim ve entegrasyon testleriyle doğrulandı.
4. **Gerçekleşen (Faz 4 – Kişi 2, dal: `feature/phase-4-programs`):** `US-03` ve `US-04` için kişisel program yönetimi API'si (`GET/POST /api/programs`, `GET/PUT/DELETE /api/programs/{id}`), egzersiz sıralaması (`sortOrder`), sahiplik izolasyonu, soft-delete arşivleme ve bağlı gelecek planı varken `409 Conflict` koruması ile `T01`, `T02`, `T04`, `T08`, `T11` testlerinin geliştirilmesi.
   - **Sonuç:** Bileşik anahtarlı `ProgramExercises` güncelleme uzlaştırması (`SortOrder`), başka kullanıcı erişiminde veri değişmeme garantisi (`T08`) ve aktif gelecek plan iptal edilene kadar arşivleme engeli (`T11`) dahil tüm senaryolar otomatik testlerle doğrulandı.

İlerleyen fazlar için planlanan prompt taslakları (uygulandıkça gerçek sonuç ve PR bağlantısı eklenecektir):
- US-03 için Program oluşturma API'sini mimariye uygun geliştir; boş isim, bilinmeyen egzersiz ve sahiplik için test yaz.
- Egzersiz arama ekranını mevcut API'ye bağla ve yükleniyor/boş/hata durumlarını test et.
- Planlı aktivite kayıtlarında tekil plan ilişkisi ve transaction ile çift kayıt oluşmasını engelle; entegrasyon testi yaz.

## YZ Hataları ve İnsan Müdahalesi
### Olay 1: ASP.NET Core `ApiBehaviorOptions` Kayıt Sırası Nedeniyle Özel `ProblemDetails` Fabrikasının Ezilmesi
- **Tarih / kişi / araç:** 2026-12-28 / Yusuf Arda Kaya (Kişi 2) / Antigravity
- **İlgili Faz ve Dal:** Faz 1 – Backend İskeleti (`BE-01`), `feature/phase-1-backend-skeleton`
- **Prompt ve YZ çıktısının özeti:** Faz 1 merkezi hata yapısı kurulurken `[ApiController]` otomatik model doğrulama hatalarının `errorCode = "validation_error"` ve `traceId` alanlarıyla dönmesi için `ProblemDetailsSetup.AddApiErrorHandling()` içinde `services.Configure<ApiBehaviorOptions>(...)` tanımlandı ve `Program.cs` içinde `builder.Services.AddControllers()` çağrısından önce kaydedildi.
- **Hatanın tespiti ve kanıtı:** `dotnet test tests/backend/FitTrack.Tests.csproj` çalıştırıldığında `ApiSkeletonIntegrationTests.ModelStateValidationFailure_Returns400ValidationProblemDetails` testi `KeyNotFoundException` (`GetProperty("errorCode")`, `16/17` başarılı, `1` başarısız) ile hata verdi. `AddControllers()` çağrısının MVC'nin varsayılan `ApiBehaviorOptionsSetup` yapılandırmasını daha sonra devreye sokarak özel `InvalidModelStateResponseFactory` tanımını ezdiği belirlendi.
- **İnsan müdahalesi veya düzeltme:** `ProblemDetailsSetup.cs` içinde `Configure<ApiBehaviorOptions>` yerine kayıt sırasından bağımsız çalışan `PostConfigure<ApiBehaviorOptions>` kullanıldı ve `Program.cs` içinde `AddControllers()` çağrısı `AddApiErrorHandling()` öncesine alındı.
- **Tekrar testi ve gerçek sonuç:** `dotnet format src/backend/FitTrack.sln --verify-no-changes --no-restore`, `dotnet build src/backend/FitTrack.sln --no-restore` (`0 Uyarı, 0 Hata`) ve `dotnet test tests/backend/FitTrack.Tests.csproj` çalıştırıldı; `17/17` testin tamamı geçti.

### Olay 2: İlk Paket Sabitlemesinde Geçişli `NU1903` Güvenlik Açığı Uyarısı
- **Tarih / kişi / araç:** 2026-12-28 / Yusuf Arda Kaya (Kişi 2) / Antigravity
- **İlgili Faz ve Dal:** Faz 1 – Backend İskeleti (`BE-01`), `feature/phase-1-backend-skeleton`
- **Prompt ve YZ çıktısının özeti:** `.NET 10` hedefiyle oluşturulan `FitTrack.Api.csproj` ve `FitTrack.Tests.csproj` dosyalarında paket sürümleri başlangıçta `10.0.0` olarak sabitlendi.
- **Hatanın tespiti ve kanıtı:** `dotnet restore src/backend/FitTrack.sln` çıktısında geçişli `Microsoft.OpenApi 2.0.0` paketi için yüksek önem dereceli `NU1903` (`GHSA-v5pm-xwqc-g5wc`) uyarısı görüldü ve `dotnet list src/backend/FitTrack.sln package --vulnerable --include-transitive` ile teyit edildi.
- **İnsan müdahalesi veya düzeltme:** Paket sürümleri güncel güvenlik yamalı `10.0.16` sürümüne yükseltildi.
- **Tekrar testi ve gerçek sonuç:** Yeniden çalıştırılan `dotnet restore` ve `--vulnerable --include-transitive` taramasında 5 projenin tamamında `0` güvenlik açığı ve `0` uyarı doğrulandı.

### Olay 3: Faz 2 `Npgsql` Geçişli `Microsoft.Bcl.Cryptography` Güvenlik Uyarısı ve Nullable DTO Akışı
- **Tarih / kişi / araç:** 2026-12-28 / Yusuf Arda Kaya (Kişi 2) / Antigravity
- **İlgili Faz ve Dal:** Faz 2 – Kimlik (`BE-02`), `feature/phase-2-auth-identity`
- **Prompt ve YZ çıktısının özeti:** Faz 2'de `Npgsql.EntityFrameworkCore.PostgreSQL 10.0.4` eklendi ve tutarlı Türkçe doğrulama mesajları için istek DTO alanları nullable (`string?`) yapıldı.
- **Hatanın tespiti ve kanıtı:** Doğrulama koşusunda `36/36` test geçmesine rağmen `dotnet list package --vulnerable --include-transitive` çıktısında geçişli `Microsoft.Bcl.Cryptography 10.0.2` için `NU1903` (`GHSA-jhxf-6qff-p2jg`) ve `AuthService.cs` içinde iki adet `CS8604` derleyici uyarısı tespit edildi.
- **İnsan müdahalesi veya düzeltme:** `FitTrack.Infrastructure.csproj` içine güvenlik yamalı `Microsoft.Bcl.Cryptography 10.0.16` doğrudan referans eklendi; `AuthInputValidator` metotlarının doğrulanmış `Password` değerini tuple içinde döndürmesi sağlanarak `CS8604` uyarıları giderildi.
- **Tekrar testi ve gerçek sonuç:** `dotnet restore`, `--vulnerable --include-transitive`, `dotnet format --verify-no-changes`, `dotnet build` (`0 Uyarı, 0 Hata`) ve `dotnet test` (`36/36` başarılı) doğrulandı.
