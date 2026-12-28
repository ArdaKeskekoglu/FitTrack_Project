# Test ve Kalite Güvencesi Raporu

## Test Stratejisi
xUnit: domain/application birim testleri ve WebApplicationFactory + gerçek test PostgreSQL ile entegrasyon testleri. Vitest + Testing Library: arayüz davranış testleri. ESLint ve .NET analizörleri: kod kalitesi. Üretim DB'si testlerde kullanılmaz.
| ID | Tür | Senaryo | Beklenen |
|---|---|---|---|
| T01 | Birim | Boş program adı | 400 doğrulama |
| T02 | Birim | Boş/tekrarlanan egzersiz listesi | Reddet |
| T03 | Birim | Gelecekte gerçekleşen aktivite | Reddet |
| T04 | Birim | Planlı → tamamlandı/iptal geçişleri | Yalnızca geçerli geçiş |
| T05 | Birim | Tarih filtresi ve kategori özeti | Doğru kayıt ve adet |
| T06 | Entegrasyon | Kayıt/giriş, yinelenen e-posta | 201/200, 409 |
| T07 | Entegrasyon | Token olmayan korunan istek | 401 |
| T08 | Entegrasyon | Başka kullanıcının programına erişim | 404, veri değişmez |
| T09 | Entegrasyon | Program + plan + aktivite akışı | DB'de doğru ilişkiler |
| T10 | Entegrasyon | Aynı plan için iki kayıt | Tek kayıt, ikinci 409 |
| T11 | Entegrasyon | Programın bağlı planı varken arşivleme | 409 |
| T12 | Entegrasyon | Geçmiş kayıtların tarih filtresi | Yalnızca sahibinin uygun kayıtları |
| T13 | Entegrasyon | Health; DB erişilebilir/erişilemez | 200/503 |
| T14 | Frontend | Geçersiz form | Hata gösterilir |
| T15 | Frontend | Arama/boş sonuç/API hatası | Uygun durum görünür |
| T16 | Frontend | Takvim ve geçmiş | API sonucuna göre doğru render |

## Çalıştırma Komutları
Yerel geliştirme ve CI doğrulama komutları:
```bash
dotnet restore src/backend/FitTrack.sln
dotnet list src/backend/FitTrack.sln package --vulnerable --include-transitive
dotnet format src/backend/FitTrack.sln --verify-no-changes --no-restore
dotnet build src/backend/FitTrack.sln --no-restore
dotnet test tests/backend/FitTrack.Tests.csproj --no-build
npm --prefix src/frontend ci
npm --prefix src/frontend run lint
npm --prefix src/frontend run build
npm --prefix src/frontend run test:ci
```
Frontend testleri tests/frontend altında bulunur; Vitest config bu dizini kapsamalı. .NET solution test projesini de içermeli; test DB ayarları README/CI'da açıklanmalı.

## Test Sonuçları
- **Faz 1 Backend İskeleti (2026-12-28, dal: `feature/phase-1-backend-skeleton`):**
  - Çalıştırılan komutlar: `dotnet format src/backend/FitTrack.sln --verify-no-changes --no-restore`, `dotnet build src/backend/FitTrack.sln --no-restore`, `dotnet test tests/backend/FitTrack.Tests.csproj`
  - Yerel sonuç: `17` test çalıştırıldı (`8` birim testi + `9` `WebApplicationFactory` entegrasyon testi / veri satırı), **`17` başarılı, `0` başarısız** (`0` derleme uyarısı).
  - Kapsanan senaryolar: `ICurrentUser` token claim (`NameIdentifier` / `sub`) okuma ve geçersiz/eksik kimlik reddi, `DomainValidationException` alan hataları, `/health` (`200 Healthy` ve `503 Unhealthy` – `T13` altyapısı), bilinmeyen `/api/*` rotalarında `404 ProblemDetails`, `400/401/404/409` alan istisnası eşlemeleri, `[ApiController]` model doğrulama hatası ve `500` beklenmeyen hatada gizli veri sızdırmama kontrolü.
  - Kalan işler: Kişi 1 frontend (`Vitest`) ve Kişi 3 gerçek PostgreSQL entegrasyon testleri ilgili fazlarda eklendikçe son yeşil GitHub Actions CI koşu bağlantısı buraya işlenecektir.
