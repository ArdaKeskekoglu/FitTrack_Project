# FitTrack – Spor ve Antrenman Takip Sistemi

## Proje Özeti
FitTrack, spor aktivitelerini ve kişisel antrenman programlarını düzenlemek, gerçekleşen aktiviteleri kaydetmek ve geçmişi takvim üzerinden incelemek için mobil uyumlu bir full stack web uygulamasıdır. Kullanıcıya otomatik antrenman reçetesi, vücut ölçüsü hedefi veya sağlık tavsiyesi sunmaz.

## Ekip
- **Ömer Berat Kaygısız** – Kişi 1: Frontend, kullanıcı deneyimi ve entegrasyon
- **Yusuf Arda Kaya** – Kişi 2: Backend çekirdeği, kimlik ve program yönetimi
- **Arda Keşkekoğlu** – Kişi 3: Veritabanı, aktivite/takvim, raporlama ve DevOps

Detaylı sorumluluklar için [üç ana görev](docs/05_GOREV_DAGILIMI.md) belgesine bakınız.

## Teknoloji
React + TypeScript + Tailwind CSS; ASP.NET Core Web API (.NET 10 hedefi); EF Core + PostgreSQL; ASP.NET Core Identity + JWT; xUnit, Vitest, ESLint ve .NET analizörleri; Docker Compose; GitHub Actions. YZ destekli geliştirme için Antigravity veya ekibin gerçekten kullandığı uygun araç.

## Başlangıç
Backend tarafında (Kişi 2 ve Kişi 3 kapsamı) katmanlı `.NET 10` çözümü (`src/backend/FitTrack.sln`), merkezi RFC 9110 `ProblemDetails` hata yönetimi, gerçek PostgreSQL sağlık kontrolü (`/health` – `200`/`503`), `ASP.NET Core Identity` + `HS256` sabitli kısa ömürlü `JWT` kimlik/profil API'leri (`POST /api/auth/register`, `POST /api/auth/login`, `GET/PATCH /api/me`), kimlik doğrulama hız sınırlaması (`RateLimiter` – `429`), HTTP güvenlik başlıkları, PostgreSQL EF Core migration'ları (`InitialSchema`, `AddActivities`) ve idempotent başlangıç egzersiz seed'i, kategori/egzersiz kütüphanesi (`GET /api/categories`, `GET/POST /api/exercises`), kişisel antrenman programı CRUD/arşivleme (`GET/POST /api/programs`, `GET/PUT/DELETE /api/programs/{id}`), takvim planlama (`GET/POST /api/plans`, `POST /api/plans/{id}/cancel`), atomik transaction + snapshot tabanlı aktivite kaydı (`GET/POST /api/activities`, `GET/PUT/DELETE /api/activities/{id}`), tarih aralığı istatistikleri (`GET /api/stats`) ve `113` otomatik `xUnit` birim/entegrasyon testi (`tests/backend/FitTrack.Tests.csproj`) tamamlanmıştır.

Yerelde backend doğrulaması için:
```bash
dotnet restore src/backend/FitTrack.sln
dotnet list src/backend/FitTrack.sln package --vulnerable --include-transitive
dotnet format src/backend/FitTrack.sln --verify-no-changes --no-restore
dotnet build src/backend/FitTrack.sln --no-restore
dotnet test tests/backend/FitTrack.Tests.csproj --no-build
```

Faz 1–5 (Kişi 1 kapsamı) doğrultusunda `React + TypeScript + Tailwind CSS + Vite` frontend uygulama iskeleti (`src/frontend/`), masaüstü ve mobil responsive `AppShell` navigasyonu, ortak UI ve temel form doğrulama bileşenleri (`Button`, `FormField`, `StatusBadge`, `LoadingState`, `EmptyState`, `ErrorBanner`, `SuccessBanner`, `Modal`, `ConfirmDialog`), kimlik doğrulama ekranları (`/login`, `/register`, bellek içi JWT `AuthContext`, korumalı rotalar, çıkış, `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/me`), Egzersiz Kütüphanesi ekranı (`/exercises`, yeniden kullanılabilir `ExerciseBrowser`, arama, kategori filtresi, genel/özel egzersiz ayrımı, özel egzersiz ekleme modalı, `GET /api/categories`, `GET/POST /api/exercises`), Program Yönetimi ekranları (`/programs`, `/programs/new`, `/programs/:id/edit`, egzersiz seçimi/sıralama, soft-delete arşivleme onayı, `409`/`404` yönetimi, `GET/POST /api/programs`, `GET/PUT/DELETE /api/programs/{id}`), Takvim (`/calendar`, tarih filtresi, plan oluşturma modalı, plan iptali, `Planlı`/`Tamamlandı`/`İptal Edildi` durum ayrımı, `GET/POST /api/plans`, `POST /api/plans/{id}/cancel`) ve Aktivite Kaydet (`/activities/new`, planlı ve bağımsız kayıt formu, gelecek tarih ve set/tekrar doğrulaması, çift kayıt `409` yönetimi, `POST /api/activities`), `ESLint` ve `Vitest + React Testing Library` test altyapısı (`tests/frontend/`) tamamlanmıştır. Dashboard, aktivite geçmişi (listeleme/düzenleme/silme) ve istatistik ekranları Faz 6'da geliştirilecektir.

