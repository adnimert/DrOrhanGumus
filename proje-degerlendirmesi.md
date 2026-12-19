# Dr. Orhan Gümüş: Proje Değerlendirmesi

## Kapsam ve Kaynak

Site, Dr. Orhan Gümüş'ün mevcut sitesini yenilemek üzere hazırlanmış statik bir taslaktır. Hekim biyografisi, iletişim bilgileri, uygulama başlıkları ve hekim fotoğrafları [mevcut siteden](https://www.drorhangumus.com/) alınmıştır. Tedavi metinleri kesin fayda vaatleri tekrarlanmadan genel bilgilendirme şeklinde yeniden düzenlenmiştir.

## Mevcut Yapı

- `index.html` ve `about.html`: Hekim tanıtımı, fotoğrafı ve biyografisi.
- `oneriler.html`: Beslenme, hareket, uyku, stres, bitkisel ürünler, ekinezya ve vitamin-mineral takviyeleri için kaynaklı genel bilgiler.
- `services.html`: Altı uygulama ve görüşme öncesi, değerlendirme ve sonrası adımları.
- `tedavi-hacamat.html`, `tedavi-suluk.html`, `tedavi-akupunktur.html`, `tedavi-prp.html`, `tedavi-iv.html`, `tedavi-ozon.html`: Ayrı bilgilendirme ve açılır soru-cevap sayfaları.
- `hazirlik-listesi.html`: İşaretlenebilir ve tarayıcıdan PDF olarak yazdırılabilir hazırlık listesi.
- `contact.html`: Telefon, e-posta, adres, harita araması, WhatsApp ve Instagram bağlantıları.
- `privacy.html`: Yayın öncesi hukuki inceleme gerektiren gizlilik taslağı.
- `blog.html`: Lipödem, şişkinlik ve SİBO, kan sonuçları ve ferritin/B12, yorgunluk, ağrı, metabolizma, tiroid, karaciğer ve bütüncül yaklaşım üzerine hekim incelemesi bekleyen yazılar.
- `sss.html`: Genel görüşme ve bilgilendirme soruları; uygulamaya özgü sorular ilgili tedavi sayfalarında bulunur.
- Eski örnek kitap ve ödül sayfaları dosya olarak korunmuş, gezinmeden çıkarılmıştır.
- `css/style.css` ve `js/layout.js`: Ortak tasarım, menü ve alt bilgi.

## Eski Adres Eşleşmeleri

Canlıya geçerken eski bağlantıların sunucuda kalıcı olarak yönlendirilmesi gerekir; statik dosyalar bunu kendiliğinden yapmaz.

| Eski adres | Yeni sayfa |
| --- | --- |
| `/services-2` | `tedavi-hacamat.html` |
| `/kopyası-hacamat-tedavisi` | `tedavi-suluk.html` |
| `/kopyası-sülük-tedavisi` | `tedavi-akupunktur.html` |
| `/kopyası-sülük-tedavisi-1` | `tedavi-prp.html` |
| `/kopyası-sülük-tedavisi-2` | `tedavi-iv.html` |
| `/contact-2` | `contact.html` |
| `/gizlilik-politikası` | `privacy.html` |

## İçerik Seçimi