- **Faz 2 Kimlik ve Profil (2026-12-28, dal: `feature/phase-2-auth-identity`):**
  - Çalıştırılan komutlar: `dotnet restore src/backend/FitTrack.sln`, `dotnet list src/backend/FitTrack.sln package --vulnerable --include-transitive`, `dotnet format src/backend/FitTrack.sln --verify-no-changes --no-restore`, `dotnet build src/backend/FitTrack.sln --no-restore`, `dotnet test tests/backend/FitTrack.Tests.csproj --no-build`
  - Yerel sonuç: Toplam **`36` test çalıştırıldı, `36` başarılı, `0` başarısız** (`0` derleme uyarısı, `0` güvenlik açığı). `ConnectionStrings__Test` tanımlı olduğunda gerçek PostgreSQL, tanımlı olmadığında ilişkisel bellek içi SQLite üzerinde koşar.
  - Kapsanan yeni senaryolar (`T06`, `T07`, `US-01`, `M01`): Kayıt ve giriş (`201`/`200`), `Identity` PBKDF2 parola hash doğrulaması (düz metin saklanmama), büyük/küçük harf duyarsız yinelenen e-posta (`409 Conflict`), yanlış parola/bilinmeyen e-posta kullanıcı sızdırmayan `401`, eksik/tahrif edilmiş/süresi dolmuş (`30 dk`) JWT ile `/api/me` erişim reddi (`401`), `GET/PATCH /api/me` ve sahte `userId` alanına karşı oturum sahibi izolasyonu.
- **Faz 3 Kütüphane Ortak Erişim Sözleşmesi (2026-12-28, dal: `feature/phase-3-exercise-access-contract`):**
  - Çalıştırılan komutlar: `dotnet format src/backend/FitTrack.sln --verify-no-changes --no-restore`, `dotnet build src/backend/FitTrack.sln --no-restore`, `dotnet test tests/backend/FitTrack.Tests.csproj --no-build`
  - Yerel sonuç: Toplam **`45` test çalıştırıldı, `45` başarılı, `0` başarısız** (`0` derleme uyarısı, `0` güvenlik açığı).
  - Kapsanan yeni senaryolar: `Category` ve `Exercise` alan doğrulamaları, genel egzersizlerin tüm oturumlu kullanıcılara açık olması, özel egzersizlerin yalnızca sahibine görünmesi (`WhereAccessibleTo`), başka kullanıcıya ait özel egzersiz ID'sinin bilinmeyen ID ile aynı `404` istisnasıyla maskelenmesi ve ilişkisel `DeleteBehavior.Restrict` kategori silme koruması.
- **Faz 4 Program Yönetimi, Sahiplik ve Arşivleme (2026-12-28, dal: `feature/phase-4-programs`):**
  - Çalıştırılan komutlar: `dotnet format src/backend/FitTrack.sln --verify-no-changes --no-restore`, `dotnet build src/backend/FitTrack.sln --no-restore`, `dotnet test tests/backend/FitTrack.Tests.csproj --no-build`
  - Yerel sonuç: Toplam **`56` test çalıştırıldı, `56` başarılı, `0` başarısız** (`0` derleme uyarısı, `0` güvenlik açığı).
  - Kapsanan yeni senaryolar (`T01`, `T02`, `T04`, `T07`, `T08`, `T11`, `US-03`, `US-04`): Boş/uzun program adı reddi (`400` – `T01`), boş/tekrarlanan egzersiz listesi reddi (`400` – `T02`), plan durum geçiş kuralları (`T04`), program oluşturma/güncellemede egzersiz `sortOrder` korunumu, başka kullanıcının programına `GET/PUT/DELETE` erişiminde `404` ve verinin değişmemesi (`T08`), aktif gelecek planı varken arşivlemenin `409 Conflict` döndürmesi ve plan iptali sonrası `IsArchived = true` soft-delete ile geçmiş kayıtların korunması (`T11`).

