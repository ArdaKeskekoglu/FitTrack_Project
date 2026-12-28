# Sistem Mimarisi ve Tasarım

## Sistem Mimarisi
Tek ASP.NET Core Web API, modüler katmanlı monolit; React statik dosyaları üretimde aynı web servisinden sunulur. PostgreSQL ayrı kalıcı servis. Yerelde Docker Compose aracılığıyla web + db.

```mermaid
flowchart LR
  U[Kullanıcı tarayıcısı] --> UI[React TypeScript]
  UI --> API[ASP.NET Core Web API]
  API --> AUTH[Identity ve JWT]
  API --> S[Uygulama servisleri ve DTO]
  S --> D[Domain iş kuralları]
  S --> EF[Entity Framework Core]
  AUTH --> EF
  EF --> DB[(PostgreSQL)]
```

Katmanlar: API (controller, auth, DTO, hata yönetimi), Application (kullanım senaryoları), Domain (iş kuralları), Infrastructure (EF Core, migration, seed, loglama). Tek deploy birimi ve ortak API sözleşmesi; mikroservis yok.

Backend çözüm projeleri (`src/backend/FitTrack.sln`):
- `FitTrack.Domain`: Saf varlıklar (`Category`, `Exercise`, `TrainingProgram`, `ProgramExercise`, `Plan`, `Activity`, `ActivityItem`), iş kuralları ve alan istisnaları (`DomainValidationException`, `UnauthorizedDomainException`, `ResourceNotFoundException`, `ResourceConflictException`).
- `FitTrack.Application`: Kullanım senaryosu arayüzleri, DTO şemaları, `StatsCalculator`, girdi doğrulayıcılar ve token tabanlı sahiplik sözleşmesi (`ICurrentUser`).
- `FitTrack.Infrastructure`: `FitTrackDbContext` (`ASP.NET Core Identity` + EF Core PostgreSQL migration'ları), `ExerciseLibrarySeeder`, `JwtSigningKeyProvider`/`JwtTokenGenerator` (`HS256` sabitli), uygulama servisleri, `PostgreSqlConnectionStringNormalizer` ve `DatabaseHealthCheck`.
- `FitTrack.Api`: ASP.NET Core Web API controller'ları, `GlobalExceptionHandler` ile RFC 9110 `ProblemDetails` (`errorCode`, `traceId`) yanıt standardı, `ApiSecurityExtensions` (HTTP güvenlik başlıkları, `Cache-Control: no-store`, `/api/auth/*` hız sınırlama `429`), `/health` uç noktası ve `wwwroot` statik dosya sunumu.

## Veritabanı Şeması (ERD)
```mermaid
erDiagram
  USERS ||--o{ EXERCISES : owns_optional
  CATEGORIES ||--o{ EXERCISES : groups
  USERS ||--o{ PROGRAMS : owns
  PROGRAMS ||--|{ PROGRAM_EXERCISES : contains
  EXERCISES ||--o{ PROGRAM_EXERCISES : references
  USERS ||--o{ PLANS : schedules
  PROGRAMS ||--o{ PLANS : uses
  USERS ||--o{ ACTIVITIES : records
  PLANS o|--o| ACTIVITIES : optional_completion
  ACTIVITIES ||--|{ ACTIVITY_ITEMS : contains
  EXERCISES ||--o{ ACTIVITY_ITEMS : references
  USERS {
    uuid id PK
    string email UK
    string displayName
  }
  CATEGORIES {
    int id PK
    string name
  }
  EXERCISES {
    uuid id PK
    int categoryId FK
    uuid ownerId FK "nullable if shared"
    string name
    string description
  }
  PROGRAMS {
    uuid id PK
    uuid userId FK
    string name
    bool isArchived
  }
  PROGRAM_EXERCISES {
    uuid programId PK,FK
    uuid exerciseId PK,FK
    int sortOrder
  }
  PLANS {
    uuid id PK
    uuid userId FK
    uuid programId FK
    date plannedDate
    string status
  }
  ACTIVITIES {
    uuid id PK
    uuid userId FK
    uuid planId FK "nullable, unique when set"
    date activityDate
    string titleSnapshot
    string notes
  }
  ACTIVITY_ITEMS {
    uuid id PK
    uuid activityId FK
    uuid exerciseId FK
    string exerciseNameSnapshot
    string categorySnapshot
    int sets "nullable"
    int repetitions "nullable"
  }
```

Identity altyapısının ek tabloları şemada sadeleştirilmiştir. Kullanıcı özel egzersizlerinin fiziksel silinmesi MVP dışıdır; geçmiş referansları korunur. Plan-aktivite birebir ilişkisinde nullable unique index ve transaction kullanılacak. Tarih bazlı sorgular için (userId, activityDate) ve (userId, plannedDate) index önerilir. Tarihler ISO 8601 YYYY-MM-DD; kullanıcı yerel takvimine göre işlenir, sunucu saat sınırı kararlaştırılır ve test edilir.

## API Özeti
JSON API; korunan uç noktalarda Authorization: Bearer token. Ana hata formatı ProblemDetails. Liste sorguları tarih/kategori filtreleri alabilir.
| Metot | Yol | İşlev |
|---|---|---|
| GET | /health | Sistem sağlık kontrolü; 200 veya 503 |
| POST | /api/auth/register | Kayıt |
| POST | /api/auth/login | Token edinme |
| GET / PATCH | /api/me | Profil okuma/düzenleme |
| GET | /api/categories | Egzersiz kategorileri |
| GET / POST | /api/exercises | Arama/liste ve özel egzersiz ekleme |
| GET / POST | /api/programs | Program liste/oluşturma |
| GET / PUT / DELETE | /api/programs/{id} | Program detay/düzenle/arşivle |
| GET / POST | /api/plans | Takvim planlarını listele/oluştur |
| POST | /api/plans/{id}/cancel | Plan iptali |
| GET / POST | /api/activities | Geçmiş liste/aktivite oluştur |
| GET / PUT / DELETE | /api/activities/{id} | Geçmiş detay/düzenleme/silme |
| GET | /api/stats?from=&to= | Aktivite adedi ve kategori dağılımı |

Oluşturma örnekleri: POST /api/programs {name, exerciseIds}; POST /api/plans {programId, plannedDate}; POST /api/activities {planId?, activityDate, title, notes?, items:[{exerciseId, sets?, repetitions?}]}. Planlı kayıt oluşturulunca plan tamamlanır; bağlı kayıt silinince plan tekrar planlı duruma geçer. İptal edilmiş plan tamamlanamaz; tamamlanmış plan iptal edilemez. Bu geçişler transaction ile atomik uygulanır. Tarih filtresi iki uç dahil. Çıkışta token istemci belleğinden silinir, süresi kısa tutulur; gerçek üretim tehdidi ve token yenileme ihtiyacı belgelenir. Token localStorage'a yazılmamalı. Swagger/OpenAPI geliştirme aşamasında güncel tutulur.

Kimlik ve profil DTO sözleşmesi (Faz 2'de kesinleştirildi):
- `POST /api/auth/register`: İstek `{ email, password, displayName }`. Kurallar: `email` geçerli biçimde en fazla 256 karakter (küçük harfe normalize edilir, yinelenen kayıt `409 Conflict`), `displayName` kırpılmış `1–100` karakter, `password` `8–128` karakter ve en az 1 harf + 1 rakam (`ASP.NET Core Identity` PBKDF2 ile hashlenir). Başarılı kayıt `201 Created` ile doğrudan `{ accessToken, expiresAtUtc, user: { id, email, displayName } }` döndürür (kayıt sonrası ek giriş isteği gerekmez).
- `POST /api/auth/login`: İstek `{ email, password }`; `200 OK` ile aynı `AuthResponse` gövdesini döndürür. Yanlış parola veya bulunmayan e-posta aynı `401 Unauthorized` `ProblemDetails` mesajıyla reddedilir.
- `GET /api/me` ve `PATCH /api/me`: `Authorization: Bearer <token>` zorunludur (`varsayılan süre: 30 dk`). `PATCH /api/me` yalnızca `{ displayName }` (`1–100` karakter) kabul eder; kullanıcı kimliği yalnızca doğrulanmış JWT `sub`/`NameIdentifier` claim'inden okunur.

Egzersiz kütüphanesi ortak veri ve erişim sözleşmesi (Faz 3'te kesinleştirildi):
- Ortak domain/EF modeli: `Category` (`int Id`, `string Name` `1–100`, tekil) ve `Exercise` (`Guid Id`, `int CategoryId`, `Guid? OwnerId`, `string Name` `1–100`, `string Description` `0–500`). `OwnerId == null` genel kütüphane egzersizidir; `OwnerId != null` yalnızca ilgili kullanıcıya özeldir (`IsCustom = true`).
- Ortak DTO şemaları (`FitTrack.Application.Exercises.Models`): `CategoryDto { id, name }`, `ExerciseDto { id, categoryId, categoryName, name, description, isCustom }` (kullanıcı GUID'leri dışarı sızdırılmaz), `ExerciseFilterQuery { search?, categoryId? }`, `CreateCustomExerciseRequest { categoryId, name, description? }`.
- Ortak sahiplik politikası (`IExerciseAccessPolicy` ve `WhereAccessibleTo(userId)`): Hem egzersiz listeleme (`GET /api/exercises` – Kişi 3) hem de program/aktivite doğrulaması (Faz 4/5) aynı filtreyi kullanır; var olmayan veya başka kullanıcıya ait özel egzersiz ID'si istendiğinde varlık sızdırmamak için aynı `404 Not Found` (`ProblemDetails`) döndürülür.
- Egzersiz kütüphanesi uç noktaları ve başlangıç verileri (Kişi 3 – Faz 3): `GET /api/categories` düz `CategoryDto[]` dizisi, `GET /api/exercises?search=&categoryId=` düz `ExerciseDto[]` dizisi (büyük/küçük harf duyarsız arama + kategori filtresi + sahiplik filtresi; `categoryId <= 0` için `400`), `POST /api/exercises` ise oturum sahibi adına özel egzersiz oluşturup `201 Created` ile `ExerciseDto` döndürür (`400` doğrulama, `404` bulunmayan kategori). `ExerciseLibrarySeeder` başlangıçta 5 kategori ve 16 ortak egzersizi idempotent olarak yükler (`Database:AutoSeed=true`).

Program yönetimi DTO ve iş kuralları sözleşmesi (Faz 4'te kesinleştirildi):
- `GET /api/programs`: Oturum sahibinin aktif (`!IsArchived`) programlarını `ProgramDetailDto[]` (`{ id, name, exercises: [{ exerciseId, categoryId, categoryName, name, isCustom, sortOrder }] }`) biçiminde `sortOrder` (`1..N`) sırasıyla döndürür.
- `POST /api/programs` (`201 Created`) ve `PUT /api/programs/{id}` (`200 OK`): İstek `{ name, exerciseIds }`. `name` kırpılmış `1–100` karakter olmalı; `exerciseIds` boş olamaz ve aynı egzersiz tekrarlanamaz (`400 Bad Request`). Bilinmeyen veya başkasına ait özel egzersiz `404 Not Found` ile reddedilir.
- `GET / PUT / DELETE /api/programs/{id}`: Yalnızca program sahibi erişebilir; bulunmayan, arşivlenmiş veya başka kullanıcıya ait programlar `404 Not Found` döndürür. `DELETE /api/programs/{id}` (`204 No Content`) soft-delete (`IsArchived = true`) uygular; programa bağlı bugünkü veya gelecekteki `Planned` durumunda takvim planı varsa `409 Conflict` ile engellenir ve geçmiş plan kayıtları korunur.

Plan ve aktivite kaydı DTO ve iş kuralları sözleşmesi (Kişi 3 – Faz 5'te kesinleştirildi):
- `GET /api/plans?from=&to=`: Düz `PlanDto[]` (`{ id, programId, programName, plannedDate, status }`) dizisi döndürür; `from` ve `to` iki uç dahildir (`from > to` için `400`).
- `POST /api/plans` (`201 Created`): İstek `{ programId, plannedDate }`. Arşivlenmemiş ve oturum sahibine ait program için `Planned` durumunda plan oluşturur (`404` bulunmayan/arşivlenmiş/başkasına ait program). Plan tarihi geçmiş, bugün veya gelecek olabilir.
- `POST /api/plans/{id}/cancel` (`200 OK`): Yalnızca `Planned` durumundaki planı `Cancelled` yapar (`Completed` veya zaten `Cancelled` ise `409 Conflict`, başka kullanıcı/bulunmayan için `404`).
- `GET /api/activities?from=&to=`: Düz `ActivityDto[]` (`{ id, planId, activityDate, titleSnapshot, notes, items: [{ id, exerciseId, exerciseNameSnapshot, categorySnapshot, sets, repetitions, sortOrder }] }`) dizisi döndürür; iki uç dahil tarih filtresi (`from > to` için `400`).
- `POST /api/activities` (`201 Created`) ve `PUT /api/activities/{id}` (`200 OK`): `title` kırpılmış `1–120` karakter, `notes` isteğe bağlı `0–1000` karakter, `activityDate` gelecekte olamaz (`400`), en az 1 geçerli erişilebilir egzersiz zorunludur, `sets` ve `repetitions` boş bırakılabilir veya pozitif tam sayıdır. Planlı aktivite oluşturulduğunda bağlı plan transaction içinde atomik olarak `Completed` olur; aynı plan için ikinci aktivite veya iptal edilmiş plan `409 Conflict` ile engellenir (nullable unique `PlanId` index + transaction).
- `DELETE /api/activities/{id}` (`204 No Content`): Aktiviteyi siler; bağlı `Completed` plan varsa ve ilgili program arşivlenmemişse transaction içinde tekrar `Planned` durumuna döndürür, program daha önce arşivlenmişse aktif plan canlandırmamak için `Cancelled` durumuna geçirir.

İstatistikler DTO sözleşmesi (Kişi 3 – Faz 6'da kesinleştirildi):
- `GET /api/stats?from=&to=` (`200 OK`, `[Authorize]`): Oturum sahibinin iki uç dahil `[from, to]` tarih aralığındaki kayıtlarından `{ from, to, totalActivities, totalExerciseItems, categoryDistribution: [{ categoryName, exerciseItemCount, activityCount }] }` özetini döndürür (`from > to` için `400`). Kategori dağılımı `ActivityItem.CategorySnapshot` alanından hesaplanır; kalori, kilo, hedef veya seri metriği içermez.

API güvenlik sertleştirmesi sözleşmesi (Kişi 2 – Faz 6/7'de kesinleştirildi):
- JWT doğrulaması yalnızca `HS256` (`ValidAlgorithms = [HmacSha256]`) algoritmasını, yapılandırılmış `Issuer`/`Audience` değerlerini ve geçerli GUID `sub` claim'ini kabul eder; istemci gövdesiyle gönderilen `userId`/`ownerId` alanları yok sayılır.
- `POST /api/auth/register` ve `POST /api/auth/login` uç noktalarında istemci IP'si başına yapılandırılabilir sabit pencereli hız sınırlama (`Security:AuthPermitLimit`, varsayılan `15 / 60 sn`) uygulanır; sınır aşıldığında `429 Too Many Requests` (`ProblemDetails`, `errorCode = "rate_limit_exceeded"`, `Retry-After`) döner.
- Tüm yanıtlara `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()` ve `/api/*` ile `/health` yollarında `Cache-Control: no-store` başlıkları eklenir; Kestrel `Server` başlığı gizlenir ve istek gövdesi boyutu `256 KB` ile sınırlandırılır.

## Mimari Kararlar (ADR)
### ADR-01: Katmanlı monolit
- Bağlam: 3 kişi ve 4–5 hafta; koordinasyon ve deployment basit kalmalı.
- Karar: Tek API, iç modüller ve katmanlar; mikroservis kullanılmaz.
- Gerekçe: Daha az operasyonel yük, tek auth ve kolay entegrasyon testi. Bağımsız ölçekleme bu MVP için gereksiz.
### ADR-02: PostgreSQL + EF Core
- Bağlam: Kullanıcı-program-aktivite ilişkileri ve işlem bütünlüğü.
- Karar: İlişkisel PostgreSQL; EF Core ve migration.
- Gerekçe: Foreign key, unique index ve transaction desteği; Docker ile yerel kurulum. SQLite daha basit olsa da gerçek ilişkisel entegrasyon geliştirme deneyimi tercih edildi. Ücretsiz canlı DB seçeneği doğrulanmalı.
### ADR-03: React ve aynı kök adres
- Bağlam: Mobil uyumlu arayüz, JSON API ve kolay canlı demo.
- Karar: React + TypeScript, production build ASP.NET Core wwwroot'a.
- Gerekçe: Ayrı geliştirme sorumluluğu, tek canlı URL, daha az CORS/deployment karmaşası. Geliştirmede Vite proxy kullanılabilir.
### ADR-04: Identity ve kısa ömürlü JWT
- Bağlam: Kişisel verilerin ayrılması ve parola güvenliği.
- Karar: Identity parola hash'i; kısa ömürlü JWT, sunucuda sahiplik filtresi.
- Gerekçe: Hazır kimlik altyapısı; yetki kontrolü her API işleminde uygulanabilir. Token'lar URL, log veya repo içinde saklanmaz.
### ADR-05: API güvenlik sertleştirmesi, IDOR varlık maskelemesi ve hız sınırlama
- Bağlam: Herkese açık bulut ortamında kimlik doğrulama uç noktalarının kaba kuvvet denemelerine ve çok kullanıcılı verinin IDOR taramalarına karşı korunması.
- Karar: Üçüncü parti kütüphane eklemeden yerleşik ASP.NET Core `RateLimiter` (`429 ProblemDetails`), `HS256` algoritma sabitlemesi, güvenlik HTTP başlıkları (`nosniff`, `DENY`, `no-store`) ve başka kullanıcıya ait kaynaklarda var olmayan GUID ile özdeş `404 ProblemDetails` maskelemesi uygulanır.
- Gerekçe: Ek bağımlılık riski oluşturmadan kimlik sızdırma, önbellek sızıntısı, clickjacking ve kayıt varlığı çıkarımı (enumeration) risklerini azaltır.

## Frontend UI/UX Tasarımı ve Kullanıcı Akışları (Faz 0–5)
> **Durum Notu:** Bu bölüm Faz 0'da onaylanan ve `src/frontend/` altında Faz 1–5 itibarıyla kodlanan ön yüz tasarımını belgeler. Tasarım yalnızca `docs/01_PRD.md` içindeki MVP modüllerini (`M01`–`M07`) ve kullanıcı hikâyelerini (`US-01`–`US-08`) kapsar; kapsam dışı özellik (kalori, kilo, vücut analizi, sağlık tavsiyesi, otomatik egzersiz önerisi, günlük hedef baskısı, seri/puan veya yönetici paneli) içermez.

### MVP Ekran Listesi ve Rotalar
Uygulama 2 genel (oturumsuz) ve 9 korumalı (oturum gerektiren) olmak üzere toplam 11 mantıksal ekrandan oluşur:

| # | Ekran | Rota | Modül / Hikâye | Amaç ve Temel İşlevler | İlgili API |
|---|---|---|---|---|---|
| 1 | Giriş | `/login` | M01, US-01 | E-posta ve parola ile oturum açma; kısa ömürlü JWT yalnızca istemci belleğinde tutulur (`localStorage` kullanılmaz). | `POST /api/auth/login` |
| 2 | Kayıt Ol | `/register` | M01, US-01 | Görünen ad (`displayName`), e-posta ve parola ile yeni kullanıcı hesabı oluşturma; yinelenen e-postada `409` uyarısı. | `POST /api/auth/register` |
| 3 | Ana Ekran (Dashboard) | `/` | M02, M07, US-08 | Haftalık takvim özeti, kayıtlı programlar, son aktiviteler, kayıt adedi ve kategori dağılımı özeti ile hızlı geçişler. | `GET /api/programs`, `GET /api/plans`, `GET /api/activities`, `GET /api/stats` |
| 4 | Egzersiz Kütüphanesi | `/exercises` | M03, US-02 | Ortak ve kişisel egzersizleri listeleme, isimle arama, kategori filtresi ve modal üzerinden özel egzersiz ekleme (özel egzersiz düzenleme/silme MVP dışıdır). | `GET /api/categories`, `GET /api/exercises`, `POST /api/exercises` |
| 5 | Programlarım | `/programs` | M04, US-03, US-04 | Kullanıcının aktif (arşivlenmemiş) programlarını listeleme; "Yeni Program", "Düzenle" ve onaylı **"Arşivle"** (soft-delete) işlemleri. | `GET /api/programs`, `DELETE /api/programs/{id}` |
| 6 | Program Oluştur / Düzenle | `/programs/new`, `/programs/:id/edit` | M04, US-03, US-04 | Program adı (1–100 karakter) girme, kütüphaneden egzersiz seçme (tekrarlı ekleme engelli) ve egzersiz sırasını (`sortOrder`) düzenleme. | `GET /api/exercises`, `POST /api/programs`, `GET / PUT /api/programs/{id}` |
| 7 | Takvim ve Planlar | `/calendar` | M06, US-05 | Planları takvim/liste görünümünde inceleme; modal ile yeni plan ekleme (`programId`, `plannedDate`), `Planlı` planı iptal etme ve `Planlı` kayıttan "Aktivite Kaydet" ekranına geçme. Durumlar (`Planlı`, `Tamamlandı`, `İptal Edildi`) açıkça ayrılır. | `GET /api/plans`, `POST /api/plans`, `POST /api/plans/{id}/cancel` |
| 8 | Aktivite Kaydet / Düzenle | `/activities/new`, `/activities/:id/edit` | M05, M06, US-06, US-07 | Planlı (`?planId=...`) veya bağımsız gerçekleşen aktivite kaydetme/düzenleme: tarih (`YYYY-MM-DD`, gelecek olamaz), başlık, tamamlanan egzersizler, isteğe bağlı pozitif tam sayı set/tekrar ve isteğe bağlı notlar. | `POST /api/activities`, `GET / PUT /api/activities/{id}`, `GET /api/exercises` |
| 9 | Aktivite Geçmişi | `/history` | M06, US-07 | Tarih aralığı filtresiyle (iki uç dahil) kişisel aktivite geçmişini görüntüleme (arşivlenmiş programlara ait olsa bile snapshot verileri korunur), düzenleme ve onaylı **Sil** işlemi. | `GET /api/activities`, `GET / DELETE /api/activities/{id}` |
| 10 | İstatistikler | `/stats` | M07, US-08 | Seçili tarih aralığına (`from`–`to`, iki uç dahil) göre toplam aktivite kayıt adedini ve aktivite kategorisi dağılımını sade görünümde listeleme. | `GET /api/stats?from=&to=` |
| 11 | Profil | `/profile` | M01 | Hesap e-postasını salt-okunur görüntüleme, görünen adı (`displayName`) güncelleme ve çıkış yapma (bellekteki token silinir). | `GET /api/me`, `PATCH /api/me` |

*(Not: "Özel Egzersiz Ekle" ve "Takvime Plan Ekle" formları ayrı rota yerine ilgili ekranlar içinde açılan modal olarak tasarlanmıştır. Kimlik modülünde parola sıfırlama, e-posta doğrulama veya "beni hatırla" bulunmaz.)*

### Navigasyon Yapısı (Masaüstü ve Mobil)
- **Oturum Koruması:** Oturumsuz kullanıcı korumalı bir rotaya giderse `/login` ekranına yönlendirilir; oturum açıkken `/login` veya `/register` açılırsa `/` (Ana Ekran) açılır. Herhangi bir API isteğinden `401` dönülürse bellekteki token temizlenir ve kullanıcı `/login` ekranına yönlendirilir.
- **Masaüstü (`>= 768px`):**
  - Solda sabit **Yan Menü (Sidebar)**: 6 ana bölüm (`Ana Ekran`, `Programlar`, `Egzersizler`, `Takvim`, `Geçmiş`, `İstatistikler`).
  - Üst çubukta kullanıcı görünen adı üzerinden `Profil` (`/profile`) bağlantısı ve `Çıkış Yap` düğmesi.
  - Çok sütunlu responsive ızgara düzeni: Dashboard'da haftalık takvim + özet kartlar yan yana; Program Formu'nda solda egzersiz arama/seçim, sağda seçili egzersiz sıralaması; Aktivite Formu'nda yatay satır düzeni.
- **Mobil (`< 768px` — Tüm MVP Ekranlarına Erişim):**
  - **Üst Çubuk:** Sayfa başlığı + `Profil` (`/profile`) bağlantısı + `Çıkış Yap` düğmesi + açılır menü (çekmece) düğmesi.
  - **Sabit Alt Navigasyon Çubuğu (5 öğe):** `Ana Ekran` (`/`), `Programlar` (`/programs`), `Takvim` (`/calendar`), `Geçmiş` (`/history`) ve `Menü` (çekmeceyi açar).
  - **Açılır Menü / Çekmece:** Alt çubukta doğrudan yer almayan ekranlar dahil tüm hedeflere erişim sağlar: `Egzersiz Kütüphanesi` (`/exercises`), `İstatistikler` (`/stats`), `Profil` (`/profile`), hızlı geçişler (`Program Oluştur` `/programs/new`, `Aktivite Kaydet` `/activities/new`) ve `Çıkış Yap`.
  - Tek sütunlu dikey düzen, dokunmatik kullanıma uygun buton boyutları (en az `44x44px`), yerel tarih seçici (`type="date"`), set/tekrar için sayısal klavye (`inputMode="numeric"`) ve erişilebilir hata bildirimleri (`role="alert"`).

```mermaid
flowchart LR
  LOGIN["Giriş (/login)"] <--> REG["Kayıt (/register)"]
  LOGIN -->|"Başarılı giriş"| DASH["Ana Ekran (/)"]

  subgraph SHELL["Korumalı Uygulama Kabuğu (Oturum Açık)"]
    DASH --> EX["Egzersiz Kütüphanesi (/exercises)"]
    DASH --> PROG["Programlarım (/programs)"]
    DASH --> CAL["Takvim ve Planlar (/calendar)"]
    DASH --> HIST["Aktivite Geçmişi (/history)"]
    DASH --> STATS["İstatistikler (/stats)"]
    DASH --> PROF["Profil (/profile)"]

    EX --> EX_MOD["Özel Egzersiz Modalı"]
    PROG --> PROG_FORM["Program Oluştur / Düzenle"]
    CAL --> CAL_MOD["Plan Ekle Modalı"]
    CAL -->|"Planlı Aktivite Kaydet"| ACT_FORM["Aktivite Kaydet / Düzenle"]
    DASH -->|"Bağımsız Aktivite"| ACT_FORM
    HIST -->|"Düzenle"| ACT_FORM
  end

  PROF -->|"Çıkış (Token Temizlenir)"| LOGIN
```

### Kullanıcı Akışları

#### Ana Kullanıcı Akışı (PRD Demo Senaryosu)
```mermaid
flowchart TD
  START(["Uygulamayı Aç"]) --> AUTH_CHK{"Bellekte Geçerli Token Var mı?"}
  AUTH_CHK -->|"Hayır"| LOGIN["Giriş Ekranı (/login)"]
  LOGIN -->|"Giriş Başarılı (200)"| DASH["Ana Ekran (/)"]
  AUTH_CHK -->|"Evet"| DASH

  DASH --> EX["Egzersiz Kütüphanesi (/exercises)"]
  EX -->|"Ara / Kategori Filtrele / Özel Ekle"| PROG_NEW["Program Oluştur (/programs/new)"]
  PROG_NEW -->|"Geçersiz Ad / Boş Liste (400)"| PROG_ERR["Doğrulama Hatalarını Göster"]
  PROG_ERR --> PROG_NEW
  PROG_NEW -->|"Kaydet (201)"| PROG_LIST["Programlarım (/programs)"]

  PROG_LIST --> CAL["Takvim ve Planlar (/calendar)"]
  CAL -->|"Plan Ekle (201 - Durum: Planlı)"| ACT_NEW["Aktivite Kaydet (/activities/new?planId=...)"]

  ACT_NEW -->|"Gelecek Tarih / Geçersiz Set (400)"| ACT_ERR["Doğrulama Uyarısı Göster"]
  ACT_ERR --> ACT_NEW
  ACT_NEW -->|"Çift Plan Kaydı (409)"| ACT_CONF["Çakışma Uyarısı: Plan Zaten Tamamlandı"]
  ACT_NEW -->|"Kaydet (201 - Plan: Tamamlandı)"| HIST["Aktivite Geçmişi (/history)"]

  HIST --> STATS["İstatistikler (/stats) ve Ana Ekran (/)"]
```

#### Modül Bazlı Alt Akışlar
1. **Kayıt Akışı (`/register`):** Kullanıcı görünen ad (`displayName`, `1–100` karakter), e-posta (en fazla 256 karakter) ve parola (`8–128` karakter, en az 1 harf ve 1 rakam) alanlarını doldurup `POST /api/auth/register` isteğini gönderir. Tekrarlanan e-postada `409`, doğrulama hatalarında sunucudan dönen `400 ValidationProblemDetails` (`errors`, `errorCode`, `traceId`) mesajları gösterilir. Başarılı (`201 Created`) yanıt doğrudan `{ accessToken, expiresAtUtc, user }` döndürdüğünden ek giriş isteği gerekmez; token yalnızca belleğe alınır ve `/` ekranına geçilir.
2. **Giriş ve Çıkış Akışı (`/login` & `/profile`):** `POST /api/auth/login` başarılı (`200 OK`) olduğunda dönen `{ accessToken, expiresAtUtc, user }` yanıtı yalnızca React bellek içi bağlamında (`AuthContext`) saklanır ve `/` ekranına geçilir (`GET /api/me` profil görüntüleme ve yenileme için kullanılır). Yanlış parola veya bulunmayan e-postada aynı `401` mesajı gösterilir. Çıkış işleminde bellekteki token ve oturum verileri silinerek `/login` ekranına dönülür.
3. **Program Oluşturma, Düzenleme ve Arşivleme Akışı (`/programs`):** Kullanıcı 1–100 karakterlik program adı ve kütüphaneden tekrarlanmayan en az 1 egzersiz seçerek sırasını (`sortOrder`) belirleyip kaydeder (`POST /api/programs` veya `PUT /api/programs/{id}`). Mevcut bir programda **"Arşivle"** seçildiğinde onay penceresi (*"Bu program aktif listenizden kaldırılarak arşivlenir; geçmiş aktivite kayıtlarınız korunur"*) gösterilir ve `DELETE /api/programs/{id}` (`204 No Content`) çağrılır. Programa bağlı bugünkü veya gelecekteki `Planned` durumunda takvim planı varsa sunucu `409 Conflict` döner ve kullanıcıya önce Takvim ekranından bağlı planları iptal etmesi gerektiği bildirilir.
4. **Takvim ve Planlama Akışı (`/calendar`):** Kullanıcı aktif bir program ve `YYYY-MM-DD` tarihi seçerek plan oluşturur (`POST /api/plans`); plan `Planlı` durumunda listelenir. Yalnızca `Planlı` durumundaki planlarda **"İptal Et"** (`POST /api/plans/{id}/cancel` → `İptal Edildi`) ve **"Aktivite Kaydet"** (`/activities/new?planId={id}`) aksiyonları etkindir. `Tamamlandı` durumundaki plan iptal edilemez; `İptal Edildi` durumundaki plan tamamlanamaz.
5. **Aktivite Kaydetme, Düzenleme ve Silme Akışı (`/activities/new` & `/history`):** Planlı modda (`?planId=...`) program başlığı ve egzersizleri ön-doldurulur; bağımsız modda kullanıcı başlık ve en az 1 egzersiz seçer. `activityDate` gelecekte olamaz; `sets` ve `repetitions` boş bırakılabilir, girildiyse pozitif tam sayıdır (hedef veya tavsiye değildir). `POST /api/activities` başarılı olduğunda bağlı plan otomatik `Tamamlandı` olur; aynı plan için ikinci kayıt `409` ile engellenir. `/history` ekranında tarih aralığı filtresi (iki uç dahil) ile kişisel kayıtlar listelenir, düzenlenir (`PUT /api/activities/{id}`) veya onaylı silinir (`DELETE /api/activities/{id}`; bağlı plan varsa planın tekrar `Planlı` duruma döneceği onay penceresinde belirtilir).

### Ekran Durum Matrisi (Loading / Empty / Error / Success / Validation)
| Ekran | Loading | Empty | Error (`ProblemDetails` / `ValidationProblemDetails`) | Success | Validation (İstemci + Sunucu) |
|---|---|---|---|---|---|
| Giriş (`/login`) | Buton pasif + spinner | — | `401`: kimlik doğrulama hatası; ağ hatası uyarısı | Bellek içi token ve kullanıcı bilgisi set edilir, `/` açılır | E-posta (≤ 256, geçerli biçim) ve parola boş olamaz |
| Kayıt (`/register`) | Buton pasif + spinner | — | `409`: yinelenen e-posta; `400`: `errors` alan hataları | `201` ile dönen token ve kullanıcı bilgisi belleğe alınır, `/` açılır | `email` (geçerli, ≤ 256), `displayName` (`1–100`), `password` (`8–128`, en az 1 harf + 1 rakam) |
| Ana Ekran (`/`) | Bölüm iskeletleri | Program/aktivite yoksa yönlendirici boş durum kartları | Bölüm içi hata bandı + "Tekrar Dene" (`401` → `/login`) | Haftalık takvim, programlar, son aktiviteler ve kategori özeti görünür | — |
| Egzersiz Kütüphanesi (`/exercises`) | Liste iskeleti; ekleme buton kilidi | Eşleşen sonuç yoksa "Egzersiz bulunamadı" + "Filtreleri Temizle" | Liste/ekleme hatası bandı (`T15`) | Liste/filtre güncellenir; yeni özel egzersiz listeye eklenir | Özel egzersiz eklemede `name` (`1–100`), geçerli `categoryId`, `description` (`0–500`, isteğe bağlı) |
| Programlarım (`/programs`) | Kart iskeletleri; arşivleme kilidi | "Henüz program oluşturmadınız" + "Yeni Program" | `409`: bugünkü/gelecekteki `Planned` planlar iptal edilmeden arşivlenemez; `404`: program bulunamadı/arşivlenmiş/yetkisiz | Liste (`ProgramDetailDto[]`) görünür; arşivlenen program listeden kalkar | — |
| Program Formu (`/programs/new`, `:id/edit`) | Egzersiz/program yükleme iskeleti; kaydetme kilidi | Seçili egzersiz yoksa yönlendirici uyarı kutusu | `400`: doğrulama hataları; `404`: bulunamadı/arşivlenmiş/yetkisiz; `409`: çakışma | Kayıt/güncelleme bildirimi ve `/programs` dönüşü | Ad `1–100` karakter; en az 1 egzersiz; tekrarlanan egzersiz engelli (`T14`) |
| Takvim (`/calendar`) | Liste/takvim iskeleti; işlem kilidi | Seçili dönemde plan yoksa "Planlanmış program yok" + "Plan Ekle" | `400`: geçersiz giriş; `404`: bulunamadı; `409`: geçersiz durum geçişi | Plan `Planlı` eklenir; iptalde `İptal Edildi` olur (`T16`) | Aktif program ve geçerli `YYYY-MM-DD` tarih zorunlu |
| Aktivite Formu (`/activities/new`, `:id/edit`) | Veri yükleme iskeleti; kaydetme kilidi | Bağımsız kayıtta egzersiz seçilmediyse uyarı alanı | `409`: plana çift kayıt veya iptal edilmiş plan; `404`: bulunamadı | Kayıt/güncelleme bildirimi ve `/history` dönüşü | Tarih zorunlu ve gelecekte olamaz; başlık ve en az 1 egzersiz zorunlu (`title`/`notes` üst sınırları Kişi 3 sözleşmesine göre); set/tekrar boş veya pozitif tam sayı |
| Geçmiş (`/history`) | Liste iskeleti; silme kilidi | Tarih aralığında kayıt yoksa "Aktivite kaydı yok" + "Filtreyi Sıfırla" | `400`: geçersiz tarih aralığı; `404`: bulunamadı | Yalnızca kullanıcının kayıtları snapshot verileriyle listelenir (`T16`) | `from` tarihi `to` tarihinden büyük olamaz |
| İstatistikler (`/stats`) | Özet ve dağılım iskeleti | Seçili aralıkta kayıt yoksa sıfır veri / boş durum mesajı | Hata bandı + "Tekrar Dene" | Kayıt adedi ve kategori dağılımı listelenir | `from` <= `to` tarih kontrolü |
| Profil (`/profile`) | Profil iskeleti; kaydetme kilidi | — | `400`: doğrulama hatası; `401`: oturum sona erdi | Görünen ad güncellenir ve menüye yansır | `displayName` kırpılmış `1–100` karakter |

### Ortak Tekrarlanabilir UI Bileşenleri
- **Temel Arayüz Bileşenleri (`src/frontend/src/components/ui/`):**
  - `AppShell` / `Navigation` (masaüstü yan menü + mobil üst çubuk, sabit alt çubuk ve açılır çekmece)
  - `Button` (varyantlar ve çift tıklamayı engelleyen `isLoading` durumu)
  - `FormField` (`Input`, `Select`, `Textarea`, `DateInput` + alan altı hata mesajı desteği)
  - `StatusBadge` (`Planlı`, `Tamamlandı`, `İptal Edildi` ve kategori etiketleri)
  - `LoadingState`, `EmptyState`, `ErrorBanner` (`ProblemDetails` / `ValidationProblemDetails` destekli)
  - `Toast` / `AlertMessage`, `Modal`, `ConfirmDialog` (program arşivleme, plan iptali ve aktivite silme onayları)
- **Alana Özgü Ortak Bileşenler (planlanan konum: `src/frontend/src/components/domain/`):**
  - `DateRangeFilter` (Geçmiş ve İstatistikler için ortak `from`–`to` tarih seçici)
  - `ExerciseSearchPicker` (Egzersiz Kütüphanesi, Program Formu ve Bağımsız Aktivite Formu için ortak arama/kategori seçici)
  - `PlanCard` (Dashboard ve Takvim için ortak plan kartı)
  - `ActivitySummaryCard` (Dashboard ve Geçmiş için ortak aktivite özet kartı)

### Kesinleştirilen Ek API Kuralları (Faz 3–7)
Faz 0'da açık bırakılan tüm API sözleşmesi maddeleri backend ve frontend arasında kesinleştirilmiş ve test edilmiştir:
1. **Aktivite alan sınırları:** `POST/PUT /api/activities` içinde `title` kırpılmış `1–120` karakter (zorunlu), `notes` ise isteğe bağlı `0–1000` karakterdir (`Activity.MaxTitleLength = 120`, `Activity.MaxNotesLength = 1000`).
2. **Liste uç noktalarının yanıt biçimi:** `GET /api/categories`, `GET /api/exercises`, `GET /api/programs`, `GET /api/plans` ve `GET /api/activities` uç noktalarının tamamı istemci entegrasyonunu sade tutmak üzere düz JSON dizisi (`T[]`) döndürür.
3. **Plan ve aktivite tarih kuralları:** Takvim planları (`POST /api/plans`) geçmiş, bugün veya gelecek tarihli oluşturulabilir; gerçekleşen aktivite kaydı (`POST/PUT /api/activities`) ise `activityDate <= today` koşulunu sağlamak kaydıyla plan tarihinden farklı bir günde de kaydedilebilir.
