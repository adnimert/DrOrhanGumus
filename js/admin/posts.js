const IMAGE_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const SECTIONS = {
    blog: { label: 'Blog', source: '../blog.html' },
    oneriler: { label: 'Öneriler', source: '../oneriler.html' },
    yayinlar: { label: 'Yayınlarım' }
};
const section = SECTIONS[new URLSearchParams(location.search).get('s')] ? new URLSearchParams(location.search).get('s') : 'blog';

const listBody = document.querySelector('[data-list]');
const listMessage = document.querySelector('[data-list-message]');
const editor = document.querySelector('[data-editor]');
const editorTitle = document.querySelector('[data-editor-title]');
const form = document.querySelector('[data-form]');
const message = document.querySelector('[data-message]');
const deleteButton = document.querySelector('[data-delete]');
const preview = document.querySelector('[data-preview]');
const imageInput = document.getElementById('image');
const bulkDialog = document.querySelector('[data-bulk-dialog]');
const bulkOpenButton = document.querySelector('[data-open-bulk-publish]');
const draftCount = document.querySelector('[data-draft-count]');
const draftList = document.querySelector('[data-draft-list]');
const selectedCount = document.querySelector('[data-selected-count]');
const publishSelectedButton = document.querySelector('[data-publish-selected]');
const bulkMessage = document.querySelector('[data-bulk-message]');
const selectAllButton = document.querySelector('[data-select-all]');
const clearAllButton = document.querySelector('[data-clear-all]');

let currentId = null;
let slugEdited = false;
let drafts = [];
let selectedDraftIds = new Set();
let bulkMutationInFlight = false;

function setMessage(node, text, kind) {
    node.className = 'message' + (kind ? ' ' + kind : '');
    node.textContent = text;
}

function slugify(text) {
    const map = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' };
    return text.toLocaleLowerCase('tr')
        .replace(/[çğıöşü]/g, ch => map[ch])
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 100);
}

function updatePreview() {
    const url = form.image_url.value.trim();
    if (url.startsWith('https://')) {
        preview.src = url;
        preview.hidden = false;
    } else {
        preview.removeAttribute('src');
        preview.hidden = true;
    }
}

function formatDate(value) {
    return value ? new Date(value).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' }) : '';
}

function updateBulkSelection() {
    const count = selectedDraftIds.size;
    selectedCount.textContent = `${count} seçildi`;
    publishSelectedButton.disabled = !count || bulkMutationInFlight;
}

function renderDraftList() {
    draftList.replaceChildren();
    if (!drafts.length) {
        draftList.append(el('p', { class: 'hint', text: 'Yayınlanmaya hazır taslak yok.' }));
        updateBulkSelection();
        return;
    }
    for (const post of drafts) {
        const checkbox = el('input', { type: 'checkbox', value: post.id });
        checkbox.checked = selectedDraftIds.has(post.id);
        checkbox.addEventListener('change', () => {
            if (checkbox.checked) selectedDraftIds.add(post.id);
            else selectedDraftIds.delete(post.id);
            updateBulkSelection();
        });
        draftList.append(el('label', { class: 'draft-option' },
            checkbox,
            el('span', {},
                el('strong', { text: post.title }),
                el('small', { text: `Son güncelleme: ${formatDate(post.updated_at)}` }))));
    }
    updateBulkSelection();
}

function openBulkDialog() {
    if (!drafts.length) return;
    selectedDraftIds = new Set();
    setMessage(bulkMessage, '');
    renderDraftList();
    bulkDialog.showModal();
}

function closeBulkDialog() {
    if (bulkDialog.open) bulkDialog.close();
    selectedDraftIds = new Set();
    setMessage(bulkMessage, '');
}

async function publishSelectedDrafts() {
    const ids = [...selectedDraftIds];
    if (!ids.length || bulkMutationInFlight) return;
    bulkMutationInFlight = true;
    publishSelectedButton.disabled = true;
    selectAllButton.disabled = true;
    clearAllButton.disabled = true;
    setMessage(bulkMessage, 'İçerikler yayınlanıyor…');
    const { error } = await db.from('posts')
        .update({ status: 'published', published_at: new Date().toISOString() })
        .in('id', ids);
    bulkMutationInFlight = false;
    selectAllButton.disabled = false;
    clearAllButton.disabled = false;
    if (error) {
        setMessage(bulkMessage, 'Yayınlanamadı: ' + error.message, 'error');
        updateBulkSelection();
        return;
    }
    closeBulkDialog();
    setMessage(listMessage, `${ids.length} içerik yayınlandı.`, 'ok');
    await loadList();
}