- **Faz 1 Frontend İskeleti (2026-12-28, dal: `feature/phase-1-frontend-skeleton`):**
  - Çalıştırılan komutlar: `npm --prefix src/frontend ci`, `npm --prefix src/frontend run lint`, `npm --prefix src/frontend run build`, `npm --prefix src/frontend run test:ci`
  - Yerel sonuç: `ESLint` `0` hata/`0` uyarı, `tsc -b && vite build` başarılı (`dist/` üretildi), `Vitest` (`tests/frontend/`) **`2` test dosyası, `13` test çalıştırıldı, `13` başarılı, `0` başarısız**.
  - Kapsanan senaryolar: Uygulamanın ve Ana Ekran yerleşiminin render edilmesi, masaüstü ana navigasyonunda 7 MVP bölümü + 2 hızlı erişim bağlantısının görüntülenmesi, mobil 5 öğeli sabit alt navigasyonun doğrulanması, mobil açılır menü çekmecesinin açılıp kapanması (`Kapat` ve `Escape`) ile diğer MVP ekranlarına geçiş, `Button` (`isLoading`/tıklama), `FormField` (etiket/ipucu/erişilebilir doğrulama hatası), temel form doğrulama yardımcısı (`validateFields`/`requiredField`), `StatusBadge`, `LoadingState`, `EmptyState`, `ErrorBanner` (`onRetry`) ve `SuccessBanner` (`onDismiss`) davranışları.
  - Kalan frontend testleri: `T14` (gerçek form ekranları), `T15` (egzersiz arama/boş/API hatası) ve `T16` (takvim ve geçmiş API entegrasyonu) Faz 2–6 ekranları geliştirildikçe eklenecektir; GitHub Actions canlı CI koşu linki PR sonrası işlenecektir.
- **Faz 2 Frontend Kimlik Doğrulama (2026-12-28, dal: `feature/phase-2-frontend-auth`):**
  - Çalıştırılan komutlar: `npm --prefix src/frontend run lint`, `npm --prefix src/frontend run build`, `npm --prefix src/frontend run test:ci`
  - Yerel sonuç: `ESLint` `0` hata/`0` uyarı, `tsc -b && vite build` başarılı (`53` modül, `dist/` üretildi), `Vitest` (`tests/frontend/`) **`3` test dosyası, `26` test çalıştırıldı, `26` başarılı, `0` başarısız** (`UiComponents.test.tsx`: `8`, `AppShell.test.tsx`: `5`, `Auth.test.tsx`: `13`).
  - Kapsanan yeni senaryolar (`T14` kimlik formları, `US-01`, `M01` – `fetch` mock tabanlı frontend davranış testleri): `/login` ve `/register` render + ekranlar arası geçiş, boş form ve hatalı e-posta biçimi engelleme, başarılı girişte `POST /api/auth/login` → `GET /api/me` (`Bearer` token ile) akışı ve `localStorage`/`sessionStorage` kullanılmadan Dashboard'a yönlendirme, yanlış parola (`401`) hatası ve parola temizleme, başarılı kayıt (`201`), tekrarlanan e-posta (`409`) ve sunucu `400 ValidationProblemDetails` alan hataları, gönderim sırasında loading ve ağ hatasında `Tekrar Dene` akışı, oturumsuz korumalı sayfa erişiminin `/login`'e yönlendirilmesi, oturumlu iken `/login`'in `/` ekranına yönlendirilmesi, korunan istekte `401` sonrası oturumun temizlenmesi ve `Çıkış Yap` (logout) akışı.
  - Doğrulanmayan nokta: Bu testler mock `fetch` yanıtlarıyla çalışan frontend birim/davranış testleridir; çalışan gerçek ASP.NET Core API + PostgreSQL ortamına karşı uçtan uca canlı entegrasyon testi (Kişi 3 migration/Docker/ortam hazır olduğunda) ayrıca doğrulanacaktır. `T15` ve `T16` Faz 3–6'da eklenecektir.
