# Üç Ana Görev – Ekip İş Bölümü
Ekip rol dağılımı (Faz 0'da onaylandı):
- **Kişi 1:** Ömer Berat Kaygısız
- **Kişi 2:** Yusuf Arda Kaya
- **Kişi 3:** Arda Keşkekoğlu

## Kişi 1 (Ömer Berat Kaygısız) – Frontend, kullanıcı deneyimi ve entegrasyon
- React + TypeScript + Tailwind mobil uyumlu sayfa iskeleti; navigasyon, form doğrulaması, loading/empty/error durumları.
- Giriş/profil, dashboard, egzersiz kütüphanesi, program oluşturma, takvim, aktivite kaydı ve geçmiş ekranları.
- Kişi 2 ve 3 ile API DTO sözleşmeleri; önce mock, sonra gerçek API entegrasyonu.
- Vitest ve Testing Library testleri, ESLint, responsive smoke test.
- README kullanıcı akışı ve ekran kaydı taslağına katkı.
- Teslim: tüm MVP ekranları, API entegrasyonu, frontend testleri ve lint/build.
- Örnek Issue: UI-01 temel layout; UI-02 auth; UI-03 program/kütüphane; UI-04 takvim/aktivite; UI-05 dashboard; UI-06 test.

## Kişi 2 (Yusuf Arda Kaya) – Backend çekirdeği, kimlik ve program yönetimi
- ASP.NET Core solution, ortak DTO/ProblemDetails, dependency injection, Identity/JWT ve sahiplik güvenlik altyapısı.
- Auth, profil, program CRUD ve program-egzersiz kuralları; arşivleme ve erişim kontrolü.
- Kişi 3 ile ortak EF Core model/migration sözleşmesi; auth ve program entity/service/controller'ları.
- xUnit birim ve entegrasyon testleri (auth, program, yetki, hata durumları).
- API özeti, ADR ve AGENTS.md bakımına liderlik.
- Teslim: auth ve program API'leri, ortak backend iskeleti, güvenlik ve ilgili testler.
- Örnek Issue: BE-01 API; BE-02 auth; BE-03 program; BE-04 sahiplik; BE-05 test.

## Kişi 3 (Arda Keşkekoğlu) – Veritabanı, aktivite/takvim, raporlama ve DevOps
- PostgreSQL/EF Core ortak veri modeli ve migration sorumlusu; DB seed ve kategori/egzersiz kütüphanesi.
- Plan/takvim, gerçekleşen aktivite ve istatistik API'leri; işlem bütünlüğü, çift kayıt önleme, geçmiş snapshot.
- İlgili xUnit birim ve PostgreSQL entegrasyon testleri.
- Docker, /health, temel hata loglama, GitHub Actions ve canlıya alma teknik liderliği (diğer kişiler yardımcı olur).
- Teslim: DB/migration, aktivite/rapor API'leri, entegrasyon testleri, CI ve canlı deployment.
- Örnek Issue: DB-01 model/migration; BE-06 egzersiz; BE-07 plan; BE-08 aktivite; BE-09 rapor; OPS-01 Docker/health; OPS-02 CI/deploy.

## Ortak çalışma
- Her kişi kendi modülü için PR, test ve gerçek prompt/hata kayıtlarını tutar.
- Kişi 1 frontend CI kısmını, Kişi 2 backend CI kısmını, Kişi 3 bütün pipeline ve deployment entegrasyonunu yürütür.
- Her PR en az bir diğer ekip üyesi tarafından incelenir; CI başarılı olmadan merge edilmez.
- Gereksinim ve diyagramları birlikte gözden geçirin. Kişi 3 migration'ları koordine eder; aynı anda birbirinden bağımsız migration üretmeyin.
- Kişi 3'ün DevOps yükü artarsa Kişi 1 ve 2 ayrı Issue alır. Test, dokümantasyon ve demo hazırlıkları sona bırakılmaz.
- Ekip üyelerinin her biri gerçek katkı sağlayacak; commit geçmişi zamana yayılacak.
