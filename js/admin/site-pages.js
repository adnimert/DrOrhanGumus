const listBody = document.querySelector('[data-page-list]');
const listMessage = document.querySelector('[data-pages-message]');
const editor = document.querySelector('[data-page-editor]');
const editorTitle = document.querySelector('[data-page-editor-title]');
const form = document.querySelector('[data-page-form]');
const preview = document.querySelector('[data-page-preview]');
const blockList = document.querySelector('[data-block-list]');
const editorMessage = document.querySelector('[data-editor-message]');
const legacyImages = document.querySelector('[data-legacy-images]');
const newPageButton = document.querySelector('[data-new-page]');
const requestedSlug = new URLSearchParams(location.search).get('slug')?.trim().toLowerCase();

let pages = [];
let currentId = null;
let currentBlocks = [];
let pageLoadInFlight = false;
let mutationInFlight = false;
let otherSourceSlugs = new Set();
const dynamicContentMode = document.body.dataset.contentSource === 'content-items';
let contentLoadFailed = false;

const saveButton = form.querySelector('button[type="submit"]');
const deleteButton = document.querySelector('[data-delete-page]');

function setMutationBusy(busy) {
    mutationInFlight = busy;
    saveButton.disabled = busy;
    deleteButton.disabled = busy;
}

function setMessage(node, text, kind) {
    node.className = 'message' + (kind ? ' ' + kind : '');
    node.textContent = text;
}

function normalizeContentItem(item) {
    return {
        ...item,
        description: item.excerpt || '',
        blocks: Array.isArray(item.body) ? item.body : []
    };
}

function slugify(text) {
    const map = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' };
    return text.toLocaleLowerCase('tr')
        .replace(/[çğıöşü]/g, char => map[char])
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 100);
}

function blockDefaults(type) {
    if (type === 'heading') return { type, title: '' };
    if (type === 'paragraph') return { type, title: '', body: '' };
    if (type === 'hero') return { type, title: '', body: '', buttonLabel: '', buttonUrl: '' };
    if (type === 'list') return { type, title: '', items: [''] };
    if (type === 'faq') return { type, title: '', items: [{ question: '', answer: '' }] };
    if (type === 'image') return { type, url: '', alt: '', caption: '', slot: '' };
    if (type === 'button') return { type, label: '', url: '' };
    return { type: 'paragraph', title: '', body: '' };
}

async function loadPages() {
    if (pageLoadInFlight) return;
    pageLoadInFlight = true;
    try {
        if (dynamicContentMode) {
            const [itemsResult, legacyResult] = await Promise.all([
                db.from('content_items')
                    .select('id, kind, slug, title, excerpt, status, body, image_url, image_alt, nav_label, nav_visible, sort_order, seo_title, seo_description, published_at')
                    .order('kind')
                    .order('sort_order')
                    .order('title'),
                db.from('site_content').select('value').eq('key', 'cms.pages').maybeSingle()
            ]);
            if (itemsResult.error || legacyResult.error) {
                contentLoadFailed = true;
                setMessage(listMessage, 'İçerikler yüklenemedi: ' + (itemsResult.error || legacyResult.error).message, 'error');
                return;
            }
            const legacyPages = Array.isArray(legacyResult.data?.value) ? legacyResult.data.value : [];
            otherSourceSlugs = new Set(legacyPages.map(page => page.slug));
            pages = (itemsResult.data || []).map(normalizeContentItem);
            renderList();
            if (requestedSlug) {
                const requestedPage = pages.find(item => item.slug === requestedSlug);
                if (requestedPage) openPage(requestedPage.id);
                else setMessage(listMessage, 'İstenen dinamik içerik bulunamadı.', 'error');
            }
            return;
        }
        const [legacyResult, itemsResult] = await Promise.all([
            db.from('site_content').select('value').eq('key', 'cms.pages').maybeSingle(),
            db.from('content_items').select('slug')
        ]);
        if (legacyResult.error || itemsResult.error) {
            contentLoadFailed = true;
            setMessage(listMessage, 'Sayfalar yüklenemedi: ' + (legacyResult.error || itemsResult.error).message, 'error');
            return;
        }
        otherSourceSlugs = new Set((itemsResult.data || []).map(page => page.slug));
        pages = Array.isArray(legacyResult.data?.value) ? legacyResult.data.value : [];
        renderList();
    } finally {
        pageLoadInFlight = false;
    }
}

