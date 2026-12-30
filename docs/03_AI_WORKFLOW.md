# Yapay Zeka Kullanım ve Hata Günlüğü

## Kullanılan YZ Araçları
- **Antigravity** (2026-12-28, Arda Keşkekoğlu – Faz 0, dal: `feature/phase-0-prep`, PR #1): Proje dokümanları ve ders ödev isterlerinin analizi, rol paylaşımının belgelere işlenmesi ve yerel ortam araç kontrolü.
- **Antigravity** (2026-12-28, Ömer Berat Kaygısız – Kişi 1, Faz 0 – Proje Hazırlığı, dal: `feature/phase-0-ui-ux-log`, PR #2): **FitTrack Frontend UI/UX ve Kullanıcı Akışları** — PRD ve mimariye uygun frontend ekranlarının, kullanıcı akışlarının ve ortak bileşenlerin belirlenmesi (11 ekran grubu, navigasyon yapısı, kullanıcı akışları, Loading/Empty/Error/Success/Validation durumları, mobil/masaüstü düzeni ve ortak bileşenler). Beş maddelik düzeltme için takip promptu sonrasında tasarım PRD kapsamına uygun şekilde netleştirildi; kod değişikliği yapılmadı.
- **Antigravity** (2026-12-28, Yusuf Arda Kaya – Faz 1, dal: `feature/phase-1-backend-skeleton`, PR #3): Katmanlı `.NET 10` backend çözüm iskeleti (`FitTrack.sln`), merkezi `ProblemDetails` hata yönetimi, token tabanlı `ICurrentUser` sahiplik sözleşmesi, `/health` uç noktası ve `xUnit` birim/entegrasyon testlerinin geliştirilmesi.
- **Antigravity** (2026-12-28, Yusuf Arda Kaya – Faz 2, dal: `feature/phase-2-auth-identity`, PR #4): `ASP.NET Core Identity` (`ApplicationUser`, `FitTrackDbContext`) parola hashleme, kısa ömürlü `JWT` kimlik doğrulama, `POST /api/auth/register`, `POST /api/auth/login`, `GET/PATCH /api/me` uç noktaları ve `T06`/`T07` birim/entegrasyon testlerinin geliştirilmesi.
- **Antigravity** (2026-12-28, Yusuf Arda Kaya – Faz 3, dal: `feature/phase-3-exercise-access-contract`, PR #5): `Category` ve `Exercise` ortak domain/EF Core veri sözleşmesi, genel ve özel egzersiz sahiplik görünürlük politikası (`IExerciseAccessPolicy`, `WhereAccessibleTo`) ve çapraz kullanıcı izolasyon testlerinin geliştirilmesi.
- **Antigravity** (2026-12-28, Yusuf Arda Kaya – Faz 4, dal: `feature/phase-4-programs`): `TrainingProgram`, `ProgramExercise` ve ortak `Plan` domain/EF Core modelleri, `/api/programs` CRUD + soft-delete arşivleme + bağlı gelecek planı (`409 Conflict`) iş kuralları ve `T01`, `T02`, `T04`, `T08`, `T11` birim/entegrasyon testlerinin geliştirilmesi.
- **Antigravity** (2026-12-28, Arda Keşkekoğlu – Faz 1, dal: `feature/phase-1-db-health-docker`): Gerçek veritabanı sağlık kontrolü (`DatabaseHealthCheck` – `200/503` ve `T13`), `FitTrackDbContextFactory`, ilk PostgreSQL EF Core migration (`InitialSchema`), başlangıçta otomatik PostgreSQL migration yardımcısı (`ApplyFitTrackMigrationsAsync`), yerel `dotnet-ef` araç bildirimi ve `TestDatabaseWebApplicationFactory` PostgreSQL `MigrateAsync` entegrasyonu.
- **Antigravity** (2026-12-28, Arda Keşkekoğlu – Faz 3, dal: `feature/phase-3-exercises-api-seed`): İdempotent başlangıç egzersiz kütüphanesi seed'i (`ExerciseLibrarySeeder` – 5 kategori, 16 ortak egzersiz), `IExerciseLibraryService` / `ExerciseLibraryService`, `GET /api/categories`, `GET/POST /api/exercises` uç noktaları ve `xUnit` entegrasyon testlerinin (`60/60`) geliştirilmesi.

- **Antigravity** (2026-12-28, Ömer Berat Kaygısız – Kişi 1, Faz 4 – Program Yönetimi Frontend, dal: `feature/phase-4-frontend-programs`): `ProgramsPage` (`/programs`), `ProgramFormPage` (`/programs/new`, `/programs/:id/edit`), `programsApi.ts`, `ConfirmDialog`, dinamik düzenleme rotası, `ExerciseBrowser` yeniden kullanımı, soft-delete arşivleme (`409` Takvim bağlantısı, `404`), `Programs.test.tsx` (`46/46`) ve dokümantasyon güncellemeleri.
- **Antigravity** (2026-12-28, Ömer Berat Kaygısız – Kişi 1, Faz 5 – Takvim ve Aktivite Kaydı Frontend, dal: `feature/phase-5-frontend-calendar-activity`): `CalendarPage` (`/calendar`), `CreatePlanModal`, `ActivityLogPage` (`/activities/new` planlı ve bağımsız kayıt), `plansApi.ts`, `activitiesApi.ts`, `utils/date.ts`, URL query string desteği, `CalendarActivity.test.tsx` (`56/56`) ve dokümantasyon güncellemeleri.
- **Antigravity** (2026-12-28, Ömer Berat Kaygısız – Kişi 1, Faz 6 – Dashboard, Geçmiş, İstatistikler ve Responsive Frontend, dal: `feature/phase-6-frontend-dashboard-history-stats`): `DashboardPage` (`/`), `HistoryPage` (`/history`), `StatsPage` (`/stats`), `ActivityLogPage` düzenleme modu (`/activities/:id/edit`), `statsApi.ts`, `activitiesApi.ts` CRUD tamamlama, `DateRangeFilter`, haftalık takvim yardımcısı, responsive düzen kontrolü, `DashboardHistoryStats.test.tsx` (`64/64`) ve dokümantasyon güncellemeleri.

- **Antigravity** (2026-12-28, Arda Keşkekoğlu – Faz 5, dal: `feature/phase-5-plans-activities`): `Activity` ve `ActivityItem` domain/EF Core modelleri, `AddActivities` PostgreSQL migration (nullable unique `PlanId` index + `(UserId, ActivityDate)` index), `PlanService`/`PlansController` (`/api/plans`, `/cancel`), `ActivityService`/`ActivitiesController` (`/api/activities`, atomik transaction + `409` çift kayıt engeli + silmede planı `Planned` durumuna döndürme + snapshot) ve `T03`/`T04`/`T09`/`T10`/`T12` testlerinin (`70/70`) geliştirilmesi.
- **Antigravity** (2026-12-28, Arda Keşkekoğlu – Faz 6, dal: `feature/phase-6-stats-api`): `StatsCalculator`, `IStatsService`/`StatsService`, `GET /api/stats?from=&to=` (`StatsController`) tarih aralığı aktivite adedi ve kategori dağılımı API'si ile `T05` birim/entegrasyon testlerinin (`75/75`) geliştirilmesi.
- **Antigravity** (2026-12-28, Arda Keşkekoğlu – Faz 7, dal: `feature/phase-7-deploy-readiness`): Bulut PostgreSQL URI desteği (`PostgreSqlConnectionStringNormalizer` + `DATABASE_URL` yedeği), HTTPS ters vekil (`UseForwardedHeaders`) yapılandırması, `README.md` Render + Neon canlıya alma rehberi ve birim testlerinin (`81/81`) eklenmesi.
- **Antigravity** (2026-12-28, Yusuf Arda Kaya – Faz 5, dal: `feature/phase-5-api-review-tests`): Kişi 1 ve Kişi 3'ün birleştirilen Faz 5–7 kodlarının API sözleşmesi/sahiplik incelemesi, `ActivityService` içinde arşivlenmiş programa bağlı tamamlanmış aktivite silindiğinde aktif plan canlanmasını önleyen `Cancelled` geçişi ve veritabanı erişimi öncesi ön doğrulama düzeltmesi ile modüller arası entegrasyon testlerinin (`84/84`) geliştirilmesi.
- **Antigravity** (2026-12-28, Yusuf Arda Kaya – Faz 6, dal: `feature/phase-6-authz-negative-regression`): JWT algoritma sabitlemesi (`ValidAlgorithms = [HmacSha256]`), `403 ProblemDetails` hata kodu eşlemesi ve tüm korunan 19 API uç noktası genelinde yetkisiz erişim (`401`), sahte JWT vektörleri, sahte `userId`/`ownerId` enjeksiyonu, IDOR varlık maskelemesi (`404`) ve sınır değer negatif regresyon test paketinin (`107/107`) geliştirilmesi.
- **Antigravity** (2026-12-28, Yusuf Arda Kaya – Faz 7, dal: `feature/phase-7-backend-security-ci`): HTTP güvenlik başlıkları (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `/api` ve `/health` için `Cache-Control: no-store`), `/api/auth/*` için yapılandırılabilir hız sınırlama (`AddRateLimiter` → `429 ProblemDetails` + `Retry-After`), Kestrel sunucu başlığı gizleme ve gövde sınırı (`256 KB`), `Directory.Build.props` (`TreatWarningsAsErrors`, `NuGetAudit`) + `ci.yml` backend güvenlik kapısı ve entegrasyon testlerinin (`110/110`) geliştirilmesi.
- **Antigravity** (2026-12-28, Yusuf Arda Kaya – Faz 8, dal: `feature/phase-8-docs-submission`): `README.md`, `docs/02_ARCHITECTURE.md` (`ADR-05` ve kesinleşen API/güvenlik kuralları), `docs/04_TEST_REPORT.md`, `docs/07_TESLIM_KONTROL.md` ve `SUBMISSION.json` teslim öncesi denetimi ile zorunlu depo yapısı / `docs/01–04` başlıkları / `SUBMISSION.json` şema sözleşmesini otomatik koruyan `SubmissionAndDocsContractTests` (`113/113`) birim testlerinin eklenmesi.
- **Antigravity** (2026-12-29, Ömer Berat Kaygısız – Kişi 1, Faz 7 – Profil Ekranı Frontend, dal: `feature/phase-7-frontend-profile`, PR #24): `ProfilePage` (`/profile`), `GET/PATCH /api/me` entegrasyonuyla görünen ad güncelleme ve salt okunur e-posta görünümü ile `Profile.test.tsx` (`71/71`) birim/entegrasyon testlerinin eklenmesi.
- **Antigravity** (2026-12-29, Ömer Berat Kaygısız – Kişi 1, Tasarım Yenileme, dal: `feature/aqua-pearl-ui-redesign`, PR #25): Merkezi tasarım tokenları üzerinden tüm MVP ekranlarının, navigasyon kabuğunun ve ortak bileşenlerin iş mantığına dokunulmadan **Aqua Pearl & Champagne** tasarım sistemine taşınması (`38` dosya, `lint` `0` hata/`0` uyarı, `build` ve `71/71` `Vitest` testi).

## Başarılı Prompt Örnekleri

### 1. Frontend ekran tasarımı ve kullanıcı akışları
- **Tarih:** 2026-12-28
- **Geliştirici:** Ömer Berat Kaygısız (Kişi 1)
- **YZ aracı:** Antigravity
- **Faz:** 0 – Proje Hazırlığı (PR #2)

**Kullanılan prompt:**
```text
FitTrack PRD ve mimari belgelerine dayanarak
uygulamanın frontend ekranlarını ve kullanıcı akışlarını tasarla.

Beklentiler:

1. MVP'de bulunması gereken bütün ekranları belirle.
2. Her ekranın amacını ve temel işlevlerini açıkla.
3. Ekranlar arasındaki navigasyon ilişkilerini göster.
4. Kayıt, giriş, program oluşturma, takvim ve aktivite
   kaydetme kullanıcı akışlarını ayrı ayrı oluştur.
5. Her ekran için Loading, Empty, Error, Success ve
   Validation durumlarını değerlendir.
6. Masaüstü ve mobil kullanım ihtiyaçlarını belirle.
7. Tekrarlanabilir UI bileşenlerini tespit et.

Ana kullanıcı akışını Mermaid diyagramlarıyla göster.

PRD'de bulunmayan özellikleri ekleme.
Kalori, kilo takibi, otomatik egzersiz önerisi veya
sağlık tavsiyesi gibi kapsam dışı özellikleri önerme.

Henüz kod yazma ve dosya değiştirme.
Önce tasarım ve akış önerilerini sun.
```

**Düzeltme için kullanılan takip promptu:**
```text
Hazırladığın frontend ekranları ve kullanıcı akışları
tasarımını yeniden incele.

Şu konuları netleştir:

1. Mobil navigasyonda tüm MVP ekranlarına erişilebilsin.
2. Program silme işlemi PRD'ye uygun şekilde
   arşivleme olarak isimlendirilsin.
3. Belgelerde tanımlanmayan parola ve DTO kurallarını
   kendin belirleme.
4. Kayıt işleminin token davranışını backend ekibinden
   netleştirilmesi gereken konu olarak bırak.
5. Mevcut PRD kapsamını genişletme.

Sadece gerekli düzeltmeleri yap.
Kod yazma ve dosya değiştirme.
```

**Sonuç:** İlk çıktı; MVP ekranlarını, rotaları, API bağlantılarını, navigasyonu, kullanıcı akışlarını, ekran durumlarını, mobil/masaüstü ihtiyaçlarını ve ortak bileşenleri belirledi. Takip promptundan sonra mobil navigasyon tüm MVP ekranlarına erişecek şekilde netleştirildi; program işlemlerinde "Arşivle" terimi tutarlı hâle getirildi; belgelerde bulunmayan parola ve DTO kuralları varsayılmaktan çıkarıldı; kayıt sonrası token davranışı backend kararı olarak bırakıldı ve kapsam PRD ile sınırlandırıldı. Kod veya proje dosyası değiştirilmedi.

### 2. Katmanlı `.NET 10` Backend Çözüm İskeleti ve Merkezi `ProblemDetails` Altyapısı
- **Tarih:** 2026-12-28
- **Geliştirici:** Yusuf Arda Kaya (Kişi 2)
- **YZ aracı:** Antigravity
- **Faz:** 1 – Backend İskeleti (`feature/phase-1-backend-skeleton`, PR #3)
- **Kullanılan prompt:** *"Ödev isterlerini ve repodaki mimari/görev dağılımı belgelerini inceleyerek Kişi 2 (Yusuf Arda Kaya) görevlerini faz faz ilerlet."*
- **Sonuç:** `AGENTS.md`, `Dockerfile` ve `.github/workflows/ci.yml` yollarıyla birebir uyumlu `src/backend/FitTrack.sln` (4 katmanlı proje) ve `tests/backend/FitTrack.Tests.csproj` oluşturuldu; `400/401/404/409/500` `ProblemDetails` eşlemesi, gizli veri sızdırmayan hata yakalayıcı, `ICurrentUser` sahiplik sözleşmesi ve `/health` (`200/503`) uç noktası `17/17` geçen `xUnit` testiyle doğrulandı.

### 3. `ASP.NET Core Identity` + Kısa Ömürlü `JWT` Kimlik ve Profil Modülü
- **Tarih:** 2026-12-28
- **Geliştirici:** Yusuf Arda Kaya (Kişi 2)
- **YZ aracı:** Antigravity
- **Faz:** 2 – Kimlik (`feature/phase-2-auth-identity`, PR #4)
- **Sonuç:** `FitTrackDbContext` (bağımsız migration üretmeden Kişi 3 ile uyumlu), `AuthService`, `ProfileService`, `JwtSigningKeyProvider`, `JwtTokenGenerator`, `AuthController` ve `MeController` geliştirildi; Kişi 1'in beklediği parola ve kayıt sonrası token DTO sözleşmesi `docs/02_ARCHITECTURE.md` içine işlendi; toplam `36/36` `xUnit` testi geçti.

### 4. Egzersiz Kütüphanesi Ortak Veri ve Sahiplik Erişim Sözleşmesi
- **Tarih:** 2026-12-28
- **Geliştirici:** Yusuf Arda Kaya (Kişi 2)
- **YZ aracı:** Antigravity
- **Faz:** 3 – Kütüphane (`feature/phase-3-exercise-access-contract`, PR #5)
- **Sonuç:** Genel (`OwnerId == null`) ve özel (`OwnerId == userId`) egzersiz erişim kuralları, `DeleteBehavior.Restrict` yabancı anahtar bütünlüğü ve başka kullanıcıya ait özel egzersiz ID'lerinde bilgi sızdırmayan `404` maskelemesi birim ve entegrasyon testleriyle (`45/45`) doğrulandı.

### 5. Kişisel Antrenman Programları CRUD, Sahiplik İzolasyonu ve Arşivleme (`US-03`, `US-04`)
- **Tarih:** 2026-12-28
- **Geliştirici:** Yusuf Arda Kaya (Kişi 2)
- **YZ aracı:** Antigravity
- **Faz:** 4 – Programlar (`feature/phase-4-programs`)
- **Sonuç:** `GET/POST /api/programs` ve `GET/PUT/DELETE /api/programs/{id}` uç noktaları, bileşik anahtarlı `ProgramExercises` sıralama (`SortOrder`) uzlaştırması, başka kullanıcı erişiminde veri değişmeme garantisi (`T08`) ve aktif gelecek plan iptal edilene kadar `409 Conflict` arşivleme koruması (`T11`) dahil toplam `56/56` `xUnit` testiyle doğrulandı.

### 6. Frontend Program Yönetimi Ekranları ve Arşivleme Akışı (`M04`, `US-03`, `US-04`)
- **Tarih:** 2026-12-28
- **Geliştirici:** Ömer Berat Kaygısız (Kişi 1)
- **YZ aracı:** Antigravity
- **Faz:** 4 – Programlar (`feature/phase-4-frontend-programs`)
- **Kullanılan prompt:** Faz 4 Program Yönetimi (Frontend) görev promptu (`/programs`, `/programs/new`, `/programs/:id/edit`, `GET/POST/PUT/DELETE /api/programs`, `ExerciseBrowser` yeniden kullanımı, `1–100` ad ve tekrarlı egzersiz doğrulaması, egzersiz sıralama, onaylı soft-delete arşivleme, `409` Takvim bağlantısı, `404` yönetimi ve `Vitest` testleri).
- **Sonuç:** `programsApi.ts`, `ConfirmDialog`, `ProgramsPage`, `ProgramFormPage` ve `/programs/:id/edit` rota eşleştirmesi oluşturuldu. İlk test koşusunda `Programs.test.tsx` içinde `getByRole('list', { name: '' })` sorgusunun sayfadaki navigasyon listeleriyle çakışması üzerine sıralı egzersiz listesine erişilebilir `aria-label` eklenip sorgu düzeltildi; ardından `lint` (`0` hata/`0` uyarı), `build` (`62` modül) ve `test:ci` (`5` dosya, `46/46` başarılı) doğrulandı.

### 7. Frontend Takvim Planlama ve Aktivite Kaydı Ekranları (`M05`, `M06`, `US-05`, `US-06`)
- **Tarih:** 2026-12-28
- **Geliştirici:** Ömer Berat Kaygısız (Kişi 1)
- **YZ aracı:** Antigravity
- **Faz:** 5 – Plan ve Kayıt (`feature/phase-5-frontend-calendar-activity`)
- **Kullanılan prompt:** Faz 5 Takvim ve Aktivite Kaydı (Frontend) görev promptu (`/calendar`, `/activities/new`, plan listeleme/oluşturma/iptal, `Planlı`/`Tamamlandı`/`İptal Edildi` ayrımı, planlı ve bağımsız aktivite kaydı, gelecek tarih ve set/tekrar doğrulaması, çift kayıt `409` ve `400`/`401`/`404` yönetimi, `Vitest` testleri).
- **Sonuç:** `origin/main` üzerindeki Kişi 3 `PlansController`, `ActivitiesController`, `PlanDtos`, `ActivityDtos`, `Activity` ve `ActivityItem` sözleşmeleri doğrulanarak `plansApi.ts`, `activitiesApi.ts`, `utils/date.ts`, `CreatePlanModal`, `CalendarPage` ve `ActivityLogPage` oluşturuldu; `lint` (`0` hata/`0` uyarı), `build` (`68` modül) ve `test:ci` (`6` dosya, `56/56` başarılı) ilk koşuda doğrulandı.

### 8. Modüller Arası API İncelemesi ve Program-Plan-Aktivite Entegrasyon Test Desteği (`US-04`, `T04`, `T08`, `T09`, `T11`)
- **Tarih:** 2026-12-28
- **Geliştirici:** Yusuf Arda Kaya (Kişi 2)
- **YZ aracı:** Antigravity
- **Faz:** 5 – Plan ve Kayıt (`feature/phase-5-api-review-tests`)
- **Kullanılan prompt:** *"Şimdi GitHub'dan son versiyonları al ve kaldığımız yerden devam edelim."*
- **Sonuç:** `origin/main` üzerindeki Kişi 1 ve Kişi 3 geliştirmeleri çekilip tüm API uç noktaları ve frontend DTO sözleşmeleri çapraz incelendi. İki gerçek uç durum düzeltildi: (1) tamamlanmış aktivite kaydından sonra arşivlenen bir programın bağlı aktivitesi silindiğinde planın arşivli program üzerinde tekrar `Planned` durumuna dönmesi engellenerek `Cancelled` durumuna geçirilmesi sağlandı; (2) `ActivityService` içinde `planId`, gelecek tarih, `title` ve `notes` doğrulamaları veritabanı egzersiz sorgusunun önüne alındı. `CrossModuleProgramPlanActivityReviewTests` ile toplam `84/84` `xUnit` testi doğrulandı.

### 9. Tüm Modüller Genelinde Yetkilendirme, IDOR Maskeleme ve Negatif Regresyon Paketi (`T07`, `T08`, `T12`, `BE-04`, `BE-05`)
- **Tarih:** 2026-12-28
- **Geliştirici:** Yusuf Arda Kaya (Kişi 2)
- **YZ aracı:** Antigravity
- **Faz:** 6 – Rapor ve Entegrasyon (`feature/phase-6-authz-negative-regression`)
- **Kullanılan prompt:** *"geçelim"* (Faz 5 dalını pushlayıp Faz 6 yetki ve negatif regresyon görevine geçiş onayı)
- **Sonuç:** `TokenValidationParameters.ValidAlgorithms` yalnızca `HS256` kabul edecek şekilde sertleştirildi, `ProblemDetailsSetup` içine `403` `forbidden` eşlemesi eklendi ve `AuthorizationAndNegativeRegressionTests` ile 19 korunan uç noktanın tamamında token'sız erişim (`401`), 9 farklı bozuk/algoritma-şaşırtmalı (`alg:none`, `HS384`, yanlış `iss`/`aud`/anahtar, geçersiz `sub`) JWT saldırı vektörü, tüm yazma uç noktalarında istemci `userId`/`ownerId` enjeksiyonunun yok sayılması, IDOR denemelerinde var olmayan kayıtla birebir aynı `404` `detail` yanıtının dönmesi ve sınır uzunluk/bozuk JSON negatif vakaları toplam `107/107` geçen `xUnit` testiyle doğrulandı.

### 10. Backend Güvenlik Sertleştirmesi, `RateLimiter` ve Backend CI Kalite Kapıları (`OPS-02`, `BE-01`, `BE-05`)
- **Tarih:** 2026-12-28
- **Geliştirici:** Yusuf Arda Kaya (Kişi 2)
- **YZ aracı:** Antigravity
- **Faz:** 7 – Kalite ve Canlı (`feature/phase-7-backend-security-ci`)
- **Kullanılan prompt:** *"devam et geri kalan fazları da tamamla"*
- **Sonuç:** Üçüncü parti paket eklemeden yerleşik `.NET 10` bileşenleriyle `ApiSecurityExtensions` ve `SecurityOptions` oluşturuldu; tüm API ve sağlık yanıtlarına güvenlik HTTP başlıkları ve `Cache-Control: no-store` eklendi; `AuthController` üzerinde sabit pencereli hız sınırlama (`429 Too Many Requests` `ProblemDetails` + `Retry-After`) devreye alındı; `Directory.Build.props` içinde `TreatWarningsAsErrors=true` ve `NuGetAudit=true` (`all`/`low`) ile `ci.yml` güvenlik denetimi etkinleştirildi ve `110/110` `xUnit` testi doğrulandı.

### 11. Teslim Öncesi Dokümantasyon Denetimi, `ADR-05` ve `SUBMISSION.json` Otomatik Sözleşme Testleri
- **Tarih:** 2026-12-28
- **Geliştirici:** Yusuf Arda Kaya (Kişi 2)
- **YZ aracı:** Antigravity
- **Faz:** 8 – Teslim (`feature/phase-8-docs-submission`)
- **Kullanılan prompt:** *"devam et geri kalan fazları da tamamla"*
- **Sonuç:** Ödev `.ipynb` kılavuzundaki zorunlu kök dosyalar, `docs/01–04` başlıkları, Mermaid diyagramları, `ADR-01`..`ADR-05` kararları ve `SUBMISSION.json` alanları denetlendi; eski Faz 0 taslak notları güncel gerçek durumla hizalandı; öğrenci numaraları ve henüz yayınlanmamış canlı/video bağlantıları uydurulmadan boş korundu ve `SubmissionAndDocsContractTests` ile otomatik değerlendirme hattı uyumluluğu CI güvencesine alındı (`113/113` başarılı).

### 12. Frontend Dashboard, Aktivite Geçmişi, İstatistikler ve Responsive Düzen (`M02`, `M06`, `M07`, `US-07`, `US-08`)
- **Tarih:** 2026-12-28
- **Geliştirici:** Ömer Berat Kaygısız (Kişi 1)
- **YZ aracı:** Antigravity
- **Faz:** 6 – Raporlama ve Entegrasyon (`feature/phase-6-frontend-dashboard-history-stats`)
- **Kullanılan prompt:** Faz 6 Dashboard, Geçmiş ve Responsive Tasarım görev promptu (`/` Dashboard, `/history` listeleme/filtreleme/detay/düzenleme/silme, `/activities/:id/edit`, `/stats` kategori dağılımı ve kayıt adetleri, `DateRangeFilter`, responsive kontrol ve `Vitest` testleri).
- **Sonuç:** `origin/main` üzerindeki `StatsController` / `StatsDtos` ve `ActivitiesController` sözleşmeleri doğrulanarak `DashboardPage`, `HistoryPage`, `StatsPage`, `DateRangeFilter`, `statsApi.ts` ve `ActivityLogPage` düzenleme modu oluşturuldu. İlk test koşusunda `AppShell.test.tsx` içinde `'Kayıtlı Programlar'` metninin hem özet kartında hem bölüm başlığında yer alması nedeniyle oluşan çoklu eşleşme ve `act(...)` uyarıları heading rolü sorgusu ve `findByRole` beklemesiyle giderildi; `lint` (`0` hata/`0` uyarı), `build` (`73` modül) ve `test:ci` (`7` dosya, `64/64` başarılı) doğrulandı.

### 13. Frontend Profil Ekranı (`GET/PATCH /api/me`) ve Test Paketi
- **Tarih:** 2026-12-29
- **Geliştirici:** Ömer Berat Kaygısız (Kişi 1)
- **YZ aracı:** Antigravity
- **Faz:** 7 – Kalite ve Canlı (`feature/phase-7-frontend-profile`, PR #24, commit `ea53d5c`)
- **Kullanılan prompt:** `"/profile ekranını tamamlayalım"`
- **Sonuç:** `ProfilePage` (`/profile`), `PATCH /api/me` görünen ad güncelleme akışı, salt okunur e-posta gösterimi, form doğrulama/hata/başarı durumları ve `Profile.test.tsx` eklendi; `lint` (`0` hata/`0` uyarı), `build` ve `test:ci` (`8` dosya, `71/71` başarılı) doğrulandı.

### 14. Aqua Pearl & Champagne Tasarım Sistemi ve Tüm MVP Ekranlarının Görsel Yenilemesi
- **Tarih:** 2026-12-29
- **Geliştirici:** Ömer Berat Kaygısız (Kişi 1)
- **YZ aracı:** Antigravity
- **Faz:** 7 – UI İyileştirme (`feature/aqua-pearl-ui-redesign`, PR #25, commit `a4030d1`)
- **Kullanılan prompt:** Mevcut React, TypeScript, Tailwind CSS ve Vite altyapısı ile API/kimlik/routing/iş mantığı korunarak tüm MVP ekranlarının ve ortak bileşenlerin merkezi renk tokenlarıyla **Aqua Pearl & Champagne** kimliğine (`#F4F8F8`, `#E7F2F8`, `#D5EFE7`, `#38C6BB`, `#159F9B`, `#116F70`, `#C7A66B`, `#30494C`) taşınması.
- **Sonuç:** Yeni bağımlılık eklemeden ve hiçbir iş kuralını değiştirmeden `38` frontend dosyasında ortak yüzey, buton, kart, navigasyon ve form tasarımı yenilendi; `lint` (`0` hata/`0` uyarı), `tsc -b && vite build` ve `test:ci` (`8` dosya, `71/71` başarılı) geçti ve canlı Render ortamında doğrulandı.

## YZ Hataları ve İnsan Müdahalesi

### 1. İlk frontend tasarım çıktısındaki belirsizlik ve belge dışı varsayımlar
- **Tarih / kişi / araç:** 2026-12-28 / Ömer Berat Kaygısız / Antigravity
- **İlgili Issue ve PR:** PR #2 (`feature/phase-0-ui-ux-log`)
- **Prompt ve YZ çıktısının özeti:** Frontend ekranları ve kullanıcı akışları için yukarıdaki prompt kullanıldı. İlk çıktı mobil navigasyonda tüm MVP ekranlarına erişimi kesinleştirmedi; program işlemlerinde "Sil / Arşivle" ifadelerini birlikte kullandı; belgelerde tanımlanmayan parola ve DTO ayrıntıları hakkında varsayımlar içerdi; kayıt sonrası token davranışı için kesinleşmemiş alternatifler sundu ve bazı ekran ayrıntılarını PRD kapsamının ötesinde genişletti.
- **Hatanın tespiti ve kanıtı:** İlk çıktı PRD ve mimari belgeleriyle karşılaştırılarak incelendi. Beş konu takip promptunda açıkça belirtilerek düzeltilmesi istendi. İlk çıktı ve düzeltilmiş çıktı bu çalışma kaydının dayanağıdır.
- **İnsan müdahalesi veya düzeltme:** İlk çıktıyı PRD ve mimari belgeleriyle karşılaştırdım. Mobil navigasyonda tüm MVP ekranlarına erişimin açıkça tanımlanmadığını, program işlemlerinde "Sil / Arşivle" ifadelerinin birlikte kullanıldığını ve belgelerde tanımlanmayan parola ve DTO kuralları hakkında varsayımlar yapıldığını gördüm. Ayrıca kayıt sonrası token davranışının backend ekibiyle netleştirilmesi gerektiğini ve bazı ekran ayrıntılarının MVP kapsamını genişletebileceğini belirledim. Bu beş konuyu takip promptuyla Antigravity'ye ilettim. Gelen düzeltilmiş çıktıda mobil navigasyon ve arşivleme adlandırması netleştirildi; belgelerde tanımlanmayan kuralların backend ekibine bırakılması ve PRD kapsamına bağlı kalınması sağlandı.
- **Tekrar testi ve gerçek sonuç:** Düzeltilmiş çıktı beş maddeye göre yeniden incelendi ve istenen netleştirmeleri içerdiği görüldü. Kod yazılmadığı için otomatik test çalıştırılmadı.

### 2. ASP.NET Core `ApiBehaviorOptions` Kayıt Sırası Nedeniyle Özel `ProblemDetails` Fabrikasının Ezilmesi
- **Tarih / kişi / araç:** 2026-12-28 / Yusuf Arda Kaya (Kişi 2) / Antigravity
- **İlgili Faz ve PR:** Faz 1 – Backend İskeleti (`BE-01`), PR #3 (`feature/phase-1-backend-skeleton`)
- **Prompt ve YZ çıktısının özeti:** Faz 1 merkezi hata yapısı kurulurken `[ApiController]` otomatik model doğrulama hatalarının `errorCode = "validation_error"` ve `traceId` alanlarıyla dönmesi için `ProblemDetailsSetup.AddApiErrorHandling()` içinde `services.Configure<ApiBehaviorOptions>(...)` tanımlandı ve `Program.cs` içinde `builder.Services.AddControllers()` çağrısından önce kaydedildi.
- **Hatanın tespiti ve kanıtı:** `dotnet test tests/backend/FitTrack.Tests.csproj` çalıştırıldığında `ApiSkeletonIntegrationTests.ModelStateValidationFailure_Returns400ValidationProblemDetails` testi `KeyNotFoundException` (`GetProperty("errorCode")`, `16/17` başarılı, `1` başarısız) ile hata verdi. `AddControllers()` çağrısının MVC'nin varsayılan `ApiBehaviorOptionsSetup` yapılandırmasını daha sonra devreye sokarak özel `InvalidModelStateResponseFactory` tanımını ezdiği belirlendi.
- **İnsan müdahalesi veya düzeltme:** `ProblemDetailsSetup.cs` içinde `Configure<ApiBehaviorOptions>` yerine kayıt sırasından bağımsız çalışan `PostConfigure<ApiBehaviorOptions>` kullanıldı ve `Program.cs` içinde `AddControllers()` çağrısı `AddApiErrorHandling()` öncesine alındı.
- **Tekrar testi ve gerçek sonuç:** `dotnet format src/backend/FitTrack.sln --verify-no-changes --no-restore`, `dotnet build src/backend/FitTrack.sln --no-restore` (`0 Uyarı, 0 Hata`) ve `dotnet test tests/backend/FitTrack.Tests.csproj` çalıştırıldı; `17/17` testin tamamı geçti.

### 3. İlk Paket Sabitlemesinde Geçişli `NU1903` Güvenlik Açığı Uyarısı
- **Tarih / kişi / araç:** 2026-12-28 / Yusuf Arda Kaya (Kişi 2) / Antigravity
- **İlgili Faz ve PR:** Faz 1 – Backend İskeleti (`BE-01`), PR #3 (`feature/phase-1-backend-skeleton`)
- **Prompt ve YZ çıktısının özeti:** `.NET 10` hedefiyle oluşturulan `FitTrack.Api.csproj` ve `FitTrack.Tests.csproj` dosyalarında paket sürümleri başlangıçta `10.0.0` olarak sabitlendi.
- **Hatanın tespiti ve kanıtı:** `dotnet restore src/backend/FitTrack.sln` çıktısında geçişli `Microsoft.OpenApi 2.0.0` paketi için yüksek önem dereceli `NU1903` (`GHSA-v5pm-xwqc-g5wc`) uyarısı görüldü ve `dotnet list src/backend/FitTrack.sln package --vulnerable --include-transitive` ile teyit edildi.
- **İnsan müdahalesi veya düzeltme:** Paket sürümleri güncel güvenlik yamalı `10.0.16` sürümüne yükseltildi.
- **Tekrar testi ve gerçek sonuç:** Yeniden çalıştırılan `dotnet restore` ve `--vulnerable --include-transitive` taramasında 5 projenin tamamında `0` güvenlik açığı ve `0` uyarı doğrulandı.

### 4. Faz 2 `Npgsql` Geçişli `Microsoft.Bcl.Cryptography` Güvenlik Uyarısı ve Nullable DTO Akışı
- **Tarih / kişi / araç:** 2026-12-28 / Yusuf Arda Kaya (Kişi 2) / Antigravity
- **İlgili Faz ve PR:** Faz 2 – Kimlik (`BE-02`), PR #4 (`feature/phase-2-auth-identity`)
- **Prompt ve YZ çıktısının özeti:** Faz 2'de `Npgsql.EntityFrameworkCore.PostgreSQL 10.0.4` eklendi ve tutarlı Türkçe doğrulama mesajları için istek DTO alanları nullable (`string?`) yapıldı.
- **Hatanın tespiti ve kanıtı:** Doğrulama koşusunda `36/36` test geçmesine rağmen `dotnet list package --vulnerable --include-transitive` çıktısında geçişli `Microsoft.Bcl.Cryptography 10.0.2` için `NU1903` (`GHSA-jhxf-6qff-p2jg`) ve `AuthService.cs` içinde iki adet `CS8604` derleyici uyarısı tespit edildi.
- **İnsan müdahalesi veya düzeltme:** `FitTrack.Infrastructure.csproj` içine güvenlik yamalı `Microsoft.Bcl.Cryptography 10.0.16` doğrudan referans eklendi; `AuthInputValidator` metotlarının doğrulanmış `Password` değerini tuple içinde döndürmesi sağlanarak `CS8604` uyarıları giderildi.
- **Tekrar testi ve gerçek sonuç:** `dotnet restore`, `--vulnerable --include-transitive`, `dotnet format --verify-no-changes`, `dotnet build` (`0 Uyarı, 0 Hata`) ve `dotnet test` (`36/36` başarılı) doğrulandı.

### 5. Gerçek `DatabaseHealthCheck` Eklenince Entegrasyon Testinde Çift `"database"` Sağlık Kontrolü Çakışması
- **Tarih / kişi / araç:** 2026-12-28 / Arda Keşkekoğlu (Kişi 3) / Antigravity
- **İlgili Faz ve Dal:** Faz 1 – Veritabanı, Migration ve `/health` (`DB-01`, `OPS-01`), `feature/phase-1-db-health-docker`
- **Prompt ve YZ çıktısının özeti:** Gerçek veritabanı bağlantısını sınayan `DatabaseHealthCheck` (`CanConnectAsync`) `DependencyInjection.cs` içine `"database"` adıyla kaydedildi ve `ApiSkeletonIntegrationTests` içine erişilemeyen PostgreSQL için `T13` testi eklendi.
- **Hatanın tespiti ve kanıtı:** `dotnet test tests/backend/FitTrack.Tests.csproj --no-build` çalıştırıldığında `ApiSkeletonIntegrationTests.GetHealth_WhenCheckIsUnhealthy_Returns503ServiceUnavailable` testi `System.ArgumentException: Duplicate health checks were registered with the name(s): database` hatasıyla kaldı (`56/57` başarılı, `1` başarısız). Mevcut iskelet testinin sentetik sağlık kontrolünü aynı `"database"` adıyla kaydettiği görüldü.
- **İnsan müdahalesi veya düzeltme:** Sentetik sağlık kontrolü testindeki kayıt adı `"custom-dependency"` olarak ayrıldı; gerçek `"database"` sağlık kontrolü ise `GetHealth_WhenDatabaseIsUnreachable_Returns503ServiceUnavailableWithoutLeakingSecrets` (`T13`) testiyle doğrulandı.
- **Tekrar testi ve gerçek sonuç:** `dotnet build` (`0 Uyarı, 0 Hata`), `dotnet format --verify-no-changes --no-restore` ve `dotnet test` (`57/57` başarılı) doğrulandı.

### 6. GitHub Actions PostgreSQL 17 Entegrasyon Testlerinde Paralel Paylaşılan Veritabanı Çakışması
- **Tarih / kişi / araç:** 2026-12-28 / Arda Keşkekoğlu (Kişi 3) / Antigravity
- **İlgili Faz ve Dal:** Faz 1 – Veritabanı, Migration ve `/health` (`DB-01`), `feature/phase-1-db-health-docker`
- **Prompt ve YZ çıktısının özeti:** `TestDatabaseWebApplicationFactory` yerelde her test örneği için ayrı bellek içi SQLite açarken, `ConnectionStrings__Test` tanımlı olan GitHub Actions PostgreSQL 17 servisinde tüm paralel entegrasyon testlerini doğrudan aynı `fittrack_test` veritabanına yönlendiriyordu.
- **Hatanın tespiti ve kanıtı:** `feature/phase-1-db-health-docker` push edildiğinde GitHub Actions koşusu (`run 52320469435`) `restore`, `format` ve `build` adımlarını geçip `dotnet test tests/backend/FitTrack.Tests.csproj` adımında başarısız oldu; paralel çalışan entegrasyon testleri aynı PostgreSQL veritabanında `MigrateAsync()` ve tekil kayıt (`NormalizedEmail`, `Category.Name`) çakışmasına girdi.
- **İnsan müdahalesi veya düzeltme:** `TestDatabaseWebApplicationFactory` içinde `ConnectionStrings__Test` tanımlı olduğunda `NpgsqlConnectionStringBuilder` ile her factory örneği için izole geçici PostgreSQL veritabanı (`fittrack_test_<guid>`) oluşturulup `MigrateAsync()` ile test edilmesi ve `DisposeAsync()` sırasında `NpgsqlConnection.ClearPool` + `EnsureDeletedAsync()` ile temizlenmesi sağlandı.
- **Tekrar testi ve gerçek sonuç:** Yerelde `dotnet format --verify-no-changes --no-restore`, `dotnet build` (`0 Uyarı, 0 Hata`) ve `dotnet test` (`57/57` başarılı) doğrulandı; ardından dal güncellenerek GitHub Actions PostgreSQL 17 koşusu yeniden tetiklendi.

### 7. `PUT /api/activities/{id}` Sırasında İstemci Üretimli `Guid` Anahtarlı `ActivityItem` Satırlarında EF Core `Modified` Durumu Hatası
- **Tarih / kişi / araç:** 2026-12-28 / Arda Keşkekoğlu (Kişi 3) / Antigravity
- **İlgili Faz ve Dal:** Faz 5 – Plan ve Aktivite Kaydı (`BE-08`), `feature/phase-5-plans-activities`
- **Prompt ve YZ çıktısının özeti:** `ActivityService.UpdateActivityAsync` içinde önceki `ActivityItem` kayıtları `RemoveRange` ile silinip `activity.Update(...)` ile yeni `Guid.NewGuid()` kimlikli öğeler koleksiyona eklendi.
- **Hatanın tespiti ve kanıtı:** `dotnet test` çalıştırıldığında `Activities_ValidateFutureDate_SupportDateRangeHistory_AndIsolateOwnership_T03_T12` testi `PUT /api/activities/{id}` çağrısında `500 InternalServerError` döndürdü (`69/70` başarılı, `1` başarısız). İstemci tarafından atanmış boş olmayan `Guid` birincil anahtara sahip yeni çocuk varlıkları EF Core'un `Added` yerine `Modified` olarak işaretlemesi nedeniyle `UPDATE` satır sayısı `0` dönüp eşzamanlılık istisnası üretti.
- **İnsan müdahalesi veya düzeltme:** `activity.Update(...)` sonrasında `_dbContext.ActivityItems.AddRange(activity.Items)` açıkça çağrılarak yeni alt öğelerin `Added` durumunda izlenmesi sağlandı.
- **Tekrar testi ve gerçek sonuç:** `dotnet build` (`0 Uyarı, 0 Hata`), `dotnet format --verify-no-changes --no-restore` ve `dotnet test` (`70/70` başarılı) doğrulandı.

### 8. Faz 7 Güvenlik Sızıntı Testinde `TestErrorsController` Rota ve `ApplicationPart` Kaydı Eksikliği
- **Tarih / kişi / araç:** 2026-12-28 / Yusuf Arda Kaya (Kişi 2) / Antigravity
- **İlgili Faz ve Dal:** Faz 7 – Backend CI ve Güvenlik (`BE-05`), `feature/phase-7-backend-security-ci`
- **Prompt ve YZ çıktısının özeti:** `SecurityHardeningIntegrationTests.ErrorResponses_NeverExposeConfiguredJwtSecretOrPasswords` testi yazılırken `500` beklenmeyen hata yanıtında `Jwt:Secret` sızmadığını doğrulamak için `/api/test-errors/unhandled` rotasına istek gönderildi ve test derlemesinin MVC `ApplicationPart` kaydı eklenmedi.
- **Hatanın tespiti ve kanıtı:** `dotnet test tests/backend/FitTrack.Tests.csproj --no-build` çalıştırıldığında `109/110` test geçti, ancak `ErrorResponses_NeverExposeConfiguredJwtSecretOrPasswords` testi `Expected: InternalServerError, Actual: NotFound` ile başarısız oldu (`TestErrorsController` rotasındaki alt çizgili `api/_test-errors` öneki ve test derlemesi `AddApplicationPart` kaydının eksik olduğu tespit edildi).
- **İnsan müdahalesi veya düzeltme:** `TestErrorsController.cs` incelenerek özel test fabrikasına `services.AddControllers().AddApplicationPart(typeof(TestErrorsController).Assembly)` eklendi ve istek yolu gerçek `/api/_test-errors/unhandled` rotasına düzeltildi.
- **Tekrar testi ve gerçek sonuç:** `dotnet format src/backend/FitTrack.sln --verify-no-changes --no-restore`, `dotnet build src/backend/FitTrack.sln --no-restore` (`0 Uyarı, 0 Hata`) ve `dotnet test tests/backend/FitTrack.Tests.csproj --no-build` çalıştırıldı; `110/110` testin tamamı geçti.

### 9. İlk UI Yenileme İterasyonlarında Sidebar Kontrastı ve Renk Uyumu Sorunu
- **Tarih / kişi / araç:** 2026-12-29 / Ömer Berat Kaygısız (Kişi 1) / Antigravity
- **İlgili Faz ve PR:** Tasarım Yenileme, PR #25 (`feature/aqua-pearl-ui-redesign`, commit `a4030d1`)
- **Prompt ve YZ çıktısının özeti:** İlk görsel yenileme denemelerinde (*Botanical Luxury* ve *Luminous Emerald*) koyu zümrüt sidebar ile açık fildişi içerik alanı birlikte uygulandı; ancak üretilen CSS sınıflarında sidebar menü yazıları ve ikonları düşük kontrastlı kaldı ve iki yüzey arasında sert bir renk geçişi oluştu.
- **Hatanın tespiti ve kanıtı:** Uygulama tarayıcıda gerçek ekran üzerinden incelendiğinde sidebar metin ve ikonlarının zor okunduğu, ayrıca eski tema renklerinin bazı bileşenlerde kalmaya devam ettiği tespit edildi.
- **İnsan müdahalesi veya düzeltme:** Gerçek ekran değerlendirmesi sonrası takip promptlarıyla önce kontrast düzeltildi, ardından koyu sidebar yaklaşımından vazgeçilerek tüm tasarım tokenları aydınlık ve yüksek kontrastlı **Aqua Pearl & Champagne** paletine taşındı; eski yeşil aksiyon renkleri temizlendi ve kart/sidebar hiyerarşisi sadeleştirildi.
- **Tekrar testi ve gerçek sonuç:** `npm --prefix src/frontend run lint` (`0` hata/`0` uyarı), `npm --prefix src/frontend run build` ve `npm --prefix src/frontend run test:ci` (`8` dosya, `71/71` başarılı) doğrulandı; canlı Render dağıtımı üzerinde tüm ekranların okunabilirliği teyit edildi.
