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
- `FitTrack.Domain`: Saf iş kuralları ve alan istisnaları (`DomainValidationException`, `UnauthorizedDomainException`, `ResourceNotFoundException`, `ResourceConflictException`).
- `FitTrack.Application`: Kullanım senaryoları, ortak DI kaydı ve token tabanlı sahiplik sözleşmesi (`ICurrentUser`).
- `FitTrack.Infrastructure`: Sağlık kontrolleri (`AddHealthChecks`) ve EF Core / PostgreSQL veri erişim kayıt noktası.
- `FitTrack.Api`: ASP.NET Core Web API, `GlobalExceptionHandler` ile RFC 9110 `ProblemDetails` (`errorCode`, `traceId`) yanıt standardı, `/health` uç noktası ve `wwwroot` statik dosya sunumu.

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

Program yönetimi DTO ve iş kuralları sözleşmesi (Faz 4'te kesinleştirildi):
- `GET /api/programs`: Oturum sahibinin aktif (`!IsArchived`) programlarını `ProgramDetailDto[]` (`{ id, name, exercises: [{ exerciseId, categoryId, categoryName, name, isCustom, sortOrder }] }`) biçiminde `sortOrder` (`1..N`) sırasıyla döndürür.
- `POST /api/programs` (`201 Created`) ve `PUT /api/programs/{id}` (`200 OK`): İstek `{ name, exerciseIds }`. `name` kırpılmış `1–100` karakter olmalı; `exerciseIds` boş olamaz ve aynı egzersiz tekrarlanamaz (`400 Bad Request`). Bilinmeyen veya başkasına ait özel egzersiz `404 Not Found` ile reddedilir.
- `GET / PUT / DELETE /api/programs/{id}`: Yalnızca program sahibi erişebilir; bulunmayan, arşivlenmiş veya başka kullanıcıya ait programlar `404 Not Found` döndürür. `DELETE /api/programs/{id}` (`204 No Content`) soft-delete (`IsArchived = true`) uygular; programa bağlı bugünkü veya gelecekteki `Planned` durumunda takvim planı varsa `409 Conflict` ile engellenir ve geçmiş plan kayıtları korunur.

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
