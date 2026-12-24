const pageId = new URLSearchParams(location.search).get('p') ?? 'home';
const pageDef = ADMIN_PAGES[pageId];

const titleEl = document.querySelector('[data-title]');
const previewEl = document.querySelector('[data-preview]');
const messageEl = document.querySelector('[data-message]');
const sectionsEl = document.querySelector('[data-sections]');

let stored = {};

function setMessage(node, text, kind) {
    node.className = 'message' + (kind ? ' ' + kind : '');
    node.textContent = text;
}

// Sayfanın HTML'indeki data-cms işaretlerinden bölüm ve alan listesi çıkarır.
function scanPage(doc) {
    const sections = [];
    const sectionFor = element => {
        const title = element.closest('[data-cms-section]')?.dataset.cmsSection ?? 'Genel';
        let section = sections.find(item => item.title === title);
        if (!section) sections.push(section = { title, fields: [] });
        return section;
    };
    for (const element of doc.querySelectorAll('[data-cms],[data-cms-href],[data-cms-list]')) {
        if (element.closest('[data-cms-item]') && !element.dataset.cmsList) continue;
        if (element.dataset.cmsAdmin === 'off') continue;
        if (element.dataset.cmsList) {
            if (['home.services', 'services.items'].includes(element.dataset.cmsList)) continue;
            const items = [...element.querySelectorAll(':scope > [data-cms-item]')];
            if (!items.length) continue;
            sectionFor(element).fields.push({
                kind: 'list',
                key: element.dataset.cmsList,
                label: element.dataset.cmsLabel || element.dataset.cmsList,
                itemLabel: element.dataset.cmsItemLabel || 'Öğe',
                fields: CMS.itemFields(items[0]).map(sub => ({ ...sub, kind: sub.type })),
                default: items.map(CMS.readItem)
            });
            continue;
        }
        const section = sectionFor(element);
        const label = element.dataset.cmsLabel;
        if (element.dataset.cms) {
            const type = element.dataset.cmsType;
            const kind = type === 'paragraphs' || type === 'lines' ? type : 'text';
            section.fields.push({
                kind,
                key: element.dataset.cms,
                label: label || element.dataset.cms,
                default: kind === 'paragraphs' ? CMS.getParagraphs(element) : kind === 'lines' ? CMS.getLines(element) : CMS.getText(element)
            });
        }
        if (element.dataset.cmsHref && !element.dataset.cmsHrefFormat) {
            section.fields.push({
                kind: 'url',
                key: element.dataset.cmsHref,
                label: element.dataset.cmsHrefLabel || (label ? `${label} (adres)` : 'Bağlantı adresi'),
                default: element.getAttribute('href') ?? ''
            });
        }
    }
    return sections;
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const clone = value => JSON.parse(JSON.stringify(value));

function textControl(field, getValue, setValue) {
    const id = `f-${Math.random().toString(36).slice(2)}`;
    const multiline = field.kind === 'paragraphs' || field.kind === 'lines';
    const input = multiline
        ? el('textarea', { id, class: 'short', rows: field.kind === 'lines' ? '3' : '5' })
        : el('input', { id, type: 'text' });
    input.value = getValue() ?? '';
    input.addEventListener('input', () => setValue(input.value));
    return el('div', { class: 'row' },
        el('label', { for: id, text: field.label }),
        input,
        ...(field.kind === 'paragraphs' ? [el('p', { class: 'hint', text: 'Boş bir satır bırakarak yeni paragraf başlatın. Madde listesi için her satırı "- " ile başlatın. Bağlantı: [yazı](https://adres)' })] : []),
        ...(field.kind === 'lines' ? [el('p', { class: 'hint', text: 'Her satır sitede ayrı bir satır olarak görünür.' })] : []),
        ...(field.kind === 'url' ? [el('p', { class: 'hint', text: 'https://…, mailto:…, tel:… veya sitedeki bir sayfa (örn. contact.html).' })] : []));
}

function imageControl(field, getValue, setValue) {
    const id = `f-${Math.random().toString(36).slice(2)}`;
    const input = el('input', { id, type: 'text', placeholder: 'https://… veya images/…' });
    const fileInput = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp' });
    const preview = el('img', { class: 'image-field-preview', alt: '' });
    const message = el('p', { class: 'hint', role: 'status' });

    const render = value => {
        input.value = value ?? '';
        preview.hidden = !value;
        if (value) preview.src = value;
    };
    render(getValue());
    input.addEventListener('input', () => {
        setValue(input.value.trim());
        render(input.value.trim());
    });
    fileInput.addEventListener('change', async () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        if (typeof window.uploadCmsImage !== 'function') {
            message.textContent = 'Görsel yükleme aracı hazır değil.';
            return;
        }
        fileInput.disabled = true;
        message.textContent = 'Görsel yükleniyor…';
        try {
            const url = await window.uploadCmsImage(file);
            setValue(url);
            render(url);
            message.textContent = 'Görsel yüklendi. Kaydetmeyi unutmayın.';
        } catch (error) {
            message.textContent = 'Görsel yüklenemedi: ' + (error.message ?? error);
        } finally {
            fileInput.disabled = false;
            fileInput.value = '';
        }
    });
    return el('div', { class: 'row' },
        el('label', { for: id, text: field.label }),
        input,
        fileInput,
        preview,
        message,
        el('p', { class: 'hint', text: 'Dosya yükleyebilir veya mevcut bir görsel adresi girebilirsiniz.' }));
}

