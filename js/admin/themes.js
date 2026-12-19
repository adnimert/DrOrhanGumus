const FIELDS = [
    { group: 'Ana renkler', items: [
        { key: 'ink', label: 'Ana koyu', hint: 'Başlıklar, güven bandı, iletişim bandı', def: '#2E473E' },
        { key: 'gold', label: 'Vurgu', hint: 'Düğmeler, çerçeveler, odak halkası', def: '#945E3C' },
        { key: 'gold-dark', label: 'Vurgu koyu', hint: 'Üzerine gelince ve bağlantılar', def: '#7A4C2F' },
        { key: 'muted', label: 'Yazı grisi', hint: 'Açıklama metinleri', def: '#52605A' }
    ] },
    { group: 'Zemin ve yüzeyler', items: [
        { key: 'paper', label: 'Sayfa zemini', hint: 'Sayfa arka planı', def: '#F5F2EB' },
        { key: 'soft', label: 'Yumuşak zemin', hint: 'Bölüm arka planları', def: '#EBE6DA' },
        { key: 'card', label: 'Kart zemini', hint: 'Kartlar, form alanları, menü çubuğu', def: '#FBF9F4' },
        { key: 'white', label: 'Beyaz yüzey', hint: 'Başlık alanı, kutular, koyu üstündeki yazılar', def: '#FFFFFF' },
        { key: 'soft-bg', label: 'Hafif zemin', hint: 'Üst bar, alt bilgi, sayfa başlığı', def: '#F7F7F5' }
    ] },
    { group: 'Çizgiler ve ayrıntılar', items: [
        { key: 'line', label: 'Çizgi', hint: 'Kenarlıklar ve ayırıcılar', def: '#DCD5C5' },
        { key: 'field-line', label: 'Form kenarlığı', hint: 'Giriş alanlarının çerçevesi', def: '#8A948F' },
        { key: 'accent-light', label: 'Açık vurgu', hint: 'Koyu zemin üzerindeki yazılar', def: '#E8D5BF' },
        { key: 'deep', label: 'Ana görsel koyu tonu', hint: 'Ana görsel ve slider kaplaması', def: '#20322B' },
        { key: 'danger', label: 'Hata', hint: 'Form hata mesajları', def: '#9B3D2F' }
    ] }
];
const ALL = FIELDS.flatMap(g => g.items);
const DEFAULTS = Object.fromEntries(ALL.map(f => [f.key, f.def]));

const PRESETS = [
    { name: 'Lacivert & Altın', colors: { ink: '#1F2F4A', muted: '#4F5B6E', gold: '#94691F', 'gold-dark': '#765316', paper: '#F4F1EA', soft: '#E8E4D8', card: '#FBFAF6', line: '#D9D4C3', white: '#FFFFFF', 'soft-bg': '#F6F6F3', 'accent-light': '#EBD9A8', deep: '#16233A', 'field-line': '#8791A0', danger: '#9B3D2F' } },
    { name: 'Bordo & Krem', colors: { ink: '#3B1F2B', muted: '#5E4B53', gold: '#8C2F3E', 'gold-dark': '#6E2431', paper: '#F8F1EA', soft: '#EFE3D8', card: '#FDF9F5', line: '#E0D2C4', white: '#FFFFFF', 'soft-bg': '#FAF6F1', 'accent-light': '#F0D6C8', deep: '#2C1520', 'field-line': '#9A8890', danger: '#A3281F' } },
    { name: 'Kömür & Bakır', colors: { ink: '#262B2E', muted: '#565D61', gold: '#A0522D', 'gold-dark': '#7F3F22', paper: '#F3F1EE', soft: '#E7E3DE', card: '#FAF9F7', line: '#D8D3CC', white: '#FFFFFF', 'soft-bg': '#F6F5F3', 'accent-light': '#EBCFBA', deep: '#1B1F21', 'field-line': '#8B9094', danger: '#9B3D2F' } }
];

