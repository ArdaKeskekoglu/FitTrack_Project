# Yapay Zekâ Kodlama Asistanı Kuralları
1. Önce README ve docs/01–07 dosyalarını oku; kapsamı genişletme. Kullanıcı onayı olmadan yeni modül veya framework ekleme.
2. Tüm uygulama kaynakları src/ altında, otomatik testler tests/ altında olmalı.
3. Faz ve GitHub Issue kabul ölçütlerine göre küçük değişiklikler yap. feature/... dalı ve PR kullan; main'e doğrudan geliştirme commit'i atma.
4. API sözleşmesine ve sahiplik kontrolüne uy. Kullanıcının kimliğini token'dan al; istemcinin gönderdiği userId'ye güvenme. Parolaları Identity ile hashle; gizli değerleri loglama veya repoya yazma.
5. Kullanıcı verilerinin birbirine karışmamasını, giriş doğrulamasını ve anlaşılır hata yanıtlarını garanti altına al. İzinsiz gerçek kişisel veri ve gerçek hesap kullanma.
6. Egzersiz ve aktivite kayıtları kullanıcı tarafından girilir; sağlık, kilo, kalori, estetik hedef, otomatik egzersiz tavsiyesi veya baskı yaratıcı seri/puan özellikleri ekleme.
7. Her özellik için anlamlı test yaz. CI gerçek lint, build ve test komutları çalıştırmalı; hataları gizleme, testleri devre dışı bırakma.
8. Yapılan değişikliklerde README/API belgelerini güncelle. Varsayımlar, riskler, çalıştırılan komutlar ve doğrulanmayan noktaları açıkça belirt.
9. Gerçek prompt ve hataları docs/03_AI_WORKFLOW.md'ye kaydet. Olmayan test sonucu, commit, canlı bağlantı veya yapay zekâ hatası uydurma.
10. .env, token, şifre, gerçek kullanıcı verisi ve öğrenci numarasını paylaşmadan önce gizlilik ve ödev gereksinimlerini kontrol et.
11. Başlangıçta yalnızca seçilen fazı uygula; sonraki fazlara kendiliğinden geçme. Faz sonunda değişiklik, test ve kalan işleri özetle.