function fieldControl(field, getValue, setValue) {
    return field.kind === 'image' ? imageControl(field, getValue, setValue) : textControl(field, getValue, setValue);
}

function listControl(field, values) {
    const host = el('div', { class: 'row' });

    const render = () => {
        host.replaceChildren(el('label', { text: field.label }));
        const items = values[field.key];
        items.forEach((item, index) => {
            const move = step => {
                const target = index + step;
                if (target < 0 || target >= items.length) return;
                [items[index], items[target]] = [items[target], items[index]];
                render();
            };
            host.append(el('div', { class: 'card list-item' },
                el('p', { class: 'hint', text: `${field.itemLabel} ${index + 1}` }),
                ...field.fields.map(sub => fieldControl(sub, () => item[sub.name], value => { item[sub.name] = value; })),
                el('div', { class: 'actions' },
                    el('button', { type: 'button', class: 'btn btn-quiet', text: 'Yukarı', ...(index === 0 ? { disabled: '' } : {}), onclick: () => move(-1) }),
                    el('button', { type: 'button', class: 'btn btn-quiet', text: 'Aşağı', ...(index === items.length - 1 ? { disabled: '' } : {}), onclick: () => move(1) }),
                    el('button', { type: 'button', class: 'btn btn-danger', text: 'Sil', onclick: () => { items.splice(index, 1); render(); } }))));
        });
        host.append(el('button', {
            type: 'button',
            class: 'btn btn-quiet',
            text: `${field.itemLabel} ekle`,
            onclick: () => {
                items.push(Object.fromEntries(field.fields.map(sub => [sub.name, ''])));
                render();
            }
        }));
    };
    render();
    return host;
}