- **Faz 3 Frontend Egzersiz Kütüphanesi (2026-12-28, dal: `feature/phase-3-frontend-exercises`):**
  - Çalıştırılan komutlar: `npm --prefix src/frontend run lint`, `npm --prefix src/frontend run build`, `npm --prefix src/frontend run test:ci`
  - Yerel sonuç: `ESLint` `0` hata/`0` uyarı, `tsc -b && vite build` başarılı (`58` modül, `dist/` üretildi), `Vitest` (`tests/frontend/`) **`4` test dosyası, `37` test çalıştırıldı, `37` başarılı, `0` başarısız** (`UiComponents.test.tsx`: `8`, `AppShell.test.tsx`: `5`, `Auth.test.tsx`: `13`, `Exercises.test.tsx`: `11`).
  - Kapsanan yeni senaryolar (`T15`, `US-02`, `M03` – `fetch` mock tabanlı frontend davranış testleri): Kategori (`GET /api/categories`) ve egzersiz (`GET /api/exercises`) listeleme ile `Bearer` yetki başlığı doğrulaması, paylaşılan (`Genel`) ve özel (`Özel`) egzersiz ayrımı, sonuç sayısı, isme göre arama (`?search=`), kategori filtresi (`?categoryId=`), arama + kategori filtresinin birlikte uygulanması ve temizlenmesi, boş arama sonucu (`EmptyState` + `Filtreleri Temizle`), yükleniyor (`LoadingState`) ve API hata (`ErrorBanner` + `Tekrar Dene`) durumları, özel egzersiz modalının açılıp kapanması (`Kapat` ve `Escape`), geçersiz form gönderiminin engellenmesi, başarılı özel egzersiz ekleme (`POST /api/exercises`) sonrası bildirim ve liste yenileme, başarısız API isteğinde `ProblemDetails` / `ValidationProblemDetails` hata gösterimi.
  - Doğrulanmayan nokta: Kişi 3 kapsamındaki `GET /api/categories` ve `GET/POST /api/exercises` backend controller'ları henüz repoda bulunmadığından bu koşular mock `fetch` yanıtlarıyla çalışan frontend davranış testleridir; gerçek backend uç noktaları tamamlandığında canlı entegrasyon ayrıca doğrulanacaktır. `T16` Faz 5–6'da eklenecektir.

- **Faz 1 (Kişi 3) PostgreSQL Migration ve Gerçek DB `/health` Altyapısı (2026-12-28, dal: `feature/phase-1-db-health-docker`):**
  - Çalıştırılan komutlar: `dotnet restore src/backend/FitTrack.sln`, `dotnet ef migrations add InitialSchema ...`, `dotnet format src/backend/FitTrack.sln --verify-no-changes --no-restore`, `dotnet build src/backend/FitTrack.sln --no-restore`, `dotnet test tests/backend/FitTrack.Tests.csproj --no-build`, `dotnet list src/backend/FitTrack.sln package --vulnerable --include-transitive`
  - Yerel sonuç: Toplam **`57` test çalıştırıldı, `57` başarılı, `0` başarısız** (`0` derleme uyarısı).
  - Kapsanan yeni senaryolar (`T13`, `DB-01`, `OPS-01`): `/health` uç noktasının gerçek `DatabaseHealthCheck` (`CanConnectAsync`) ile sağlıklı DB'de `200 OK` (`database: Healthy`), erişilemeyen PostgreSQL'de parola/bağlantı bilgisi sızdırmadan `503 ServiceUnavailable` (`database: Unhealthy`) döndürmesi; ilk PostgreSQL EF Core migration (`InitialSchema`) ve `ConnectionStrings__Test` ile PostgreSQL `MigrateAsync()` akışı.