function renderList() {
    listBody.replaceChildren();
    if (!pages.length) {
        setMessage(listMessage, 'Henüz dinamik sayfa yok.');
        return;
    }
    setMessage(listMessage, '');
    pages.forEach(page => {
        const row = document.createElement('tr');
        const title = el('td', {}, el('strong', { text: page.title }), el('div', { class: 'hint', text: `/sayfa?slug=${page.slug}` }));
        const kind = el('td', { text: page.kind === 'service' ? 'Tedavi' : 'Sayfa' });
        const status = el('td', {}, el('span', { class: 'badge' + (page.status === 'published' ? ' live' : ''), text: page.status === 'published' ? 'Yayında' : 'Taslak' }));
        const blocks = el('td', { text: String(page.blocks?.length || 0) });
        const actions = el('td', {}, el('button', { type: 'button', class: 'btn btn-quiet', text: 'Düzenle', onclick: () => openPage(page.id) }));
        row.append(title, kind, status, blocks, actions);
        listBody.append(row);
    });
}

function inputField(labelText, value, onInput, options = {}) {
    const id = `field-${Math.random().toString(36).slice(2)}`;
    const input = options.textarea
        ? el('textarea', { id, class: options.short ? 'short' : '', ...(options.rows ? { rows: String(options.rows) } : {}) })
        : el('input', { id, ...(options.type ? { type: options.type } : {}) });
    input.value = value || '';
    input.addEventListener('input', () => onInput(input.value));
    return el('div', { class: 'row' }, el('label', { for: id, text: labelText }), input);
}

function renderBlocks() {
    blockList.replaceChildren();
    if (!currentBlocks.length) {
        blockList.append(el('p', { class: 'hint', text: 'Henüz blok yok.' }));
        return;
    }
    currentBlocks.forEach((block, index) => {
        const accordion = el('details', { class: 'page-block-accordion' });
        if (index === 0) accordion.open = true;
        const typeLabels = { hero: 'Hero', heading: 'Başlık', paragraph: 'Metin', list: 'Liste', faq: 'SSS', image: 'Görsel', button: 'Buton' };
        const summaryPreview = el('span', { class: 'page-block-preview', text: block.title || 'Düzenlemek için açın' });
        const summary = el('summary', { class: 'page-block-summary' },
            el('span', { class: 'page-block-number', text: `Blok ${index + 1}` }),
            el('strong', { text: typeLabels[block.type] || 'İçerik' }),
            summaryPreview);
        const body = el('div', { class: 'page-block-body' });
        const updateBlockTitle = value => {
            block.title = value;
            summaryPreview.textContent = value || 'Düzenlemek için açın';
        };
        const typeSelect = el('select', { 'aria-label': 'Blok türü' });
        ['hero', 'heading', 'paragraph', 'list', 'faq', 'image', 'button'].forEach(type => {
            typeSelect.append(el('option', { value: type, text: typeLabels[type] }));
        });
        typeSelect.value = block.type;
        typeSelect.addEventListener('change', () => {
            const defaults = blockDefaults(typeSelect.value);
            currentBlocks[index] = defaults;
            renderBlocks();
        });

        const controls = [el('div', { class: 'row' }, el('label', { text: 'Blok türü' }), typeSelect)];

        if (block.type === 'heading') {
            controls.push(inputField('Başlık', block.title, updateBlockTitle));
        } else if (block.type === 'paragraph') {
            controls.push(inputField('Başlık', block.title, updateBlockTitle));
            controls.push(inputField('Metin', block.body, value => { block.body = value; }, { textarea: true, short: true }));
        } else if (block.type === 'hero') {
            controls.push(inputField('Başlık', block.title, updateBlockTitle));
            controls.push(inputField('Metin', block.body, value => { block.body = value; }, { textarea: true, short: true }));
            controls.push(inputField('Buton yazısı', block.buttonLabel, value => { block.buttonLabel = value; }));
            controls.push(inputField('Buton adresi', block.buttonUrl, value => { block.buttonUrl = value; }));
        } else if (block.type === 'list') {
            controls.push(inputField('Başlık', block.title, updateBlockTitle));
            block.items.forEach((item, itemIndex) => {
                controls.push(inputField(`Madde ${itemIndex + 1}`, item, value => { block.items[itemIndex] = value; }));
                controls.push(el('div', { class: 'actions' }, el('button', { type: 'button', class: 'btn btn-danger', text: 'Maddeyi sil', onclick: () => { block.items.splice(itemIndex, 1); renderBlocks(); } })));
            });
            controls.push(el('div', { class: 'actions' }, el('button', { type: 'button', class: 'btn btn-quiet', text: 'Madde ekle', onclick: () => { block.items.push(''); renderBlocks(); } })));
        } else if (block.type === 'faq') {
            controls.push(inputField('Başlık', block.title, updateBlockTitle));
            block.items.forEach((item, itemIndex) => {
                controls.push(inputField(`Soru ${itemIndex + 1}`, item.question, value => { item.question = value; }));
                controls.push(inputField(`Cevap ${itemIndex + 1}`, item.answer, value => { item.answer = value; }, { textarea: true, short: true }));
                controls.push(el('div', { class: 'actions' }, el('button', { type: 'button', class: 'btn btn-danger', text: 'Soruyu sil', onclick: () => { block.items.splice(itemIndex, 1); renderBlocks(); } })));
            });
            controls.push(el('div', { class: 'actions' }, el('button', { type: 'button', class: 'btn btn-quiet', text: 'Soru ekle', onclick: () => { block.items.push({ question: '', answer: '' }); renderBlocks(); } })));
        } else if (block.type === 'image') {
            controls.push(inputField('Görsel adresi', block.url, value => { block.url = value; }));
            controls.push(inputField('Alternatif metin', block.alt, value => { block.alt = value; }));
            controls.push(inputField('Alt yazı', block.caption, value => { block.caption = value; }));
            controls.push(inputField('Görsel yuvası', block.slot, value => { block.slot = value; }));
        } else if (block.type === 'button') {
            controls.push(inputField('Buton yazısı', block.label, value => { block.label = value; }));
            controls.push(inputField('Buton adresi', block.url, value => { block.url = value; }));
        }

        const move = step => {
            const target = index + step;
            if (target < 0 || target >= currentBlocks.length) return;
            [currentBlocks[index], currentBlocks[target]] = [currentBlocks[target], currentBlocks[index]];
            renderBlocks();
        };
        controls.push(el('div', { class: 'actions' },
            el('button', { type: 'button', class: 'btn btn-quiet', text: 'Yukarı', ...(index === 0 ? { disabled: '' } : {}), onclick: () => move(-1) }),
            el('button', { type: 'button', class: 'btn btn-quiet', text: 'Aşağı', ...(index === currentBlocks.length - 1 ? { disabled: '' } : {}), onclick: () => move(1) }),
            el('button', { type: 'button', class: 'btn btn-danger', text: 'Bloğu sil', onclick: () => { currentBlocks.splice(index, 1); renderBlocks(); } })
        ));
        body.append(...controls);
        accordion.append(summary, body);
        blockList.append(accordion);
    });
}