- Öneriler: Instagram incelemesindeki beslenme, hareket, uyku, bitkiler ve takviye konuları tekrarları azaltılarak birleştirildi; genel bilgiler DSÖ, NHS ve NCCIH kaynaklarıyla desteklendi.
- Tedaviler: Mevcut beş tedavi sayfasına ozon için ayrı bir taslak eklendi; uygulamaya özel açıklamalar ve sorular bu sayfalarda tutuldu. Ozon uygulamasının güncel olarak sunulup sunulmadığı hekimle doğrulanmalıdır.
- Blog: [Lipödem](https://www.instagram.com/p/DfCjO8njtSr/), [şişkinlik](https://www.instagram.com/p/DeesA29jolF/) ve [kan değerleri](https://www.instagram.com/p/DV07U5IDbNu/) paylaşımlarındaki konular; NHS, NIDDK ve MedlinePlus kaynaklarıyla genel bilgilendirmeye dönüştürüldü.
- SSS: Genel görüşme, kişisel uygunluk ve iletişim soruları bir araya getirildi; ilgili detaylara bağlantı verilerek tekrar azaltıldı.
- Diğer sağlık başlıkları yorgunluk, migren, fibromiyalji, eklem sağlığı, insülin direnci, tiroid, karaciğer ve bütüncül yaklaşım altında toplandı. İlaç bırakma, kesin tedavi sonucu, toksin atımı, herkese aynı test aralığı ve bitkisel kür iddiaları inceleme yapılmadan kullanılmadı.

## Yeni Görsel Kaynakları

Öneriler ve blogdaki eksik görseller, [Unsplash lisansına](https://unsplash.com/license) göre ücretsiz kullanılabilen fotoğraflardan seçildi. Görseller uzaktan, uygun genişlik ve kalite parametreleriyle yüklenir; çevrimdışı görüntülenmez. Yayın öncesinde güncel lisans ve kişi/marka hakları yeniden kontrol edilmelidir.

| İçerik | Fotoğraf kaynağı |
| --- | --- |
| Stres | [Sage Friedman](https://unsplash.com/photos/woman-sitting-on-bench-over-viewing-mountain-HS5CLnQbCOc) |
| Ekinezya | [Rithya Cheng](https://unsplash.com/photos/pink-coneflowers-bloom-among-green-leaves-Q0ZM8Nd6nn0) |
| Yorgunluk | [Alexander Grey](https://unsplash.com/photos/woman-in-black-shirt-lying-on-couch-v6nyYt7lQ-Y) |
| Migren | [Vitaly Gariev](https://unsplash.com/photos/man-holding-temples-with-eyes-closed-gK_ifZrZ0oc) |
| Fibromiyalji | [Sasun Bughdaryan](https://unsplash.com/photos/woman-in-white-tank-top-and-blue-denim-shorts-sitting-on-bed-xWlsYJU4ynE) |
| Eklem sağlığı | [Towfiqu barbhuiya](https://unsplash.com/photos/person-holding-hands-of-another-person-3AsiVDsZnHg) |
| İnsülin direnci | [Jane Korsak](https://unsplash.com/photos/blood-glucose-meter-with-test-strips-BlgBBf_b_94) |
| Tiroid | [National Cancer Institute](https://unsplash.com/photos/person-sitting-while-using-laptop-computer-and-green-stethoscope-near-NFvdKIhxYlU) |
| Karaciğer testleri | [Guille B](https://unsplash.com/photos/a-group-of-orange-and-blue-tubes-sitting-on-top-of-a-blue-container-qSjkusr_QQg) |
| Bütüncül yaklaşım | [Vitaly Gariev](https://unsplash.com/photos/doctor-consulting-with-a-patient-in-an-office-MJmsLpeHPfg) |

## Yayın Öncesi

1. Hekim, bütün biyografi, iletişim, tedavi ve blog içeriklerini; hizmetlerin güncelliğini, tıbbi doğruluğunu ve mevzuata uygunluğunu onaylamalıdır.
2. Gizlilik ve çerez taslağı gerçek barındırma, üçüncü taraflar ve iletişim süreçlerine göre hukuken gözden geçirilmelidir.
3. Mevcut hekim fotoğraflarının yeniden kullanım hakları doğrulanmalı; Wix ve Unsplash üzerinden uzaktan yüklenen görseller için lisans ve yerel barındırma değerlendirilmelidir.
4. Gerçek randevu ve form hizmeti henüz yoktur. Güvenli bir servis ve gerekli KVKK süreçleri kurulmadan gönderim veya uygun saat vaat edilmemelidir.
5. Eski adreslere sunucu yönlendirmeleri, alan adı ve SEO ayarları uygulanmalıdır.
6. İstenen videolar, uzman onaylı karşılaştırmalar ve etkileşimli araçlar henüz hazırlanmadı; gerçek içerik ve tıbbi doğrulama gerektirir.
7. Instagram ve mevcut web sitesindeki farklı telefon numaralarından hangisinin güncel olduğunu hekimle doğrulayın.
8. Cloudflare Turnstile site-key/domain yapılandırması düzeltilmeli; randevu formuna yeniden eklenmeden önce canlı `pages.dev` alanında doğrulanmalıdır.