- **Faz 3 (Kişi 3) Egzersiz Kütüphanesi API ve Başlangıç Seed Verileri (2026-12-28, dal: `feature/phase-3-exercises-api-seed`):**
  - Çalıştırılan komutlar: `dotnet build src/backend/FitTrack.sln --no-restore`, `dotnet format src/backend/FitTrack.sln --verify-no-changes --no-restore`, `dotnet test tests/backend/FitTrack.Tests.csproj --no-build`
  - Yerel sonuç: Toplam **`60` test çalıştırıldı, `60` başarılı, `0` başarısız** (`0` derleme uyarısı).
  - Kapsanan yeni senaryolar (`BE-06`, `US-02`, `M03`, `T07`): `ExerciseLibrarySeeder` idempotent seed doğrulaması (5 kategori, 16 ortak egzersiz), `GET /api/categories` ve `GET/POST /api/exercises` yetkisiz erişim reddi (`401`), büyük/küçük harf duyarsız arama + kategori filtresi + boş sonuç (`200 []`) + geçersiz kategori (`400`), `POST /api/exercises` özel egzersiz ekleme (`201`), bilinmeyen kategori (`404`) ve başka kullanıcıdan gizlenme / program oluşturmada sahiplik izolasyonu.

- **Faz 4 Frontend Program Yönetimi (2026-12-28, dal: `feature/phase-4-frontend-programs`):**
  - Çalıştırılan komutlar: `npm --prefix src/frontend run lint`, `npm --prefix src/frontend run build`, `npm --prefix src/frontend run test:ci`
  - Yerel sonuç: `ESLint` `0` hata/`0` uyarı, `tsc -b && vite build` başarılı (`62` modül, `dist/` üretildi), `Vitest` (`tests/frontend/`) **`5` test dosyası, `46` test çalıştırıldı, `46` başarılı, `0` başarısız** (`UiComponents.test.tsx`: `8`, `AppShell.test.tsx`: `5`, `Auth.test.tsx`: `13`, `Exercises.test.tsx`: `11`, `Programs.test.tsx`: `9`).
  - Kapsanan yeni senaryolar (`US-03`, `US-04`, `M04`, `T14` – `fetch` mock tabanlı frontend davranış testleri): Program listesi (ad, egzersiz sayısı, `sortOrder` sırası, `Düzenle`/`Takvime Ekle`/`Arşivle`, `Bearer` başlığı), boş liste `EmptyState`, program oluşturma (`POST /api/programs`), boş ad / `> 100` karakter / egzersizsiz kayıt engeli, aynı egzersizin tekrar seçilmesinin engellenmesi, egzersiz sıralama (`Yukarı`/`Aşağı`), program düzenleme (`GET`/`PUT /api/programs/{id}`), onaylı arşivleme (`DELETE` `204`), `409` arşivleme çakışmasında programın korunması + Takvim bağlantısı, `404` program bulunamadı hatası, API yüklenme (`LoadingState`) ve hata (`ErrorBanner` + `Tekrar Dene`) durumları.
  - Doğrulanmayan nokta: Bu testler mock `fetch` yanıtlarıyla çalışan frontend davranış testleridir; çalışan gerçek ASP.NET Core API + PostgreSQL ortamına karşı uçtan uca canlı entegrasyon testi ayrıca doğrulanacaktır. `T16` Faz 5–6'da eklenecektir.
