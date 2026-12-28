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
Kaynak altyapısı hazırlandığında:
```bash
dotnet format src/backend/FitTrack.sln --verify-no-changes
dotnet build src/backend/FitTrack.sln
dotnet test tests/backend/FitTrack.Tests.csproj
npm --prefix src/frontend ci
npm --prefix src/frontend run lint
npm --prefix src/frontend run build
npm --prefix src/frontend run test:ci
```
Frontend testleri tests/frontend altında bulunur; Vitest config bu dizini kapsamalı. .NET solution test projesini de içermeli; test DB ayarları README/CI'da açıklanmalı.

## Test Sonuçları
Henüz uygulama yazılmadı; test sayısı ve CI sonucu mevcut değil. Son gerçek koşu linki, tarih, geçen/kalan test sayısı ve hata düzeltmelerini teslim öncesi kaydedin.

## Bilinen Kısıtlar
Harici spor cihazı, sağlık değerlendirmesi ve otomatik öneri yok. Ücretsiz host kaynakları, migration ve HTTPS erken doğrulanacak. Tarayıcı / mobil uyumluluk manuel smoke test ile kontrol edilecek.