function openPage(id) {
    const page = pages.find(item => item.id === id);
    if (!page) return;
    currentId = id;
    form.reset();
    form.elements.title.value = page.title;
    form.elements.slug.value = page.slug;
    if (form.elements.kind) form.elements.kind.value = page.kind || 'page';
    form.elements.description.value = page.description || '';
    form.elements.status.value = page.status || 'draft';
    if (form.elements.seoTitle) form.elements.seoTitle.value = page.seo_title || '';
    if (form.elements.seoDescription) form.elements.seoDescription.value = page.seo_description || '';
    if (form.elements.imageUrl) form.elements.imageUrl.value = page.image_url || '';
    if (form.elements.imageAlt) form.elements.imageAlt.value = page.image_alt || '';
    if (form.elements.navLabel) form.elements.navLabel.value = page.nav_label || '';
    if (form.elements.navVisible) form.elements.navVisible.checked = page.nav_visible !== false;
    if (form.elements.sortOrder) form.elements.sortOrder.value = String(page.sort_order || 0);
    currentBlocks = JSON.parse(JSON.stringify(page.blocks || []));
    editorTitle.textContent = 'Sayfayı düzenle';
    preview.href = `/sayfa?slug=${encodeURIComponent(page.slug)}&preview=1`;
    preview.hidden = false;
    editor.hidden = false;
    renderBlocks();
    if (legacyImages) {
        legacyImages.replaceChildren();
        legacyImages.hidden = page.slug !== 'tedavi-hacamat';
        if (!legacyImages.hidden && typeof mountImageManager === 'function') {
            [
                ['tedavi.hacamat.clinic', 'Klinik hazırlık görseli'],
                ['tedavi.hacamat.cups', 'Kupa setleri görseli']
            ].forEach(([slot, title]) => {
                const section = el('section', { class: 'card' }, el('h3', { text: title }));
                legacyImages.append(section);
                mountImageManager(section, slot, '', { zoom: false });
            });
        }
    }
    editor.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function openNewPage() {
    currentId = null;
    form.reset();
    if (form.elements.kind) form.elements.kind.value = 'page';
    form.elements.status.value = 'draft';
    if (form.elements.navVisible) form.elements.navVisible.checked = true;
    currentBlocks = [];
    editorTitle.textContent = 'Yeni sayfa';
    preview.hidden = true;
    editor.hidden = false;
    renderBlocks();
    if (legacyImages) legacyImages.hidden = true;
    editor.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function savePages(event) {
    event.preventDefault();
    if (mutationInFlight) return;
    const title = form.elements.title.value.trim();
    const slug = form.elements.slug.value.trim().toLowerCase();
    const kind = form.elements.kind?.value || 'page';
    if (!title || !slug) return;
    if (pages.some(page => page.slug === slug && page.id !== currentId)) {
        setMessage(editorMessage, 'Bu sayfa adresi zaten kullanılıyor.', 'error');
        return;
    }
    const originalSlug = pages.find(page => page.id === currentId)?.slug;
    if (otherSourceSlugs.has(slug) && (!dynamicContentMode || originalSlug !== slug)) {
        setMessage(editorMessage, 'Bu adres diğer içerik kaynağında kullanılıyor.', 'error');
        return;
    }
    setMutationBusy(true);
    try {
        const id = currentId || crypto.randomUUID();
        const description = form.elements.description.value.trim();
        const status = form.elements.status.value;
        if (dynamicContentMode) {
            const existing = pages.find(page => page.id === currentId);
            const { data, error } = await db.from('content_items').upsert({
                id,
                kind,
                title,
                slug,
                excerpt: description || null,
                status,
                body: currentBlocks,
                image_url: form.elements.imageUrl.value.trim() || null,
                image_alt: form.elements.imageAlt.value.trim(),
                nav_label: form.elements.navLabel?.value.trim() || null,
                nav_visible: form.elements.navVisible?.checked !== false,
                sort_order: Number(form.elements.sortOrder?.value || 0),
                seo_title: form.elements.seoTitle.value.trim() || null,
                seo_description: form.elements.seoDescription.value.trim() || null,
                published_at: status === 'published' ? existing?.published_at || new Date().toISOString() : null
            }, { onConflict: 'id' }).select('id, kind, slug, title, excerpt, status, body, image_url, image_alt, nav_label, nav_visible, sort_order, seo_title, seo_description, published_at').single();
            if (error) {
                setMessage(editorMessage, 'Kaydedilemedi: ' + error.message, 'error');
                return;
            }
            const savedPage = normalizeContentItem(data);
            pages = currentId ? pages.map(item => item.id === currentId ? savedPage : item) : [...pages, savedPage];
            currentId = id;
            preview.href = `/sayfa?slug=${encodeURIComponent(slug)}&preview=1`;
            preview.hidden = false;
            renderList();
            setMessage(editorMessage, 'Dinamik içerik kaydedildi.', 'ok');
            return;
        }
        const page = {
            id,
            title,
            slug,
            description,
            status,
            blocks: currentBlocks,
            updatedAt: new Date().toISOString()
        };
        const next = currentId
            ? pages.map(item => item.id === currentId ? page : item)
            : [...pages, page];
        const { error } = await db.from('site_content').upsert({ key: 'cms.pages', value: next }, { onConflict: 'key' });
        if (error) {
            setMessage(editorMessage, 'Kaydedilemedi: ' + error.message, 'error');
            return;
        }
        pages = next;
        currentId = id;
        renderList();
        setMessage(editorMessage, 'Sayfa kaydedildi.', 'ok');
    } finally {
        setMutationBusy(false);
    }
}

async function deletePage() {
    if (!currentId || mutationInFlight) return;
    const page = pages.find(item => item.id === currentId);
    if (!page || !confirm(`"${page.title}" sayfası silinsin mi?`)) return;
    setMutationBusy(true);
    try {
        if (dynamicContentMode) {
            const { error } = await db.from('content_items').delete().eq('id', currentId);
            if (error) {
                setMessage(editorMessage, 'Silinemedi: ' + error.message, 'error');
                return;
            }
            pages = pages.filter(item => item.id !== currentId);
            editor.hidden = true;
            currentId = null;
            renderList();
            return;
        }
        const next = pages.filter(item => item.id !== currentId);
        const { error } = await db.from('site_content').upsert({ key: 'cms.pages', value: next }, { onConflict: 'key' });
        if (error) {
            setMessage(editorMessage, 'Silinemedi: ' + error.message, 'error');
            return;
        }
        pages = next;
        editor.hidden = true;
        currentId = null;
        renderList();
    } finally {
        setMutationBusy(false);
    }
}

requireAdmin().then(session => {
    if (!session) return;
    loadPages().then(() => {
        if (!contentLoadFailed) {
            newPageButton.disabled = false;
            document.body.dataset.pagesReady = 'true';
        }
    });
    document.querySelector('[data-new-page]').addEventListener('click', openNewPage);
    document.querySelector('[data-add-block]').addEventListener('click', () => {
        currentBlocks.push(blockDefaults('paragraph'));
        renderBlocks();
    });
    document.querySelector('[data-close-editor]').addEventListener('click', () => { editor.hidden = true; });
    document.querySelector('[data-delete-page]').addEventListener('click', deletePage);
    form.addEventListener('submit', savePages);
    form.elements.title.addEventListener('input', () => {
        if (!form.elements.slug.value) form.elements.slug.value = slugify(form.elements.title.value);
    });
    form.elements.slug.addEventListener('input', () => {
        form.elements.slug.value = slugify(form.elements.slug.value);
    });
});
