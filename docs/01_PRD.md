# Ürün Gereksinim Dokümanı (PRD)

## Problem
Spor aktiviteleri farklı notlar ve takvimlerde dağınık halde tutulduğunda, programları düzenlemek ve geçmiş kayıtları bulmak zorlaşır. FitTrack kişisel program ve aktivite günlüğünü tek bir web uygulamasında birleştirir.

## Hedef Kitle
Kendi spor aktivitelerini düzenlemek ve geçmişini takip etmek isteyen kullanıcılar. MVP'de tek kullanıcı rolü vardır; yönetici paneli zorunlu değildir.

## Kullanıcı Hikayeleri
| ID | Hikâye | Kabul ölçütü |
|---|---|---|
| US-01 | Kullanıcı olarak hesap açıp giriş yapmak istiyorum. | Geçerli bilgilerle giriş yapılır; tekrarlanan e-posta ve yanlış parola reddedilir. |
| US-02 | Egzersiz kütüphanesini aramak istiyorum. | İsim/kategori ile filtre çalışır; boş sonuç anlaşılır gösterilir. |
| US-03 | Kendi programımı oluşturmak istiyorum. | İsim ve en az bir geçerli egzersiz ile program oluşturulur; boş isim ve bilinmeyen egzersiz reddedilir. |
| US-04 | Programımı düzenlemek veya silmek istiyorum. | Yalnızca sahibi değiştirebilir; geçmiş kayıtlar korunur. |
| US-05 | Programımı takvimde bir tarihe yerleştirmek istiyorum. | Tarih ve program doğrulanır; plan listelenir ve iptal edilebilir. |
| US-06 | Gerçekleşen aktivitemi kaydetmek istiyorum. | Tarih, seçilen egzersizler ve isteğe bağlı notlar saklanır; set/tekrar gibi kullanıcı girdileri geçerli olmalıdır. |
| US-07 | Geçmiş aktivitelerimi görmek istiyorum. | Tarih aralığına göre yalnızca kendi kayıtlarım listelenir; düzenleme/silme mümkündür. |
| US-08 | Ana ekranda programlarımı ve geçmişimi görmek istiyorum. | Takvim, son aktiviteler, kategori dağılımı ve kayıt adetleri doğru gösterilir. |

## MVP Kapsamı
| Modül | İşlevler |
|---|---|
| M01 Kullanıcı yönetimi | Kayıt, giriş, çıkış, profil adı düzenleme |
| M02 Dashboard | Kayıtlı programlar, son aktiviteler, haftalık takvim |
| M03 Egzersiz kütüphanesi | Başlangıç verileri, arama, kategori filtresi, kişisel egzersiz ekleme |
| M04 Program yönetimi | Oluşturma, listeleme, güncelleme, silme ve egzersiz sıralaması |
| M05 Aktivite kayıtları | Programlı veya bağımsız kayıt, tarih, tamamlanan egzersiz, isteğe bağlı set/tekrar ve not |
| M06 Takvim ve geçmiş | Plan ekle/iptal et, tarih filtresi, geçmiş kayıt düzenleme/silme |
| M07 İstatistikler | Kayıt adetleri, aktivite kategorisi dağılımı, tarih aralığı seçimi |

Ana demo akışı: giriş → egzersiz ara → program oluştur → takvime ekle → aktivite kaydet → geçmiş ve rapor → geçersiz program/hatalı erişim senaryosu.

## Kapsam Dışı
YZ/ML modeli, ücretli API, sağlık tavsiyesi, kalori veya kilo takibi, vücut analizi, otomatik antrenman önerisi, günlük hedef baskısı, akıllı saat, mobil native uygulama, ödeme, sosyal özellikler ve push bildirimleri. Yönetici paneli yalnızca tüm MVP ve zorunlu ödev gereksinimleri tamamlanırsa değerlendirilebilir.

## İş Kuralları
- Tüm kişisel program, plan, günlük ve istatistik işlemleri oturum sahibine aittir.
- Program adı 1–100 karakter, egzersiz listesi boş olamaz; aynı egzersiz programda tekrarlanamaz.
- Kategori ve egzersiz ID'leri var olmalı; özel egzersiz yalnızca sahibi tarafından kullanılabilir.
- Gerçekleşen aktivite tarihi gelecekte olamaz; plan tarihi gelecekte olabilir.
- Set/tekrar girildiyse pozitif tam sayı olmalı; boş bırakılabilir. Bu alanlar hedef ya da tavsiye değildir.
- Program silme soft-delete ile gerçekleştirilir; bağlı gelecek planları önce iptal etme gerekir (409). Geçmiş kayıtların snapshot verileri korunur.
- Plan iptal ve tamamlanma durumları açıkça ayrılır. Aynı plan için çift aktivite kaydı 409 ile reddedilir.
- Hatalar kullanıcıya anlaşılır gösterilir. 400 doğrulama, 401 giriş yok, 404 bulunmayan/başkasına ait kayıt, 409 çakışma.