async function loadList() {
    const { data, error } = await db.from('posts')
        .select('id, title, status, updated_at')
        .eq('section', section)
        .order('updated_at', { ascending: false });
    listBody.replaceChildren();
    if (error) {
        drafts = [];
        draftCount.textContent = '0';
        bulkOpenButton.disabled = true;
        setMessage(listMessage, 'Yazılar yüklenemedi: ' + error.message, 'error');
        return;
    }
    drafts = data.filter(post => post.status === 'draft');
    draftCount.textContent = String(drafts.length);
    bulkOpenButton.disabled = !drafts.length;
    setMessage(listMessage, data.length ? '' : 'Henüz yazı yok.');
    for (const post of data) {
        const published = post.status === 'published';
        listBody.append(el('tr', {},
            el('td', { text: post.title }),
            el('td', {}, el('span', { class: 'badge' + (published ? ' live' : ''), text: published ? 'Yayında' : 'Taslak' })),
            el('td', { text: formatDate(post.updated_at) }),
            el('td', {}, el('button', { type: 'button', class: 'btn btn-quiet', text: 'Düzenle', onclick: () => openEditor(post.id) }))
        ));
    }
}

function resetForm() {
    form.reset();
    imageInput.value = '';
    setMessage(message, '');
    updatePreview();
}

async function openEditor(id) {
    resetForm();
    currentId = id;
    slugEdited = Boolean(id);
    deleteButton.hidden = !id;
    editorTitle.textContent = id ? 'Yazıyı düzenle' : 'Yeni yazı';
    if (id) {
        const { data, error } = await db.from('posts').select('*').eq('id', id).single();
        if (error) {
            setMessage(message, 'Yazı yüklenemedi: ' + error.message, 'error');
        } else {
            for (const name of ['title', 'slug', 'category', 'excerpt', 'body', 'image_url', 'image_alt', 'source_url', 'status']) {
                form.elements[name].value = data[name] ?? '';
            }
            updatePreview();
        }
    }
    editor.hidden = false;
    editor.scrollIntoView({ behavior: 'smooth' });
}

function closeEditor() {
    editor.hidden = true;
    currentId = null;
}

async function uploadImage(file) {
    const extension = IMAGE_TYPES[file.type];
    if (!extension) return setMessage(message, 'Yalnızca JPEG, PNG veya WebP yükleyebilirsiniz.', 'error');
    if (file.size > MAX_IMAGE_BYTES) return setMessage(message, 'Görsel 5 MB sınırını aşıyor.', 'error');
    setMessage(message, 'Görsel yükleniyor…');
    const path = `${Date.now()}-${crypto.randomUUID()}.${extension}`;
    const { error } = await db.storage.from('blog-images').upload(path, file, { contentType: file.type });
    if (error) return setMessage(message, 'Görsel yüklenemedi: ' + error.message, 'error');
    form.image_url.value = db.storage.from('blog-images').getPublicUrl(path).data.publicUrl;
    updatePreview();
    setMessage(message, 'Görsel yüklendi. Kaydetmeyi unutmayın.', 'ok');
}

async function savePost(event) {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const status = form.status.value;
    const payload = {
        title: form.elements.title.value.trim(),
        slug: form.slug.value.trim(),
        category: form.category.value.trim() || null,
        excerpt: form.excerpt.value.trim() || null,
        body: form.body.value,
        image_url: form.image_url.value.trim() || null,
        image_alt: form.image_alt.value.trim() || null,
        source_url: form.source_url.value.trim() || null,
        section,
        status
    };
    if (status === 'published') {
        const { data } = currentId
            ? await db.from('posts').select('published_at').eq('id', currentId).single()
            : { data: null };
        payload.published_at = data?.published_at ?? new Date().toISOString();
    }
    const runWrite = body => currentId
        ? db.from('posts').update(body).eq('id', currentId)
        : db.from('posts').insert(body);
    let { error } = await runWrite(payload);
    if (error && (error.code === '42703' || String(error.message).includes('source_url'))) {
        if (payload.source_url) {
            setMessage(message, 'Kaynak bağlantısı alanı veritabanında henüz yok; önce supabase/posts-section.sql dosyasını çalıştırın veya kaynak alanını boş bırakın.', 'error');
            return;
        }
        const { source_url, ...fallback } = payload;
        ({ error } = await runWrite(fallback));
    }
    if (error) {
        setMessage(message, error.code === '23505'
            ? 'Bu adres (slug) başka bir yazıda kullanılıyor.'
            : 'Kaydedilemedi: ' + error.message, 'error');
        return;
    }
    closeEditor();
    setMessage(listMessage, 'Kaydedildi.', 'ok');
    await loadList();
}