Yerelde frontend geliştirme ve doğrulaması için:
```bash
npm --prefix src/frontend ci
npm --prefix src/frontend run dev
npm --prefix src/frontend run lint
npm --prefix src/frontend run build
npm --prefix src/frontend run test:ci
```

- [Gereksinimler](docs/01_PRD.md)
- [Mimari / ERD / API / ADR](docs/02_ARCHITECTURE.md)
- [YZ kullanım günlüğü](docs/03_AI_WORKFLOW.md)
- [Test raporu](docs/04_TEST_REPORT.md)
- [Görev dağılımı](docs/05_GOREV_DAGILIMI.md)
- [Faz ve teslim planı](docs/06_FAZ_PLANI.md)
- [Teslim kontrol listesi](docs/07_TESLIM_KONTROL.md)

## Canlı Erişim
- **Canlı Uygulama:** https://fittrack-project-2us0.onrender.com
- **Health Check:** https://fittrack-project-2us0.onrender.com/health (`200 OK` – `status: Healthy`, `database: Healthy`)

## Kurulum ve Çalıştırma
Docker Compose ile tek komutta çalıştırmak için:
1. `.env.example` dosyasını `.env` olarak kopyalayın; sadece yerel geliştirme için rastgele güçlü değerler girin.
2. Docker Desktop çalışırken proje kökünde `docker compose up --build` çalıştırın.
3. http://localhost:8080 adresini açın; `/health` kontrolü yapın (`200 OK` ve `database: Healthy`).
4. Kapatmak için `docker compose down` kullanın.

### Veritabanı Migration Stratejisi (EF Core + PostgreSQL)
- İlk şema migration'ı (`InitialSchema`) `src/backend/FitTrack.Infrastructure/Persistence/Migrations/` altında yer alır ve tüm migration'lar Kişi 3 koordinasyonunda üretilir.
- Uygulama PostgreSQL bağlantısıyla başladığında (`Database:AutoMigrate=true`, `Testing` dışı ortamlarda) bekleyen migration'ları otomatik uygular.
- Yeni migration eklemek veya elle uygulamak için:
```bash
dotnet tool restore
dotnet ef migrations add <MigrationAdi> --project src/backend/FitTrack.Infrastructure/FitTrack.Infrastructure.csproj --startup-project src/backend/FitTrack.Infrastructure/FitTrack.Infrastructure.csproj --output-dir Persistence/Migrations
dotnet ef database update --project src/backend/FitTrack.Infrastructure/FitTrack.Infrastructure.csproj --startup-project src/backend/FitTrack.Infrastructure/FitTrack.Infrastructure.csproj
```
- Entegrasyon testleri `ConnectionStrings__Test` tanımlıysa gerçek PostgreSQL veritabanına `MigrateAsync()` uygular; tanımlı değilse yerel hızlı doğrulama için bellek içi SQLite kullanır.

### Canlıya Alma (Render + Neon / PostgreSQL)
Uygulama tek `Dockerfile` ile hem React arayüzünü hem ASP.NET Core API'yi aynı HTTPS kök adresinden sunar:
1. Ücretsiz bir kalıcı PostgreSQL veritabanı oluşturun (ör. Neon veya Render PostgreSQL).
2. Render üzerinde `New Web Service` → `Docker` → `main` dalını bağlayın (`Free` plan).
3. Ortam değişkenlerini tanımlayın (`postgresql://...` URI biçimi doğrudan desteklenir):
   - `ASPNETCORE_HTTP_PORTS=8080`
   - `PORT=8080`
   - `ConnectionStrings__Default=<postgresql-baglanti-adresi>` *(veya `DATABASE_URL`)*
   - `Jwt__Secret=<en-az-32-bayt-rastgele-anahtar>`
4. Deploy tamamlandığında `/health` adresinin `200 OK` (`database: Healthy`) döndüğünü ve başlangıç egzersizlerinin (`Database:AutoSeed=true`) otomatik yüklendiğini doğrulayın.
