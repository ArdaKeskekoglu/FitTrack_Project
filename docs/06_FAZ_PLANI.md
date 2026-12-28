# Faz Planı – 5 Hafta
Her faz için GitHub Issue, feature branch, PR, kabul ölçütü, test ve gerçek durum kaydı gerekir. Faz geçişi ekip onayıyla yapılır.

| Faz | Hafta | Kişi 1 | Kişi 2 | Kişi 3 | Çıkış kriteri |
|---|---|---|---|---|---|
| 0 – Proje hazırlığı | 1 | UI akışları | ADR ve API | ERD, GitHub, host ön kontrol | Rol seçimi, Issues, PRD/mimari onayı |
| 1 – İskelet | 1 | React, test, lint | Solution, API hata yapısı | PostgreSQL, Docker/CI başlangıç | İlk çalışan web ve /health, CI gerçek komutlar |
| 2 – Kimlik | 2 | Kayıt ve giriş ekranı | Identity/JWT/profil | Identity migration, test DB | Uçtan uca giriş, negatif test |
| 3 – Kütüphane | 2 | Arama ve filtre | Ortak erişim sözleşmesi | Egzersiz API, seed | Liste/filtre/özel egzersiz |
| 4 – Programlar | 3 | Program ekranları | Program CRUD + sahiplik | Migration desteği | Program akışı/testler |
| 5 – Plan ve kayıt | 3–4 | Takvim ve kayıt formu | API review ve test desteği | Plan/aktivite API ve transaction | Çift kayıt testi, geçmiş korunur |
| 6 – Rapor ve entegrasyon | 4 | Dashboard, geçmiş, responsive | Yetki/negatif regresyon | İstatistik ve DB testleri | Ana demo akışı tamam |
| 7 – Kalite ve canlı | 5 | UI smoke test ve frontend CI | Backend CI ve güvenlik | Docker/health/deployment | Yeşil CI, dışarıdan HTTPS ve /health |
| 8 – Teslim | 5 | Video/ekran kaydı | Doküman ve SUBMISSION | Bundle ve git geçmişi | 3–5 dk video ve tek ZIP |

## Bağımlılıklar
Faz 1 tamamlanmadan ana modüllere geçilmez. Faz 2 ve 3 paralel ilerleyebilir; API sözleşmeleri önceden netleştirilir. Faz 4, kütüphane ve kimliğe; Faz 5 programa; Faz 6 aktivite kayıtlarına dayanır. Canlı platform ve DB uygunluğu hafta 1'de denenir; son haftaya bırakılmaz.
