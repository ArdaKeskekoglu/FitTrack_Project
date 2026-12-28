# Hocanın Şartları ve Teslim Kontrolü
Kaynak: YZ_Destekli_Yazilim_Gelistirme_Proje_Odevi(2).ipynb. Konu/teknoloji serbest, ekip 3–5, süre 4–5 hafta, YZ geliştirme aracı aktif kullanım zorunlu. Son teslim tarihi ve yöntemi duyurulacak. Notebook'ta bahsi geçen Bölüm 8 JSON doğrulayıcısı bulunmuyor.
- [ ] Public GitHub repo, feature branch, PR ve düzenli gerçek commit geçmişi.
- [ ] GitHub Issues/Projects görev dağılımı; üç ekip üyesinin katkısı.
- [ ] Zorunlu kök dosyaları ve docs/01–04 başlıkları eksiksiz.
- [ ] Mermaid mimari ve ERD, en az iki ADR.
- [ ] 2–3 gerçek başarılı prompt ve en az bir gerçek YZ hatası/düzeltmesi.
- [ ] Anlamlı otomatik unit ve entegrasyon testleri, linter.
- [ ] Docker veya Compose ile tek komut çalıştırma.
- [ ] Her push ve PR'da çalışan gerçek CI; son koşu yeşil.
- [ ] Gizli bilgi yok, .env.example var, .env gitignore içinde.
- [ ] /health ve temel hata loglama.
- [ ] Canlı uygulama başka bilgisayardan HTTPS üzerinden açılır; demo verileri var.
- [ ] 3–5 dakikalık liste dışı veya herkese açık YouTube videosu.
- [ ] SUBMISSION.json gerçek linkler ve video zaman damgalarıyla tamamlandı.
- [ ] repo_bundle.txt ve git_history.txt dolu ve gizli bilgi içermiyor.
- [ ] Ekip adına tek kişi EkipAdi_Teslim.zip dosyasını teslim eder.

## 100 puan
25: Süreç/mimari/YZ; 25: kod/Git; 25: test/Docker/CI; 25: canlı ürün/demo.

## Demo planı (öneri, gerçek zaman damgaları son videodan yazılır)
- 00:00–00:20: canlı URL, ürün.
- 00:20–01:25: giriş, egzersiz listesi ve program oluşturma.
- 01:25–02:25: plan ve aktivite kaydı, geçmiş/istatistik.
- 02:25–02:50: boş program adı veya çift plan tamamlama hatası.
- 02:50–03:25: başarılı CI ve /health.
- 03:25–04:10: repo dizini, YZ kodlama aracı ve gerçek geliştirme örneği.
Kamera zorunlu değil. Test hesabı ve sentetik veriler kullanın; gerçek öğrenci numarası veya şifreyi videoda göstermeyin.

## Teslim paketleme
```bash
npx repomix --output repo_bundle.txt
git log --pretty=format:"%h | %ad | %an | %s" --date=short --stat > git_history.txt
```
Kontrol edin: bundle'da kaynak kod, Docker, CI ve docs/01–04 var; .env, token ve gerçek kişisel veriler yok.
SUBMISSION.json dosyasında öğretmenin istediği tüm alanlar doldurulmalı. Public repo ile öğrenci numarasının paylaşılması konusunda hocadan doğrulama alın; mümkünse gerçek numaraları yalnızca öğretmene teslim edilen kopyada saklayın. Öğrenci numaraları ve GitHub kullanıcı adları bilinmediğinden şablonda boş bırakıldı.
```text
EkipAdi_Teslim.zip
├── SUBMISSION.json
├── repo_bundle.txt
└── git_history.txt
```
