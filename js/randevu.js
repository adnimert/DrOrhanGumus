const form = document.querySelector('[data-appointment-form]');
const errorBox = document.querySelector('[data-form-error]');
const defaultWhatsappNumber = '905441878780';
const currentWhatsappNumber = () => String(window.cmsContent?.['site.whatsapp'] ?? defaultWhatsappNumber).replace(/\D/g, '');

form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    const name = data.get('ad').trim();
    const phone = data.get('telefon').trim();
    const missing = [];
    if (!name) missing.push('ad soyad');
    if (!/^[+\d][\d\s()-]{9,}$/.test(phone)) missing.push('geçerli bir telefon');
    if (!data.get('konu')) missing.push('görüşme konusu');
    if (!data.get('kvkk')) missing.push('gizlilik onayı');
    if (missing.length) {
        errorBox.textContent = `Lütfen şunları tamamlayın: ${missing.join(', ')}.`;
        errorBox.hidden = false;
        errorBox.scrollIntoView({ block: 'center' });
        return;
    }
    errorBox.hidden = true;
    const lines = ['Merhaba, randevu talebim var.', `Ad soyad: ${name}`, `Telefon: ${phone}`, `Konu: ${data.get('konu')}`];
    if (data.get('tercih').trim()) lines.push(`Tercih edilen zaman: ${data.get('tercih').trim()}`);
    if (data.get('not').trim()) lines.push(`Not: ${data.get('not').trim()}`);
    window.open(`https://wa.me/${currentWhatsappNumber()}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener');
});
