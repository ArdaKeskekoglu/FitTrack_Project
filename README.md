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
Faz 1 ve Faz 2 kapsamında katmanlı backend çözümü (`src/backend/FitTrack.sln`), merkezi `ProblemDetails` hata yönetimi, `/health` uç noktası, `ASP.NET Core Identity` + `JWT` kimlik/profil API'leri (`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/me`, `PATCH /api/me`), `FitTrackDbContext` kimlik veri modeli ve `xUnit` test projesi (`tests/backend/FitTrack.Tests.csproj`) oluşturulmuştur. Migration koordinasyonu görev paylaşımı gereği Kişi 3'te olduğundan bağımsız migration dosyası üretilmemiştir; tam `docker compose up --build` ve tam CI hattının yeşil çalışması için Kişi 1 (React frontend) ve Kişi 3 (PostgreSQL migration/diğer modüller) çıktılarının birleştirilmesi gerekmektedir.

Yerelde backend doğrulaması için:
```bash
dotnet restore src/backend/FitTrack.sln
dotnet format src/backend/FitTrack.sln --verify-no-changes --no-restore
dotnet build src/backend/FitTrack.sln --no-restore
dotnet test tests/backend/FitTrack.Tests.csproj
```

- [Gereksinimler](docs/01_PRD.md)
- [Mimari / ERD / API / ADR](docs/02_ARCHITECTURE.md)
- [YZ kullanım günlüğü](docs/03_AI_WORKFLOW.md)
- [Test raporu](docs/04_TEST_REPORT.md)
- [Görev dağılımı](docs/05_GOREV_DAGILIMI.md)
- [Faz ve teslim planı](docs/06_FAZ_PLANI.md)
- [Teslim kontrol listesi](docs/07_TESLIM_KONTROL.md)

## Canlı Erişim
- Canlı uygulama: henüz belirlenmedi.
- Health Check: canlı adres + /health (henüz çalışmıyor).

## Kurulum ve Çalıştırma
Kaynak kod ve bağımlılık kilit dosyaları hazırlandıktan sonra:
1. .env.example dosyasını .env olarak kopyalayın; sadece yerel geliştirme için rastgele güçlü değerler girin.
2. Docker Desktop çalışırken proje kökünde `docker compose up --build` çalıştırın.
3. http://localhost:8080 adresini açın; /health kontrolü yapın.
4. Kapatmak için `docker compose down` kullanın.
Veritabanı migration stratejisi ve örnek veri yükleme komutları uygulama aşamasında doğrulanıp buraya yazılmalıdır.
Üretimde HTTPS ve kalıcı PostgreSQL bağlantısı gerekir; canlı platform ve ücretsiz kaynak limitleri erken doğrulanacaktır.