- **Faz 5 Frontend Takvim ve Aktivite Kaydı (2026-12-28, dal: `feature/phase-5-frontend-calendar-activity`):**
  - Çalıştırılan komutlar: `npm --prefix src/frontend run lint`, `npm --prefix src/frontend run build`, `npm --prefix src/frontend run test:ci`
  - Yerel sonuç: `ESLint` `0` hata/`0` uyarı, `tsc -b && vite build` başarılı (`68` modül, `dist/` üretildi), `Vitest` (`tests/frontend/`) **`6` test dosyası, `56` test çalıştırıldı, `56` başarılı, `0` başarısız** (`UiComponents.test.tsx`: `8`, `AppShell.test.tsx`: `5`, `Auth.test.tsx`: `13`, `Exercises.test.tsx`: `11`, `Programs.test.tsx`: `9`, `CalendarActivity.test.tsx`: `10`).
  - Kapsanan yeni senaryolar (`US-05`, `US-06`, `M05`, `M06` planlama, `T16` takvim kısmı – `fetch` mock tabanlı frontend davranış testleri): Takvim plan listesi (`Planlı`/`Tamamlandı`/`İptal Edildi` rozetleri, `Bearer` başlığı), boş takvim ve aktif program yokken `Program Oluştur` yönlendirmesi, yeni plan oluşturma (`POST /api/plans`), geçersiz plan tarihi engeli, onaylı plan iptali (`POST /api/plans/{id}/cancel`), tamamlanmış/iptal edilmiş planlarda iptal ve aktivite kaydı engeli, planlı (`planId` bağlı) ve bağımsız aktivite kaydetme (`POST /api/activities`), gelecek tarih ve geçersiz set/tekrar reddi, egzersiz seçilmeden kayıt engeli, aynı plan için çift kayıt engeli (`Completed` plan ön koruması + `409`), `400`/`401`/`404`/`409` hata yönetimi, `Loading`, `Empty` ve `Error` durumları.
  - Doğrulanmayan nokta: Bu testler mock `fetch` yanıtlarıyla çalışan frontend davranış testleridir; çalışan gerçek ASP.NET Core API + PostgreSQL ortamına karşı uçtan uca canlı entegrasyon testi ayrıca doğrulanacaktır. Aktivite geçmişi, Dashboard ve İstatistikler (`T16` geçmiş kısmı) Faz 6'da eklenecektir.

- **Faz 5 (Kişi 3) Plan ve Aktivite Kaydı API + `AddActivities` Migration (2026-12-28, dal: `feature/phase-5-plans-activities`):**
  - Çalıştırılan komutlar: `dotnet ef migrations add AddActivities ...`, `dotnet format src/backend/FitTrack.sln --verify-no-changes --no-restore`, `dotnet build src/backend/FitTrack.sln --no-restore`, `dotnet test tests/backend/FitTrack.Tests.csproj --no-build`
  - Yerel sonuç: Toplam **`70` test çalıştırıldı, `70` başarılı, `0` başarısız** (`0` derleme uyarısı).
  - Kapsanan yeni senaryolar (`BE-07`, `BE-08`, `T03`, `T04`, `T07`, `T09`, `T10`, `T12`, `US-05`, `US-06`, `US-07`): Gelecek tarihe aktivite engeli (`400` – `T03`), isteğe bağlı set/tekrar (`null` veya pozitif tam sayı), program → plan → aktivite uçtan uca akışı ve snapshot kaydı (`T09`), aynı plan için çift aktivite kaydının transaction + unique index ile `409 Conflict` reddi (`T10`), tamamlanmış plan iptal reddi (`409`), bağlı aktivite silinince planın `Planned` durumuna dönmesi, iptal edilmiş planın tamamlanamaması (`409` – `T04`), tarih aralığı filtresi (`from`–`to` iki uç dahil) ve kullanıcı sahiplik izolasyonu (`T12`).
- **Faz 6 (Kişi 3) İstatistikler API (`GET /api/stats`) ve Kategori Özeti Testleri (2026-12-28, dal: `feature/phase-6-stats-api`):**
  - Çalıştırılan komutlar: `dotnet build src/backend/FitTrack.sln --no-restore`, `dotnet format src/backend/FitTrack.sln --verify-no-changes --no-restore`, `dotnet test tests/backend/FitTrack.Tests.csproj --no-build`
  - Yerel sonuç: Toplam **`75` test çalıştırıldı, `75` başarılı, `0` başarısız** (`0` derleme uyarısı).
  - Kapsanan yeni senaryolar (`BE-09`, `T05`, `T07`, `T12`, `M07`, `US-08`): İki uç dahil `[from, to]` tarih filtresiyle toplam aktivite adedi, toplam egzersiz öğesi ve `CategorySnapshot` bazlı kategori dağılımı birim ve entegrasyon testleri, boş aralıkta sıfır sonuç, geçersiz aralıkta (`from > to`) `400`, yetkisiz erişimde `401` ve kullanıcılar arası veri izolasyonu.
