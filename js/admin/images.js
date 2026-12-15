const SLOTS = {
    'home.hero': 'Ana sayfa: ilk görsel alanı'
};
const BUCKET = 'site-images';
const MAX_EDGE = 2400;
const DEFAULT_ALT = 'Dr. Orhan Gümüş';
const PORTRAIT_FOCUS_Y = 10;

const slotSelect = document.querySelector('[data-slot]');
const fileInput = document.querySelector('[data-files]');
const list = document.querySelector('[data-list]');
const message = document.querySelector('[data-message]');

let rows = [];

function setMessage(text, kind) {
    message.className = 'message' + (kind ? ' ' + kind : '');
    message.textContent = text;
}

function storagePath(url) {
    const marker = `/object/public/${BUCKET}/`;
    const at = url.indexOf(marker);
    return at === -1 ? null : decodeURIComponent(url.slice(at + marker.length));
}

async function resizeImage(file) {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const portrait = bitmap.height > bitmap.width;
    bitmap.close();
    const toBlob = (type, quality) => new Promise(resolve => canvas.toBlob(resolve, type, quality));
    let blob = await toBlob('image/webp', 0.85);
    if (blob?.type !== 'image/webp') blob = await toBlob('image/jpeg', 0.88);
    return { blob, portrait };
}

async function load() {
    const { data, error } = await db.from('site_images')
        .select('*')
        .eq('slot', slotSelect.value)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true });
    if (error) return setMessage('Görseller yüklenemedi: ' + error.message, 'error');
    rows = data;
    render();
}

function render() {
    list.replaceChildren();
    if (!rows.length) {
        list.append(el('p', { class: 'hint', text: 'Bu alanda henüz fotoğraf yok. Sitede yedek görsel gösterilir.' }));
        return;
    }
    rows.forEach((row, index) => list.append(card(row, index)));
}

function applyView(img, y, zoom) {
    img.style.objectPosition = `50% ${y}%`;
    img.style.transformOrigin = `50% ${y}%`;
    img.style.transform = `scale(${zoom / 100})`;
}

function card(row, index) {
    const img = el('img', { src: row.image_url, alt: '' });
    applyView(img, row.focus_y, row.zoom);

    const range = (label, name, min, max, step) => {
        const output = el('span', { text: `${row[name]}%` });
        const input = el('input', { type: 'range', min, max, step, value: String(row[name]), 'aria-label': label });
        input.addEventListener('input', () => {
            output.textContent = `${input.value}%`;
            applyView(img, Number(yInput.value), Number(zoomInput.value));
        });
        return { input, field: el('div', { class: 'row' }, el('label', { text: label }), input, output) };
    };
    const zoom = range('Ölçek (yakınlaştırma)', 'zoom', '100', '300', '5');
    const y = range('Dikey konum', 'focus_y', '0', '100', '1');
    const zoomInput = zoom.input;
    const yInput = y.input;

    const alt = el('input', { type: 'text', maxlength: '200', value: row.alt, 'aria-label': 'Alt metin' });
    const active = el('input', { type: 'checkbox', id: `active-${row.id}` });
    active.checked = row.active;

    const save = async () => {
        const { error } = await db.from('site_images').update({
            alt: alt.value.trim(),
            focus_y: Number(yInput.value),
            zoom: Number(zoomInput.value),
            active: active.checked
        }).eq('id', row.id);
        setMessage(error ? 'Kaydedilemedi: ' + error.message : 'Kaydedildi.', error ? 'error' : 'ok');
    };

    return el('div', { class: 'card img-card' },
        el('div', {}, el('div', { class: 'img-preview' }, img), el('p', { class: 'hint', text: `${index + 1}. sıra` })),
        el('div', {},
            el('div', { class: 'row' }, el('label', { text: 'Alt metin (görme engelliler için açıklama)' }), alt),
            zoom.field,
            y.field,
            el('div', { class: 'row' }, active, el('label', { for: `active-${row.id}`, class: 'inline', text: ' Sitede göster' })),
            el('div', { class: 'actions' },
                el('button', { type: 'button', class: 'btn', text: 'Kaydet', onclick: save }),
                el('button', { type: 'button', class: 'btn btn-quiet', text: 'Yukarı', ...(index === 0 ? { disabled: '' } : {}), onclick: () => move(index, -1) }),
                el('button', { type: 'button', class: 'btn btn-quiet', text: 'Aşağı', ...(index === rows.length - 1 ? { disabled: '' } : {}), onclick: () => move(index, 1) }),
                el('button', { type: 'button', class: 'btn btn-danger', text: 'Sil', onclick: () => remove(row) })
            )
        )
    );
}

async function move(index, step) {
    const target = index + step;
    if (target < 0 || target >= rows.length) return;
    [rows[index], rows[target]] = [rows[target], rows[index]];
    const results = await Promise.all(rows.map((row, i) =>
        db.from('site_images').update({ sort_order: i }).eq('id', row.id)));
    const failed = results.find(result => result.error);
    if (failed) setMessage('Sıra güncellenemedi: ' + failed.error.message, 'error');
    await load();
}

async function remove(row) {
    if (!confirm('Bu fotoğraf kalıcı olarak silinsin mi?')) return;
    const { error } = await db.from('site_images').delete().eq('id', row.id);
    if (error) return setMessage('Silinemedi: ' + error.message, 'error');
    const path = storagePath(row.image_url);
    if (path) await db.storage.from(BUCKET).remove([path]);
    setMessage('Fotoğraf silindi.', 'ok');
    await load();
}

async function upload(files) {
    const sorted = [...files].sort((a, b) => a.name.localeCompare(b.name, 'tr', { numeric: true }));
    let order = rows.reduce((max, row) => Math.max(max, row.sort_order), -1) + 1;
    let done = 0;
    for (const file of sorted) {
        setMessage(`Yükleniyor: ${done + 1} / ${sorted.length}`);
        try {
            const { blob, portrait } = await resizeImage(file);
            const extension = blob.type === 'image/webp' ? 'webp' : 'jpg';
            const path = `${slotSelect.value}/${Date.now()}-${crypto.randomUUID()}.${extension}`;
            const { error: uploadError } = await db.storage.from(BUCKET).upload(path, blob, { contentType: blob.type });
            if (uploadError) throw uploadError;
            const url = db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
            const { error: insertError } = await db.from('site_images').insert({
                slot: slotSelect.value, image_url: url, alt: DEFAULT_ALT, sort_order: order++,
                focus_y: portrait ? PORTRAIT_FOCUS_Y : 40
            });
            if (insertError) {
                await db.storage.from(BUCKET).remove([path]);
                throw insertError;
            }
            done++;
        } catch (error) {
            setMessage(`"${file.name}" yüklenemedi: ${error.message ?? error}`, 'error');
            break;
        }
    }
    fileInput.value = '';
    if (done === sorted.length) setMessage(`${done} fotoğraf yüklendi.`, 'ok');
    await load();
}

requireAdmin().then(session => {
    if (!session) return;
    for (const [key, label] of Object.entries(SLOTS)) slotSelect.append(el('option', { value: key, text: label }));
    slotSelect.addEventListener('change', load);
    fileInput.addEventListener('change', () => {
        if (fileInput.files.length) upload(fileInput.files);
    });
    load();
});
