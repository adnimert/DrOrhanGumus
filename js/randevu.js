const form = document.querySelector('[data-appointment-form]');
const errorBox = document.querySelector('[data-form-error]');
const successBox = document.querySelector('[data-form-success]');
const submitButton = form.querySelector('button[type=submit]');
const whatsappButton = form.querySelector('[data-whatsapp]');
const turnstileHost = form.querySelector('[data-turnstile]');

// Gizlilik metni değiştiğinde artırın; her talepte kabul edilen sürüm saklanır.
const CONSENT_VERSION = 'v1';
// Cloudflare Turnstile etkinleştirildiğinde site anahtarı buraya yazılır (boşsa kapalı).
const TURNSTILE_SITE_KEY = '0x4AAAAAAGxdiVAYGtGz-S7W';
const ENDPOINT = '/.netlify/functions/appointment';

const defaultWhatsappNumber = '905441878780';
const currentWhatsappNumber = () => String(window.cmsContent?.['site.whatsapp'] ?? defaultWhatsappNumber).replace(/\D/g, '');

const ERRORS = {
    rate: 'Kısa süre önce bir talep gönderdiniz. Lütfen biraz bekleyin veya WhatsApp ile yazın.',
    captcha: 'Doğrulama tamamlanamadı. Lütfen tekrar deneyin.',
    default: 'Talebiniz gönderilemedi. Lütfen daha sonra tekrar deneyin veya WhatsApp ile yazın.'
};

let turnstileToken = '';

function showError(text) {
    successBox.hidden = true;
    errorBox.textContent = text;
    errorBox.hidden = false;
    errorBox.scrollIntoView({ block: 'center' });
}

function readForm() {
    const data = new FormData(form);
    const value = {
        name: data.get('ad').trim(),
        phone: data.get('telefon').trim(),
        topic: data.get('konu'),
        preferredTime: data.get('tercih').trim(),
        note: data.get('not').trim()
    };
    const missing = [];
    if (!value.name) missing.push('ad soyad');
    if (!/^[+\d][\d\s()-]{9,}$/.test(value.phone)) missing.push('geçerli bir telefon');
    if (!value.topic) missing.push('görüşme konusu');
    if (!data.get('kvkk')) missing.push('gizlilik onayı');
    if (missing.length) {
        showError(`Lütfen şunları tamamlayın: ${missing.join(', ')}.`);
        return null;
    }
    errorBox.hidden = true;
    return { ...value, website: data.get('website') };
}

form.addEventListener('submit', async event => {
    event.preventDefault();
    const value = readForm();
    if (!value) return;
    if (TURNSTILE_SITE_KEY && !turnstileToken) return showError(ERRORS.captcha);

    submitButton.disabled = true;
    try {
        const response = await fetch(ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...value, consent: true, consentVersion: CONSENT_VERSION, turnstile: turnstileToken })
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.ok) {
            if (window.turnstile) window.turnstile.reset();
            turnstileToken = '';
            return showError(ERRORS[result.error] ?? ERRORS.default);
        }
        form.reset();
        successBox.hidden = false;
        successBox.scrollIntoView({ block: 'center' });
    } catch {
        showError(ERRORS.default);
    } finally {
        submitButton.disabled = false;
    }
});

whatsappButton.addEventListener('click', () => {
    const value = readForm();
    if (!value) return;
    const lines = ['Merhaba, randevu talebim var.', `Ad soyad: ${value.name}`, `Telefon: ${value.phone}`, `Konu: ${value.topic}`];
    if (value.preferredTime) lines.push(`Tercih edilen zaman: ${value.preferredTime}`);
    if (value.note) lines.push(`Not: ${value.note}`);
    window.open(`https://wa.me/${currentWhatsappNumber()}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener');
});

if (TURNSTILE_SITE_KEY) {
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.onload = () => window.turnstile.render(turnstileHost, {
        sitekey: TURNSTILE_SITE_KEY,
        callback: token => { turnstileToken = token; },
        'expired-callback': () => { turnstileToken = ''; }
    });
    document.head.append(script);
}