- **Faz 7 (Kişi 3) Canlıya Alma Hazırlığı – PostgreSQL URI & Ters Vekil Desteği (2026-12-28, dal: `feature/phase-7-deploy-readiness`):**
  - Çalıştırılan komutlar: `dotnet build src/backend/FitTrack.sln --no-restore`, `dotnet format src/backend/FitTrack.sln --verify-no-changes --no-restore`, `dotnet test tests/backend/FitTrack.Tests.csproj --no-build`
  - Yerel sonuç: Toplam **`81` test çalıştırıldı, `81` başarılı, `0` başarısız** (`0` derleme uyarısı).
  - Kapsanan yeni senaryolar (`OPS-02`): Standart Npgsql bağlantı dizisi korunumu, bulut `postgresql://` ve `postgres://` URI'larının (`sslmode`, özel port ve URL-encoded parola dahil) dönüştürülmesi ve boş/null bağlantı yönetimi; Render/Neon ters vekil `X-Forwarded-For`/`X-Forwarded-Proto` yapılandırması.
- **Faz 5 (Kişi 2) Modüller Arası API İncelemesi ve Entegrasyon Test Desteği (2026-12-28, dal: `feature/phase-5-api-review-tests`):**
  - Çalıştırılan komutlar: `dotnet format src/backend/FitTrack.sln --verify-no-changes --no-restore`, `dotnet build src/backend/FitTrack.sln --no-restore`, `dotnet list src/backend/FitTrack.sln package --vulnerable --include-transitive`, `dotnet test tests/backend/FitTrack.Tests.csproj --no-build`
  - Yerel sonuç: Toplam **`84` test çalıştırıldı, `84` başarılı, `0` başarısız** (`0` derleme uyarısı, `0` güvenlik açığı, GitHub Actions CI run `52372627574` yeşil).
  - Kapsanan yeni senaryolar (`US-04`, `T04`, `T08`, `T09`, `T11`): Program güncellendikten ve arşivlendikten sonra geçmiş plan `ProgramName`, aktivite `TitleSnapshot`/`ExerciseNameSnapshot`/`CategorySnapshot` ve `GET /api/stats` kategori dağılımının bozulmadan korunması ve arşivli programa yeni plan eklenmesinin `404` ile reddedilmesi; program arşivlendikten sonra geçmiş bağlı aktivite silindiğinde planın `Planned` yerine `Cancelled` durumuna geçmesi; özel egzersiz ve plan sahipliğinin `POST/PUT /api/activities` ve `/api/plans` uç noktalarında korunması ile veritabanı erişimi öncesi ön doğrulamanın (`400 ValidationProblemDetails`) tüm hatalı alanları tek seferde döndürmesi.
- **Faz 6 (Kişi 2) Yetkilendirme, Sahiplik İzolasyonu ve Negatif Regresyon Paketi (2026-12-28, dal: `feature/phase-6-authz-negative-regression`):**
  - Çalıştırılan komutlar: `dotnet format src/backend/FitTrack.sln --verify-no-changes --no-restore`, `dotnet build src/backend/FitTrack.sln --no-restore`, `dotnet list src/backend/FitTrack.sln package --vulnerable --include-transitive`, `dotnet test tests/backend/FitTrack.Tests.csproj --no-build`
  - Yerel sonuç: Toplam **`107` test çalıştırıldı, `107` başarılı, `0` başarısız** (`0` derleme uyarısı, `0` güvenlik açığı, GitHub Actions CI run `52373643580` yeşil).
  - Kapsanan yeni senaryolar (`T07`, `T08`, `T12`, `BE-04`, `BE-05`): Korunan 19 `(HTTP Metot, Rota)` çiftinin tamamında `Bearer` başlığı yokken `401 ProblemDetails` + `WWW-Authenticate: Bearer`; `Basic` şeması, bozuk JWT, imzasız `alg:none`, yanlış anahtar, yanlış `iss`/`aud`, gerçek anahtar baytlarıyla `HS384` algoritma şaşırtması ve GUID olmayan/boş `sub` claim vektörlerinin tamamının `401` ile reddi; `POST /api/exercises`, `/api/programs`, `/api/plans` ve `/api/activities` isteklerinde istemcinin gönderdiği sahte `userId`/`ownerId` alanlarının yok sayılıp yalnızca token kimliğinin kullanılması; çapraz kullanıcı (IDOR) erişim denemelerinin var olmayan GUID ile birebir aynı `404 ProblemDetails` mesajıyla maskelenmesi ve verinin değişmemesi; bozuk JSON, geçersiz sorgu tipleri, alan uzunluk sınır aşımı (`101`/`121`/`501`/`1001` karakter) ve çift plan iptali (`409`) yanıtlarında iç yığın izi (`StackTrace`/`Npgsql`) sızmaması.
