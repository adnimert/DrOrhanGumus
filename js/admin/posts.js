const IMAGE_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const listBody = document.querySelector('[data-list]');
const listMessage = document.querySelector('[data-list-message]');
const editor = document.querySelector('[data-editor]');
const editorTitle = document.querySelector('[data-editor-title]');
const form = document.querySelector('[data-form]');
const message = document.querySelector('[data-message]');
const deleteButton = document.querySelector('[data-delete]');
const preview = document.querySelector('[data-preview]');
const imageInput = document.getElementById('image');

let currentId = null;
let slugEdited = false;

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

async function loadList() {
    const { data, error } = await db.from('posts')
        .select('id, title, status, updated_at')
        .order('updated_at', { ascending: false });
    listBody.replaceChildren();
    if (error) {
        setMessage(listMessage, 'Yazılar yüklenemedi: ' + error.message, 'error');
        return;
    }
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
            for (const name of ['title', 'slug', 'category', 'excerpt', 'body', 'image_url', 'status']) {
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
        status
    };
    if (status === 'published') {
        const { data } = currentId
            ? await db.from('posts').select('published_at').eq('id', currentId).single()
            : { data: null };
        payload.published_at = data?.published_at ?? new Date().toISOString();
    }
    const query = currentId
        ? db.from('posts').update(payload).eq('id', currentId)
        : db.from('posts').insert(payload);
    const { error } = await query;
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

requireAdmin().then(session => {
    if (!session) return;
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