const HEX = /^#[0-9a-fA-F]{6}$/;
const message = document.querySelector('[data-message]');
const fieldsHost = document.querySelector('[data-fields]');
const presetsHost = document.querySelector('[data-presets]');
const contrastHost = document.querySelector('[data-contrast]');
const frame = document.querySelector('[data-frame]');
const frameWrap = document.querySelector('[data-frame-wrap]');
const rows = {};
let saved = {};
let work = {};
let mode = 'desktop';

function setMessage(text, kind) {
    message.className = 'message' + (kind ? ' ' + kind : '');
    message.textContent = text;
}

function effective(key) {
    return work[key] ?? DEFAULTS[key];
}

function luminance(hex) {
    const [r, g, b] = [1, 3, 5].map(i => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a, b) {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
}

const PAIRS = [
    ['ink', 'paper', 'Ana koyu yazı, sayfa zemininde'],
    ['muted', 'paper', 'Yazı grisi, sayfa zemininde'],
    ['white', 'gold', 'Düğme yazısı, vurgu renginde'],
    ['paper', 'ink', 'Açık yazı, ana koyu bantlarda'],
    ['accent-light', 'ink', 'Açık vurgu, ana koyu bantlarda'],
    ['gold-dark', 'card', 'Bağlantılar, kart zemininde']
];

function renderContrast() {
    const bad = PAIRS.filter(([fg, bg]) => ratio(effective(fg), effective(bg)) < 4.5);
    contrastHost.replaceChildren();
    if (!bad.length) return;
    contrastHost.append(el('strong', { text: 'Okunabilirlik uyarısı' }), el('ul', {}, ...bad.map(([fg, bg, label]) =>
        el('li', { text: `${label}: kontrast ${ratio(effective(fg), effective(bg)).toFixed(1)}:1 (en az 4.5:1 önerilir)` }))));
}

function pushPreview() {
    const win = frame.contentWindow;
    if (!win) return;
    const map = Object.fromEntries(Object.entries(work).map(([k, v]) => ['theme.' + k, v]));
    win.__themePreview = map;
    win.applySiteTheme?.(map);
}

function refresh() {
    for (const f of ALL) {
        const row = rows[f.key];
        const custom = work[f.key] !== undefined;
        row.color.value = effective(f.key).toLowerCase();
        if (document.activeElement !== row.hex) row.hex.value = effective(f.key).toUpperCase();
        row.hex.removeAttribute('aria-invalid');
        row.badge.textContent = custom ? 'Özel' : 'Varsayılan';
        row.badge.className = 'badge' + (custom ? ' custom' : '');
        row.reset.hidden = !custom;
    }
    renderContrast();
    pushPreview();
}

function setColor(key, value) {
    const hex = value.toUpperCase();
    if (hex === DEFAULTS[key].toUpperCase()) delete work[key];
    else work[key] = hex;
    refresh();
}

function buildFields() {
    for (const group of FIELDS) {
        fieldsHost.append(el('h3', { text: group.group }));
        for (const f of group.items) {
            const color = el('input', { type: 'color', 'aria-label': f.label });
            const hex = el('input', { type: 'text', maxlength: '7', spellcheck: 'false', 'aria-label': f.label + ' (hex)' });
            const badge = el('span', { class: 'badge' });
            const reset = el('button', { type: 'button', class: 'btn btn-quiet', text: 'Sıfırla', title: 'Bu rengi varsayılana döndür' });
            color.addEventListener('input', () => setColor(f.key, color.value));
            hex.addEventListener('input', () => {
                const v = hex.value.trim().startsWith('#') ? hex.value.trim() : '#' + hex.value.trim();
                if (HEX.test(v)) setColor(f.key, v);
                else hex.setAttribute('aria-invalid', 'true');
            });
            hex.addEventListener('blur', refresh);
            reset.addEventListener('click', () => { delete work[f.key]; refresh(); });
            rows[f.key] = { color, hex, badge, reset };
            fieldsHost.append(el('div', { class: 'color-row' },
                el('div', { class: 'color-label' }, el('strong', { text: f.label }), el('span', { class: 'hint', text: f.hint })),
                color, hex, badge, reset));
        }
    }
}

function buildPresets() {
    const items = [{ name: 'Varsayılan', colors: {} }, ...PRESETS];
    for (const preset of items) {
        const swatches = ['ink', 'gold', 'paper', 'soft', 'accent-light'].map(k =>
            el('i', { style: `background:${preset.colors[k] ?? DEFAULTS[k]}` }));
        presetsHost.append(el('button', {
            type: 'button', class: 'preset', onclick: () => {
                work = {};
                for (const [k, v] of Object.entries(preset.colors)) if (v.toUpperCase() !== DEFAULTS[k].toUpperCase()) work[k] = v.toUpperCase();
                refresh();
                setMessage(`"${preset.name}" önizlemede. Yayına almak için Kaydet'e basın.`);
            }
        }, el('span', { class: 'swatches' }, ...swatches), el('span', { text: preset.name })));
    }
}

function fitFrame() {
    const width = mode === 'mobile' ? 390 : 1280;
    const avail = frameWrap.clientWidth;
    const scale = Math.min(1, avail / width);
    frame.style.width = width + 'px';
    frame.style.transform = `scale(${scale})`;
    const height = Math.round(620 / scale);
    frame.style.height = height + 'px';
    frameWrap.style.height = Math.round(height * scale) + 'px';
    frame.style.marginLeft = mode === 'mobile' ? Math.max(0, (avail - width * scale) / 2) + 'px' : '0';
}

async function load() {
    const { data, error } = await db.from('site_content').select('key, value').like('key', 'theme.%');
    if (error) return setMessage('Tema yüklenemedi: ' + error.message, 'error');
    saved = {};
    for (const row of data) {
        const key = row.key.slice(6);
        if (key in DEFAULTS && HEX.test(row.value)) saved[key] = row.value.toUpperCase();
    }
    work = { ...saved };
    refresh();
}

async function save() {
    const keys = Object.keys(work);
    const removals = Object.keys(saved).filter(k => !(k in work)).map(k => 'theme.' + k);
    const upserts = keys.map(k => ({ key: 'theme.' + k, value: work[k] }));
    if (upserts.length) {
        const { error } = await db.from('site_content').upsert(upserts, { onConflict: 'key' });
        if (error) return setMessage('Kaydedilemedi: ' + error.message, 'error');
    }
    if (removals.length) {
        const { error } = await db.from('site_content').delete().in('key', removals);
        if (error) return setMessage('Kaydedilemedi: ' + error.message, 'error');
    }
    saved = { ...work };
    try { localStorage.removeItem('site-content-v1'); } catch {}
    setMessage('Kaydedildi. Ziyaretçiler yeni renkleri bir sonraki sayfa açışında görür.', 'ok');
}

async function resetAll() {
    if (!confirm('Tüm özel renkler silinsin ve sitenin varsayılan temasına dönülsün mü?')) return;
    const { error } = await db.from('site_content').delete().like('key', 'theme.%');
    if (error) return setMessage('Sıfırlanamadı: ' + error.message, 'error');
    saved = {};
    work = {};
    try { localStorage.removeItem('site-content-v1'); } catch {}
    refresh();
    setMessage('Varsayılan temaya dönüldü.', 'ok');
}

document.querySelector('[data-save]').addEventListener('click', save);
document.querySelector('[data-reset-all]').addEventListener('click', resetAll);
document.querySelector('[data-discard]').addEventListener('click', () => {
    work = { ...saved };
    refresh();
    setMessage('Kaydedilmemiş değişiklikler geri alındı.');
});
document.querySelector('[data-preview-page]').addEventListener('change', event => { frame.src = event.target.value; });
frame.addEventListener('load', pushPreview);
document.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', () => {
    mode = button.dataset.mode;
    document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    fitFrame();
}));
window.addEventListener('resize', fitFrame);

buildFields();
buildPresets();
fitFrame();
requireAdmin().then(session => {
    if (session) load();
});