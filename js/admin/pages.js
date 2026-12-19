// Panelde düzenlenebilen sayfalar. `source` verilen sayfalarda alanlar, sayfanın HTML'indeki
// data-cms işaretlerinden okunur. `schema` verilenlerde alanlar burada tanımlıdır.
const ADMIN_PAGES = {
    home: {
        label: 'Ana sayfa',
        source: '../index.html',
        preview: '../index.html',
        slots: [
            { key: 'home.hero', title: 'Hero fotoğrafları', interval: true, description: 'Bir fotoğraf varsa sabit görünür. İki veya daha fazla fotoğraf varsa aşağıdaki sürede bir sağdan sola kayarak değişir; ok tuşları ve mobilde kaydırma da çalışır. Sıra, listedeki sıradır.' },
            { key: 'home.about', title: 'Hekimi tanıyın fotoğrafı', single: true, description: 'Yalnızca listedeki ilk etkin fotoğraf gösterilir; yoksa sayfadaki varsayılan fotoğraf görünür.' }
        ]
    },
    about: {
        label: 'Hakkımda',
        source: '../about.html',
        preview: '../about.html',
        slots: [{ key: 'about.portrait', title: 'Portre fotoğrafı', single: true, description: 'Yalnızca listedeki ilk etkin fotoğraf gösterilir; yoksa sayfadaki varsayılan fotoğraf görünür.' }]
    },
    awards: { label: 'Ödüller', source: '../awards.html', preview: '../awards.html' },
    books: { label: 'Kitaplar', source: '../books.html', preview: '../books.html' },
    hazirlik: { label: 'Görüşme hazırlığı', source: '../hazirlik-listesi.html', preview: '../hazirlik-listesi.html' },
    contact: {
        label: 'İletişim',
        source: '../contact.html',
        preview: '../contact.html',
        slots: [{ key: 'contact.photo', title: 'Sayfa fotoğrafı', single: true, description: 'Yalnızca listedeki ilk etkin fotoğraf gösterilir; yoksa sayfadaki varsayılan fotoğraf görünür.' }]
    },
    services: { label: 'Tedaviler', source: '../services.html', preview: '../services.html' },
    'tedavi-hacamat': {
        label: 'Hacamat',
        source: '../tedavi-hacamat.html',
        preview: '../tedavi-hacamat.html',
        slots: [
            { key: 'tedavi.hacamat.clinic', title: 'Klinik hazırlık görseli', single: true, description: 'Hacamatın “1. Hacamat nedir?” bölümündeki klinik hazırlık görselini yönetin.' },
            { key: 'tedavi.hacamat.cups', title: 'Kupa setleri görseli', single: true, description: 'Kuru kupa, sıcak kupa ve hacamat farklarının altında gösterilen görseli yönetin.' }
        ]
    },
    'tedavi-suluk': { label: 'Sülük tedavisi', source: '../tedavi-suluk.html', preview: '../tedavi-suluk.html' },
    'tedavi-akupunktur': { label: 'Akupunktur', source: '../tedavi-akupunktur.html', preview: '../tedavi-akupunktur.html' },
    'tedavi-prp': { label: 'PRP', source: '../tedavi-prp.html', preview: '../tedavi-prp.html' },
    'tedavi-iv': { label: 'IV terapiler', source: '../tedavi-iv.html', preview: '../tedavi-iv.html' },
    'tedavi-ozon': { label: 'Ozon uygulamaları', source: '../tedavi-ozon.html', preview: '../tedavi-ozon.html' },
    sss: { label: 'Sık sorulan sorular', source: '../sss.html', preview: '../sss.html' },
    testler: { label: 'Testler', source: '../testler.html', preview: '../testler.html' },
    privacy: { label: 'Gizlilik ve çerezler', source: '../privacy.html', preview: '../privacy.html' },
    general: {
        label: 'Genel ayarlar',
        preview: '../index.html',
        schema: [
            {
                title: 'Üst menü',
                fields: [
                    {
                        kind: 'list',
                        key: 'cms.menu',
                        label: 'Menü öğeleri',
                        itemLabel: 'Menü öğesi',
                        fields: [
                            { name: 'label', label: 'Menü yazısı', kind: 'text' },
                            { name: 'url', label: 'Sayfa adresi', kind: 'url' }
                        ],
                        default: [
                            { label: 'Ana Sayfa', url: 'index.html' },
                            { label: 'Hakkımda', url: 'about.html' },
                            { label: 'Öneriler', url: 'oneriler.html' },
                            { label: 'Tedaviler', url: 'services.html' },
                            { label: 'Testler', url: 'testler.html' },
                            { label: 'Yayınlarım', url: 'yayinlarim.html' },
                            { label: 'Blog', url: 'blog.html' },
                            { label: 'SSS', url: 'sss.html' },
                            { label: 'İletişim', url: 'contact.html' }
                        ]
                    }
                ]
            },
            {
                title: 'Header ve sticky menü',
                fields: [
                    { kind: 'text', key: 'layout.header-height', label: 'Desktop menü yüksekliği (px)', default: '72' },
                    { kind: 'text', key: 'layout.mobile-header-height', label: 'Mobil menü yüksekliği (px)', default: '64' },
                    { kind: 'text', key: 'layout.sticky-top', label: 'Sticky üst mesafe (px)', default: '10' },
                    { kind: 'text', key: 'layout.mobile-side-margin', label: 'Mobil menü yan boşluğu (px)', default: '12' },
                    { kind: 'text', key: 'layout.hotspot-height', label: 'Fare açılma alanı yüksekliği (px)', default: '92' },
                    { kind: 'text', key: 'layout.hide-after-scroll', label: 'Menüyü gizleme kaydırma eşiği (px)', default: '140' },
                    { kind: 'text', key: 'layout.auto-reveal-idle-seconds', label: 'Otomatik açılma bekleme süresi (saniye)', default: '3' },
                    { kind: 'text', key: 'layout.auto-reveal-duration-seconds', label: 'Otomatik açılma animasyon süresi (saniye)', default: '2' }
                ]
            },
            {
                title: 'İletişim bilgileri',
                fields: [
                    { kind: 'text', key: 'site.phone', label: 'Telefon', default: '+90 (544) 187 87 80' },
                    { kind: 'text', key: 'site.email', label: 'E-posta', default: 'tabip.orhangumus@gmail.com' },
                    { kind: 'text', key: 'site.whatsapp', label: 'WhatsApp numarası (ülke koduyla, yalnızca rakam)', default: '905441878780' },
                    { kind: 'paragraphs', key: 'site.whatsapp.message', label: 'WhatsApp hazır mesajı', default: 'Merhaba, web siteniz üzerinden randevu hakkında bilgi almak istiyorum.' }
                ]
            },
            {
                title: 'Üst bar ve alt bilgi',
                fields: [
                    { kind: 'text', key: 'site.topbar', label: 'Üst bar yazısı', default: 'SAĞLIK & İYİ YAŞAM' },
                    { kind: 'text', key: 'site.footer.tagline', label: 'Alt bilgi tanıtım cümlesi', default: 'Sağlığa ve iyi yaşama bütüncül bir bakış.' },
                    { kind: 'text', key: 'site.footer.bottom', label: 'Alt çizgi notu', default: 'Sağlıkla kalın.' }
                ]
            }
        ]
    }
};