function sectionCard(section) {
    const values = {};
    const reset = () => {
        for (const field of section.fields) {
            const value = clone(stored[field.key] ?? field.default);
            if (field.kind === 'list' && Array.isArray(value)) {
                value.forEach((item, index) => field.fields.forEach(sub => {
                    if (!(sub.name in item)) item[sub.name] = field.default[index]?.[sub.name] ?? '';
                }));
            }
            values[field.key] = value;
        }
    };
    reset();

    const message = el('p', { class: 'message', role: 'status' });
    const body = el('div');

    const renderFields = () => {
        body.replaceChildren(...section.fields.map(field => field.kind === 'list'
            ? listControl(field, values)
            : fieldControl(field, () => values[field.key], value => { values[field.key] = value; })));
    };
    renderFields();

    const save = async () => {
        const upserts = [];
        const removals = [];
        for (const field of section.fields) {
            const value = values[field.key];
            const has = field.key in stored;
            if (same(value, field.default)) {
                if (has) removals.push(field.key);
            } else if (!has || !same(value, stored[field.key])) {
                upserts.push({ key: field.key, value });
            }
        }
        if (upserts.length) {
            const { error } = await db.from('site_content').upsert(upserts, { onConflict: 'key' });
            if (error) return setMessage(message, 'Kaydedilemedi: ' + error.message, 'error');
        }
        if (removals.length) {
            const { error } = await db.from('site_content').delete().in('key', removals);
            if (error) return setMessage(message, 'Kaydedilemedi: ' + error.message, 'error');
        }
        for (const { key, value } of upserts) stored[key] = clone(value);
        for (const key of removals) delete stored[key];
        try { localStorage.removeItem('site-content-v1'); } catch {}
        setMessage(message, upserts.length || removals.length ? 'Kaydedildi. Sitede hemen görünür.' : 'Değişiklik yok.', 'ok');
    };

    const restoreDefaults = async () => {
        if (!confirm('Bu bölüm sayfanın özgün içeriğine döndürülsün mü? Düzenlemeleriniz değişiklik geçmişinde kalır.')) return;
        const keys = section.fields.map(field => field.key).filter(key => key in stored);
        if (keys.length) {
            const { error } = await db.from('site_content').delete().in('key', keys);
            if (error) return setMessage(message, 'Sıfırlanamadı: ' + error.message, 'error');
            for (const key of keys) delete stored[key];
            try { localStorage.removeItem('site-content-v1'); } catch {}
        }
        reset();
        renderFields();
        setMessage(message, 'Özgün içeriğe döndürüldü.', 'ok');
    };

    return el('section', { class: 'card' },
        el('h2', { text: section.title }),
        body,
        el('div', { class: 'actions' },
            el('button', { type: 'button', class: 'btn', text: 'Kaydet', onclick: save }),
            el('button', { type: 'button', class: 'btn btn-quiet', text: 'Varsayılana dön', onclick: restoreDefaults })),
        message);
}

async function loadSections() {
    if (pageDef.schema) return pageDef.schema;
    const response = await fetch(pageDef.source, { cache: 'no-store' });
    if (!response.ok) throw new Error('Sayfa okunamadı.');
    const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
    return scanPage(doc);
}

requireAdmin().then(async session => {
    if (!session) return;
    if (['tedavi-hacamat', 'tedavi-suluk', 'tedavi-akupunktur', 'tedavi-prp', 'tedavi-iv', 'tedavi-ozon'].includes(pageId)) {
        location.replace(`content.html?slug=${encodeURIComponent(pageId)}`);
        return;
    }
    if (!pageDef) {
        titleEl.textContent = 'Sayfa bulunamadı';
        return;
    }
    titleEl.textContent = pageDef.label;
    document.title = `${pageDef.label} | Yönetim paneli`;
    if (pageDef.preview) {
        previewEl.href = pageDef.preview;
        previewEl.hidden = false;
    }

    try {
        const [sections, { data, error }] = await Promise.all([loadSections(), db.from('site_content').select('key, value')]);
        if (error) throw error;
        stored = Object.fromEntries(data.map(row => [row.key, row.value]));

        for (const slot of pageDef.slots ?? []) {
            const body = el('div');
            sectionsEl.append(el('section', { class: 'card' }, el('h2', { text: slot.title }), body));
            await mountImageManager(body, slot.key, slot.description, { zoom: !slot.single, interval: slot.interval });
        }
        sections.forEach(section => sectionsEl.append(sectionCard(section)));
        if (!sections.length && !(pageDef.slots ?? []).length) {
            setMessage(messageEl, 'Bu sayfada henüz düzenlenebilir alan işaretlenmemiş.');
        }
    } catch (error) {
        setMessage(messageEl, 'Sayfa yüklenemedi: ' + (error.message ?? error), 'error');
    }
});
