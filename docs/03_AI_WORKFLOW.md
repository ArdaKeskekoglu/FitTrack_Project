# Yapay Zeka Kullanım ve Hata Günlüğü

## Kullanılan YZ Araçları
- **Antigravity** (2026-12-28, Arda Keşkekoğlu – Faz 0, dal: `feature/phase-0-prep`): Proje dokümanları ve ders ödev isterlerinin analizi, rol paylaşımının belgelere işlenmesi ve yerel ortam araç kontrolü.
- **Antigravity** (2026-12-28, Ömer Berat Kaygısız – Kişi 1, Faz 0 – Proje Hazırlığı, dal: `feature/phase-0-ui-ux-log`): **FitTrack Frontend UI/UX ve Kullanıcı Akışları** — PRD ve mimariye uygun frontend ekranlarının, kullanıcı akışlarının ve ortak bileşenlerin belirlenmesi (11 ekran grubu, navigasyon yapısı, kullanıcı akışları, Loading/Empty/Error/Success/Validation durumları, mobil/masaüstü düzeni ve ortak bileşenler). Beş maddelik düzeltme için takip promptu sonrasında tasarım PRD kapsamına uygun şekilde netleştirildi; kod değişikliği yapılmadı (Issue/PR: henüz oluşturulmadı).

Diğer ekip üyeleri kendi kullandıkları araç, tarih, amaç ve Issue/PR bilgilerini geliştirmeler ilerledikçe buraya eklemelidir.

## Başarılı Prompt Örnekleri

### 1. Frontend ekran tasarımı ve kullanıcı akışları
- **Tarih:** 2026-12-28
- **Geliştirici:** Ömer Berat Kaygısız (Kişi 1)
- **YZ aracı:** Antigravity
- **Faz:** 0 – Proje Hazırlığı
- **İlgili Issue/PR:** Henüz oluşturulmadı.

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

### Başlangıç İçin Öneri Promptları (Henüz Kullanılmadı)
Aşağıdakiler başlangıç için öneri, henüz kullanılmış prompt veya elde edilmiş sonuç değildir. Gerçekleştiğinde sonuç ve PR bağlantısı ekleyin.
1. US-03 için Program oluşturma API'sini mimariye uygun geliştir; boş isim, bilinmeyen egzersiz ve sahiplik için test yaz.
2. Egzersiz arama ekranını mevcut API'ye bağla ve yükleniyor/boş/hata durumlarını test et.
3. Planlı aktivite kayıtlarında tekil plan ilişkisi ve transaction ile çift kayıt oluşmasını engelle; entegrasyon testi yaz.

## YZ Hataları ve İnsan Müdahalesi
En az bir gerçek olay kaydedilmelidir.

### 1. İlk frontend tasarım çıktısındaki belirsizlik ve belge dışı varsayımlar
- **Tarih / kişi / araç:** 2026-12-28 / Ömer Berat Kaygısız / Antigravity
- **İlgili Issue ve PR:** Henüz oluşturulmadı.
- **Prompt ve YZ çıktısının özeti:** Frontend ekranları ve kullanıcı akışları için yukarıdaki prompt kullanıldı. İlk çıktı mobil navigasyonda tüm MVP ekranlarına erişimi kesinleştirmedi; program işlemlerinde "Sil / Arşivle" ifadelerini birlikte kullandı; belgelerde tanımlanmayan parola ve DTO ayrıntıları hakkında varsayımlar içerdi; kayıt sonrası token davranışı için kesinleşmemiş alternatifler sundu ve bazı ekran ayrıntılarını PRD kapsamının ötesinde genişletti.
- **Hatanın tespiti ve kanıtı:** İlk çıktı PRD ve mimari belgeleriyle karşılaştırılarak incelendi. Beş konu takip promptunda açıkça belirtilerek düzeltilmesi istendi. İlk çıktı ve düzeltilmiş çıktı bu çalışma kaydının dayanağıdır.
- **İnsan müdahalesi veya düzeltme:** İlk çıktıyı PRD ve mimari belgeleriyle karşılaştırdım. Mobil navigasyonda tüm MVP ekranlarına erişimin açıkça tanımlanmadığını, program işlemlerinde "Sil / Arşivle" ifadelerinin birlikte kullanıldığını ve belgelerde bulunmayan parola ve DTO kuralları hakkında varsayımlar yapıldığını gördüm. Ayrıca kayıt sonrası token davranışının backend ekibiyle netleştirilmesi gerektiğini ve bazı ekran ayrıntılarının MVP kapsamını genişletebileceğini belirledim. Bu beş konuyu takip promptuyla Antigravity'ye ilettim. Gelen düzeltilmiş çıktıda mobil navigasyon ve arşivleme adlandırması netleştirildi; belgelerde tanımlanmayan kuralların backend ekibine bırakılması ve PRD kapsamına bağlı kalınması sağlandı.
- **Tekrar testi ve gerçek sonuç:** Düzeltilmiş çıktı beş maddeye göre yeniden incelendi ve istenen netleştirmeleri içerdiği görüldü. Kod yazılmadığı için otomatik test çalıştırılmadı.