async function deletePost() {
    if (!currentId || !confirm('Bu yazı kalıcı olarak silinsin mi?')) return;
    const { error } = await db.from('posts').delete().eq('id', currentId);
    if (error) return setMessage(message, 'Silinemedi: ' + error.message, 'error');
    closeEditor();
    await loadList();
}

// Sayfadaki sabit yazıları (article.article-entry) panele taşır; taşınanların sabit kopyası sitede gizlenir.
async function importStaticPosts() {
    const response = await fetch(SECTIONS[section].source, { cache: 'no-store' });
    if (!response.ok) return setMessage(listMessage, 'Sayfa okunamadı.', 'error');
    const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
    const { data: existing, error: readError } = await db.from('posts').select('slug');
    if (readError) return setMessage(listMessage, 'Mevcut yazılar okunamadı: ' + readError.message, 'error');
    const known = new Set(existing.map(row => row.slug));

    const rows = [...doc.querySelectorAll('article.article-entry[id]')]
        .filter(article => !known.has(article.id) && !article.closest('[data-dynamic-posts]'))
        .map((article, index) => {
            const box = article.querySelector(':scope > div');
            const image = article.querySelector(':scope > img');
            const details = box?.querySelector(':scope > details')?.cloneNode(true);
            details?.querySelector('summary')?.remove();
            const intro = box?.querySelector(':scope > p:not(.eyebrow)');
            return {
                slug: article.id,
                title: box?.querySelector('h2')?.textContent.trim() ?? article.id,
                excerpt: intro?.textContent.trim().slice(0, 500) || null,
                body: details ? CMS.getParagraphs(details) : '',
                category: box?.querySelector('.eyebrow')?.textContent.trim().slice(0, 60) || null,
                image_url: image?.getAttribute('src')?.startsWith('https://') ? image.getAttribute('src') : null,
                image_alt: image?.getAttribute('alt')?.slice(0, 200) || null,
                section,
                status: 'published',
                published_at: new Date(Date.now() - index * 1000).toISOString()
            };
        });

    if (!rows.length) return setMessage(listMessage, 'Aktarılacak yeni yazı yok; sayfadaki yazılar zaten panelde.');
    if (!confirm(`Sayfadaki ${rows.length} yazı panele aktarılsın mı? Aktarımdan sonra bu yazılar buradan düzenlenir ve sayfadaki sabit kopyaları gizlenir.`)) return;
    const { error } = await db.from('posts').insert(rows);
    if (error) return setMessage(listMessage, 'Aktarılamadı: ' + error.message, 'error');
    setMessage(listMessage, `${rows.length} yazı aktarıldı.`, 'ok');
    await loadList();
}

requireAdmin().then(session => {
    if (!session) return;
    document.querySelector('[data-section-title]').textContent = SECTIONS[section].label;
    document.title = `${SECTIONS[section].label} | Yönetim paneli`;
    document.querySelector('[data-import]').hidden = !SECTIONS[section].source;
    bulkOpenButton.addEventListener('click', openBulkDialog);
    document.querySelector('[data-close-bulk]').addEventListener('click', closeBulkDialog);
    document.querySelector('[data-cancel-bulk]').addEventListener('click', closeBulkDialog);
    selectAllButton.addEventListener('click', () => {
        selectedDraftIds = new Set(drafts.map(post => post.id));
        renderDraftList();
    });
    clearAllButton.addEventListener('click', () => {
        selectedDraftIds = new Set();
        renderDraftList();
    });
    publishSelectedButton.addEventListener('click', publishSelectedDrafts);
    bulkDialog.addEventListener('cancel', event => {
        event.preventDefault();
        closeBulkDialog();
    });
    document.querySelector('[data-import]').addEventListener('click', importStaticPosts);
    document.querySelector('[data-new]').addEventListener('click', () => openEditor(null));
    document.querySelector('[data-cancel]').addEventListener('click', closeEditor);
    deleteButton.addEventListener('click', deletePost);
    form.addEventListener('submit', savePost);
    form.elements.title.addEventListener('input', () => {
        if (!slugEdited) form.slug.value = slugify(form.elements.title.value);
    });
    form.slug.addEventListener('input', () => { slugEdited = true; });
    form.image_url.addEventListener('input', updatePreview);
    imageInput.addEventListener('change', () => {
        if (imageInput.files[0]) uploadImage(imageInput.files[0]);
    });
    loadList();
});
