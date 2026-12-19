const IMAGE_BUCKET = 'site-images';
const IMAGE_MAX_EDGE = 2400;
const IMAGE_DEFAULT_ALT = 'Dr. Orhan Gümüş';
const IMAGE_PORTRAIT_FOCUS_Y = 10;

function applyImageView(img, y, zoom) {
    img.style.objectPosition = `50% ${y}%`;
    img.style.transformOrigin = `50% ${y}%`;
    img.style.transform = `scale(${zoom / 100})`;
}

async function resizeImage(file) {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, IMAGE_MAX_EDGE / Math.max(bitmap.width, bitmap.height));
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

async function uploadCmsImage(file, folder = 'content-items') {
    const { blob } = await resizeImage(file);
    const extension = blob.type === 'image/webp' ? 'webp' : 'jpg';
    const path = `${folder}/${Date.now()}-${crypto.randomUUID()}.${extension}`;
    const { error } = await db.storage.from(IMAGE_BUCKET).upload(path, blob, { contentType: blob.type });
    if (error) throw error;
    return db.storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl;
}

window.uploadCmsImage = uploadCmsImage;

function imageStoragePath(url) {
    const marker = `/object/public/${IMAGE_BUCKET}/`;
    const at = url.indexOf(marker);
    return at === -1 ? null : decodeURIComponent(url.slice(at + marker.length));
}

function intervalField(slot) {
    const key = `${slot}.interval`;
    const input = el('input', { id: `interval-${slot}`, type: 'number', min: '3', max: '120', step: '1', value: '30' });
    const note = el('p', { class: 'message', role: 'status' });
    db.from('site_content').select('value').eq('key', key).maybeSingle().then(({ data }) => {
        if (data?.value) input.value = String(data.value);
    });
    const save = async () => {
        const seconds = Math.round(Number(input.value));
        if (!Number.isFinite(seconds) || seconds < 3 || seconds > 120) {
            note.className = 'message error';
            note.textContent = 'Süre 3 ile 120 saniye arasında olmalıdır.';
            return;
        }
        input.value = String(seconds);
        const { error } = await db.from('site_content').upsert({ key, value: seconds }, { onConflict: 'key' });
        note.className = 'message ' + (error ? 'error' : 'ok');
        note.textContent = error ? 'Kaydedilemedi: ' + error.message : 'Geçiş süresi kaydedildi.';
    };
    return el('div', { class: 'row' },
        el('label', { for: `interval-${slot}`, text: 'Fotoğraf geçiş süresi (saniye)' }),
        input,
        el('p', { class: 'hint', text: '3 ile 120 saniye arası. Varsayılan 30.' }),
        el('div', { class: 'actions' }, el('button', { type: 'button', class: 'btn', text: 'Süreyi kaydet', onclick: save })),
        note);
}

// host içine, verilen görsel alanı (slot) için yükleme ve sıralama arayüzünü kurar.
function mountImageManager(host, slot, description, options = {}) {
    const showZoom = options.zoom !== false;
    let rows = [];

    const message = el('p', { class: 'message', role: 'status' });
    const list = el('div');
    const fileInput = el('input', { id: `files-${slot}`, type: 'file', accept: 'image/jpeg,image/png,image/webp', multiple: '' });

    host.append(
        el('p', { class: 'hint', text: description }),
        ...(options.interval ? [intervalField(slot)] : []),
        el('div', { class: 'row' },
            el('label', { for: `files-${slot}`, text: 'Fotoğraf ekle' }),
            fileInput,
            el('p', { class: 'hint', text: 'Birden fazla seçebilirsiniz. Fotoğraflar yüklenmeden önce otomatik küçültülür (en uzun kenar 2400 px).' })),
        message,
        list
    );

    const setMessage = (text, kind) => {
        message.className = 'message' + (kind ? ' ' + kind : '');
        message.textContent = text;
    };

    async function load() {
        const { data, error } = await db.from('site_images')
            .select('*')
            .eq('slot', slot)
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

    function card(row, index) {
        const img = el('img', { src: row.image_url, alt: '' });
        applyImageView(img, row.focus_y, row.zoom);

        const range = (label, name, min, max, step) => {
            const output = el('span', { text: `${row[name]}%` });
            const input = el('input', { type: 'range', min, max, step, value: String(row[name]), 'aria-label': label });
            input.addEventListener('input', () => {
                output.textContent = `${input.value}%`;
                applyImageView(img, Number(yInput.value), Number(zoomInput.value));
            });
            return { input, field: el('div', { class: 'row' }, el('label', { text: label }), input, output) };
        };
        const zoom = range('Ölçek (yakınlaştırma)', 'zoom', '100', '300', '5');
        const y = range('Dikey konum', 'focus_y', '0', '100', '1');
        const zoomInput = zoom.input;
        const yInput = y.input;
        if (!showZoom) zoomInput.value = '100';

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
                ...(showZoom ? [zoom.field] : []),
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
        const path = imageStoragePath(row.image_url);
        if (path) await db.storage.from(IMAGE_BUCKET).remove([path]);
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
                const path = `${slot}/${Date.now()}-${crypto.randomUUID()}.${extension}`;
                const { error: uploadError } = await db.storage.from(IMAGE_BUCKET).upload(path, blob, { contentType: blob.type });
                if (uploadError) throw uploadError;
                const url = db.storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl;
                const { error: insertError } = await db.from('site_images').insert({
                    slot, image_url: url, alt: IMAGE_DEFAULT_ALT, sort_order: order++,
                    focus_y: portrait ? IMAGE_PORTRAIT_FOCUS_Y : 40
                });
                if (insertError) {
                    await db.storage.from(IMAGE_BUCKET).remove([path]);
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

    fileInput.addEventListener('change', () => {
        if (fileInput.files.length) upload(fileInput.files);
    });
    return load();
}