- **Faz 7 (Kişi 2) Backend Güvenlik Sertleştirmesi ve CI Kalite Kapıları (2026-12-28, dal: `feature/phase-7-backend-security-ci`):**
  - Çalıştırılan komutlar: `dotnet restore src/backend/FitTrack.sln`, `dotnet list src/backend/FitTrack.sln package --vulnerable --include-transitive`, `dotnet format src/backend/FitTrack.sln --verify-no-changes --no-restore`, `dotnet build src/backend/FitTrack.sln --no-restore`, `dotnet test tests/backend/FitTrack.Tests.csproj --no-build`
  - Yerel sonuç: Toplam **`110` test çalıştırıldı, `110` başarılı, `0` başarısız** (`0` derleme uyarısı, `TreatWarningsAsErrors=true`, `NuGetAudit=true` ile `0` güvenlik açığı, GitHub Actions CI run `52374451201` yeşil).
  - Kapsanan yeni senaryolar (`OPS-02`, `BE-01`, `BE-05`): `/health` ve `/api/*` (`200`, `201`, `401`, `404`, `429`, `500`) yanıtlarında `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()` ve `Cache-Control: no-store` başlıklarının doğrulanması; `/api/auth/register` ve `/api/auth/login` uç noktalarında yapılandırılabilir sabit pencereli hız sınırlamanın (`429 Too Many Requests` `ProblemDetails`, `errorCode = "rate_limit_exceeded"`, `Retry-After`) çalışırken `/health` ve korunan diğer API rotalarını etkilememesi; `500` ve `401` hata gövdelerinde `Jwt:Secret` veya parola sızmaması.
- **Faz 8 (Kişi 2) Teslim Öncesi Dokümantasyon ve `SUBMISSION.json` Sözleşme Doğrulaması (2026-12-28, dal: `feature/phase-8-docs-submission`):**
  - Çalıştırılan komutlar: `dotnet format src/backend/FitTrack.sln --verify-no-changes --no-restore`, `dotnet build src/backend/FitTrack.sln --no-restore`, `dotnet list src/backend/FitTrack.sln package --vulnerable --include-transitive`, `dotnet test tests/backend/FitTrack.Tests.csproj --no-build`
  - Yerel sonuç: Toplam **`113` test çalıştırıldı, `113` başarılı, `0` başarısız** (`0` derleme uyarısı, `0` güvenlik açığı).
  - Kapsanan yeni senaryolar (`SubmissionAndDocsContractTests`): Zorunlu depo kök dosyalarının (`SUBMISSION.json`, `README.md`, `AGENTS.md`, `Dockerfile`, `docker-compose.yml`, `.env.example`, `.github/workflows/ci.yml`, `src/`, `tests/`) ve `.gitignore` `.env` kuralının doğrulanması; `SUBMISSION.json` dosyasının geçerli JSON olması, zorunlu alanları ve 3 ekip üyesini içermesi, `localhost`/`127.0.0.1` içermemesi; `docs/01_PRD.md`, `docs/02_ARCHITECTURE.md`, `docs/03_AI_WORKFLOW.md` ve `docs/04_TEST_REPORT.md` zorunlu başlıklarının, Mermaid diyagramlarının ve ADR kayıtlarının eksiksiz doğrulanması.



## Bilinen Kısıtlar
Harici spor cihazı, sağlık değerlendirmesi ve otomatik öneri yok. Ücretsiz host kaynakları, migration ve HTTPS erken doğrulanacak. Tarayıcı / mobil uyumluluk manuel smoke test ile kontrol edilecek.
