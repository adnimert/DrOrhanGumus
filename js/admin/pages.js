// Panelde düzenlenebilen sayfalar. `source` verilen sayfalarda alanlar, sayfanın HTML'indeki
// data-cms işaretlerinden okunur. `schema` verilenlerde alanlar burada tanımlıdır.
const ADMIN_PAGES = {
    home: {
        label: 'Ana sayfa',
        source: '../index.html',
        preview: '../index.html',
        slots: [{ key: 'home.hero', title: 'Hero fotoğrafları', description: 'Bir fotoğraf varsa sabit görünür. İki veya daha fazla fotoğraf varsa 30 saniyede bir sağdan sola kayarak değişir. Sıra, listedeki sıradır.' }]
    },
    about: { label: 'Hakkımda', source: '../about.html', preview: '../about.html' },
    contact: { label: 'İletişim', source: '../contact.html', preview: '../contact.html' },
    general: {
        label: 'Genel ayarlar',
        preview: '../index.html',
        schema: [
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
