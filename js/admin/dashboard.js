async function countRows(table, narrow) {
    let query = db.from(table).select('*', { count: 'exact', head: true });
    if (narrow) query = narrow(query);
    const { count, error } = await query;
    return error ? '?' : String(count);
}

const SECTION_LABELS = { blog: 'Blog', oneriler: 'Öneriler', yayinlar: 'Yayınlarım' };
const bulkDialog = document.querySelector('[data-bulk-dialog]');
const bulkOpenButton = document.querySelector('[data-open-bulk-publish]');
const draftCount = document.querySelector('[data-draft-count]');
const draftList = document.querySelector('[data-draft-list]');
const selectedCount = document.querySelector('[data-selected-count]');
const publishSelectedButton = document.querySelector('[data-publish-selected]');
const bulkMessage = document.querySelector('[data-bulk-message]');
const selectAllButton = document.querySelector('[data-select-all]');
const clearAllButton = document.querySelector('[data-clear-all]');

let drafts = [];
let selectedDraftIds = new Set();
let bulkMutationInFlight = false;

function setBulkMessage(text, kind) {
    bulkMessage.className = 'message' + (kind ? ' ' + kind : '');
    bulkMessage.textContent = text;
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
                el('small', { text: `${SECTION_LABELS[post.section] || post.section} · Son güncelleme: ${formatDate(post.updated_at)}` }))));
    }
    updateBulkSelection();
}

async function loadDrafts() {
    const { data, error } = await db.from('posts')
        .select('id, title, section, updated_at')
        .eq('status', 'draft')
        .order('updated_at', { ascending: false });
    if (error) {
        drafts = [];
        draftCount.textContent = '0';
        bulkOpenButton.disabled = true;
        setBulkMessage('Taslaklar yüklenemedi: ' + error.message, 'error');
        return;
    }
    drafts = data || [];
    draftCount.textContent = String(drafts.length);
    bulkOpenButton.disabled = !drafts.length;
}

function openBulkDialog() {
    if (!drafts.length) return;
    selectedDraftIds = new Set();
    setBulkMessage('');
    renderDraftList();
    bulkDialog.showModal();
}

function closeBulkDialog() {
    if (bulkDialog.open) bulkDialog.close();
    selectedDraftIds = new Set();
    setBulkMessage('');
}

async function publishSelectedDrafts() {
    const ids = [...selectedDraftIds];
    if (!ids.length || bulkMutationInFlight) return;
    bulkMutationInFlight = true;
    publishSelectedButton.disabled = true;
    selectAllButton.disabled = true;
    clearAllButton.disabled = true;
    setBulkMessage('İçerikler yayınlanıyor…');
    const { error } = await db.from('posts')
        .update({ status: 'published', published_at: new Date().toISOString() })
        .in('id', ids);
    bulkMutationInFlight = false;
    selectAllButton.disabled = false;
    clearAllButton.disabled = false;
    if (error) {
        setBulkMessage('Yayınlanamadı: ' + error.message, 'error');
        updateBulkSelection();
        return;
    }
    closeBulkDialog();
    await loadDrafts();
}

const counters = {
    'appointments-new': () => countRows('appointments', q => q.eq('status', 'new')),
    'appointments-all': () => countRows('appointments'),
    'posts-published': () => countRows('posts', q => q.eq('status', 'published')),
    'posts-draft': () => countRows('posts', q => q.eq('status', 'draft'))
};

requireAdmin().then(session => {
    if (!session) return;
    document.querySelectorAll('[data-count]').forEach(async node => {
        node.textContent = await counters[node.dataset.count]();
    });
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
    loadDrafts();
});
