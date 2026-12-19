const STATUSES = { new: 'Yeni', contacted: 'Arandı', confirmed: 'Onaylandı', done: 'Tamamlandı', cancelled: 'İptal' };
const SERVICES = { gorusme: 'Görüşme', akupunktur: 'Akupunktur', hacamat: 'Hacamat' };

const requestList = document.querySelector('[data-list-requests]');
const confirmedList = document.querySelector('[data-list-confirmed]');
const message = document.querySelector('[data-message]');
const emptyRequests = document.querySelector('[data-empty-requests]');
const emptyConfirmed = document.querySelector('[data-empty-confirmed]');
const requestCount = document.querySelector('[data-count-requests]');
const confirmedCount = document.querySelector('[data-count-confirmed]');
const search = document.querySelector('[data-search]');
const filter = document.querySelector('[data-filter]');
const editor = document.querySelector('[data-editor]');
const editorForm = document.querySelector('[data-editor-form]');
const editorTitle = document.querySelector('[data-editor-title]');
const editorPerson = document.querySelector('[data-editor-person]');
const editorName = document.querySelector('[data-editor-name]');
const editorPhone = document.querySelector('[data-editor-phone]');
const createFields = document.querySelector('[data-create-fields]');
const editorNameInput = document.querySelector('[data-editor-name-input]');
const editorPhoneInput = document.querySelector('[data-editor-phone-input]');
const editorTopic = document.querySelector('[data-editor-topic]');
const scheduledDate = document.querySelector('[data-scheduled-date]');
const scheduledTime = document.querySelector('[data-scheduled-time]');
const serviceInputs = [...document.querySelectorAll('[data-service]')];
const adminNote = document.querySelector('[data-admin-note]');
const editorStatus = document.querySelector('[data-editor-status]');
const editorMessage = document.querySelector('[data-editor-message]');
const saveButton = document.querySelector('[data-save-editor]');
const confirmButton = document.querySelector('[data-confirm-appointment]');
const cancelButton = document.querySelector('[data-cancel-appointment]');
const createButton = document.querySelector('[data-create-appointment]');

let rows = [];
let editingId = null;
let isCreating = false;

function setMessage(node, text, kind) {
    node.className = 'message' + (kind ? ' ' + kind : '');
    node.textContent = text;
}

function formatDate(value) {
    if (!value) return 'Belirlenmedi';
    return new Date(value).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' });
}

function localDateValue(value) {
    if (!value) return '';
    const date = new Date(value);
    const pad = number => String(number).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function localTimeValue(value) {
    if (!value) return '';
    const date = new Date(value);
    const pad = number => String(number).padStart(2, '0');
    return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function defaultTimeValue() {
    const date = new Date();
    date.setMinutes(Math.floor(date.getMinutes() / 30) * 30, 0, 0);
    let hours = date.getHours();
    if (hours < 8) return '08:00';
    if (hours >= 20 || (hours === 19 && date.getMinutes() === 30)) return '19:30';
    return localTimeValue(date);
}

function isConfirmed(row) {
    return row.status === 'confirmed' || row.status === 'done';
}

function matchesSearch(row) {
    const term = search.value.trim().toLocaleLowerCase('tr-TR');
    if (!term) return true;
    return [row.name, row.phone].some(value => String(value ?? '').toLocaleLowerCase('tr-TR').includes(term));
}

function serviceText(row) {
    const selected = (row.service_types ?? []).map(value => SERVICES[value] ?? value);
    return selected.length ? selected.join(', ') : 'Belirtilmedi';
}

function statusBadge(status) {
    return el('span', { class: 'badge ' + status, text: STATUSES[status] ?? status });
}

function detailsButton(row) {
    return el('button', { type: 'button', class: 'btn btn-quiet', text: 'Detay', onclick: () => openEditor(row) });
}

function requestRow(row) {
    const dial = row.phone.replace(/[^0-9+]/g, '');
    return el('tr', {},
        el('td', { text: formatDate(row.created_at) }),
        el('td', { text: row.name }),
        el('td', {}, el('a', { href: 'tel:' + dial, text: row.phone })),
        el('td', { text: row.topic }),
        el('td', { text: row.preferred_time ?? '' }),
        el('td', {}, statusBadge(row.status)),
        el('td', {}, detailsButton(row)));
}

function confirmedRow(row) {
    const dial = row.phone.replace(/[^0-9+]/g, '');
    return el('tr', {},
        el('td', { text: formatDate(row.scheduled_at) }),
        el('td', { text: row.name }),
        el('td', {}, el('a', { href: 'tel:' + dial, text: row.phone })),
        el('td', { text: serviceText(row) }),
        el('td', { text: row.admin_note ?? '' }),
        el('td', {}, statusBadge(row.status)),
        el('td', {}, detailsButton(row)));
}

function render() {
    const visible = rows.filter(matchesSearch);
    const requests = visible.filter(row => !isConfirmed(row) && (!filter.value || row.status === filter.value));
    const confirmed = visible.filter(isConfirmed);
    requestList.replaceChildren(...requests.map(requestRow));
    confirmedList.replaceChildren(...confirmed.map(confirmedRow));
    requestCount.textContent = `${requests.length} kayıt`;
    confirmedCount.textContent = `${confirmed.length} kayıt`;
    emptyRequests.textContent = requests.length ? '' : 'Eşleşen randevu talebi bulunamadı.';
    emptyConfirmed.textContent = confirmed.length ? '' : 'Onaylanmış randevu bulunamadı.';
}

function openEditor(row) {
    isCreating = false;
    editingId = row.id;
    editorTitle.textContent = 'Randevu detayı';
    editorPerson.hidden = false;
    createFields.hidden = true;
    saveButton.textContent = 'Kaydet';
    editorName.textContent = row.name;
    editorPhone.textContent = row.phone;
    editorPhone.href = 'tel:' + row.phone.replace(/[^0-9+]/g, '');
    scheduledDate.value = localDateValue(row.scheduled_at);
    scheduledTime.value = localTimeValue(row.scheduled_at);
    serviceInputs.forEach(input => { input.checked = (row.service_types ?? []).includes(input.value); });
    adminNote.value = row.admin_note ?? '';
    editorStatus.value = row.status;
    confirmButton.hidden = row.status === 'cancelled' || row.status === 'done';
    confirmButton.textContent = row.status === 'confirmed' ? 'Onayla ve kaydet' : 'Onayla';
    cancelButton.hidden = row.status === 'cancelled';
    setMessage(editorMessage, '');
    editor.showModal();
}

function openCreate(prefill = {}) {
    isCreating = true;
    editingId = null;
    editorTitle.textContent = 'Randevu oluştur';
    editorPerson.hidden = true;
    createFields.hidden = false;
    editorNameInput.value = '';
    editorPhoneInput.value = '';
    editorTopic.value = 'Admin tarafından oluşturuldu';
    scheduledDate.value = prefill.date || localDateValue(new Date());
    scheduledTime.value = prefill.time || defaultTimeValue();
    serviceInputs.forEach(input => { input.checked = false; });
    adminNote.value = '';
    editorStatus.value = 'confirmed';
    saveButton.textContent = 'Randevu oluştur';
    confirmButton.hidden = false;
    confirmButton.textContent = 'Onayla ve oluştur';
    cancelButton.hidden = true;
    setMessage(editorMessage, '');
    editor.showModal();
}

function closeEditor() {
    editingId = null;
    isCreating = false;
    editor.close();
}

async function saveEditor(event, forcedStatus = null) {
    event?.preventDefault();
    const row = isCreating ? null : rows.find(item => item.id === editingId);
    if (!isCreating && !row) return;
    const status = forcedStatus ?? editorStatus.value;
    if (Boolean(scheduledDate.value) !== Boolean(scheduledTime.value)) {
        return setMessage(editorMessage, 'Tarih ve saati birlikte seçin.', 'error');
    }
    if (status === 'confirmed' && (!scheduledDate.value || !scheduledTime.value)) {
        return setMessage(editorMessage, 'Onaylamak için tarih ve saat seçin.', 'error');
    }
    const date = scheduledDate.value && scheduledTime.value
        ? new Date(`${scheduledDate.value}T${scheduledTime.value}`)
        : null;
    if (date && Number.isNaN(date.getTime())) return setMessage(editorMessage, 'Tarih ve saat geçersiz.', 'error');
    if (date) {
        const hours = date.getHours();
        const minutes = date.getMinutes();
        if (hours < 8 || hours >= 20 || (minutes !== 0 && minutes !== 30)) {
            return setMessage(editorMessage, 'Randevu saatleri 08:00-20:00 arasında ve 30 dakikalık aralıklarla seçilmelidir.', 'error');
        }
    }
    if (date && (status === 'confirmed' || status === 'done')) {
        const normalizedDate = new Date(date);
        normalizedDate.setMinutes(Math.floor(normalizedDate.getMinutes() / 30) * 30, 0, 0);
        const occupied = rows.filter(item => {
            if (item.id === editingId || !item.scheduled_at) return false;
            if (item.status !== 'confirmed' && item.status !== 'done') return false;
            const scheduled = new Date(item.scheduled_at);
            scheduled.setMinutes(Math.floor(scheduled.getMinutes() / 30) * 30, 0, 0);
            return scheduled.getTime() === normalizedDate.getTime();
        }).length;
        if (occupied >= 2) {
            return setMessage(editorMessage, 'Bu 30 dakikalık saat diliminde 2 randevu dolu. Lütfen başka bir saat seçin.', 'error');
        }
    }
    const name = isCreating ? editorNameInput.value.trim() : row.name;
    const phone = isCreating ? editorPhoneInput.value.trim() : row.phone;
    if (isCreating && !name) return setMessage(editorMessage, 'Ad soyad alanını doldurun.', 'error');
    if (isCreating && !/^[0-9+() -]{7,20}$/.test(phone)) return setMessage(editorMessage, 'Geçerli bir telefon numarası girin.', 'error');
    const payload = {
        status,
        scheduled_at: date ? date.toISOString() : null,
        service_types: serviceInputs.filter(input => input.checked).map(input => input.value),
        admin_note: adminNote.value.trim() || null
    };
    if (isCreating) {
        const { data, error } = await db.from('appointments').insert({
            name,
            phone,
            topic: editorTopic.value.trim() || 'Admin tarafından oluşturuldu',
            preferred_time: null,
            consent_version: 'admin-manual-v1',
            ...payload
        }).select('*').single();
        if (error) return setMessage(editorMessage, 'Randevu oluşturulamadı: ' + error.message, 'error');
        rows.unshift(data);
        closeEditor();
        setMessage(message, 'Randevu oluşturuldu.', 'ok');
        render();
        return;
    }
    const { error } = await db.from('appointments').update(payload).eq('id', row.id);
    if (error) return setMessage(editorMessage, 'Kaydedilemedi: ' + error.message, 'error');
    Object.assign(row, payload);
    closeEditor();
    setMessage(message, 'Randevu güncellendi.', 'ok');
    render();
}

async function loadList() {
    const { data, error } = await db.from('appointments').select('*').order('created_at', { ascending: false });
    if (error) return setMessage(message, 'Randevular yüklenemedi: ' + error.message, 'error');
    rows = data ?? [];
    render();
    const requestedId = new URLSearchParams(location.search).get('appointment');
    if (requestedId) {
        const requestedRow = rows.find(row => String(row.id) === requestedId);
        if (requestedRow) openEditor(requestedRow);
        else setMessage(message, 'İstenen randevu bulunamadı.', 'error');
        return;
    }
    const params = new URLSearchParams(location.search);
    if (params.get('newAppointment') === '1') {
        openCreate({ date: params.get('date') || '', time: params.get('time') || '' });
    }
}

requireAdmin().then(session => {
    if (!session) return;
    search.addEventListener('input', render);
    filter.addEventListener('change', render);
    createButton.addEventListener('click', () => openCreate());
    editorForm.addEventListener('submit', saveEditor);
    document.querySelector('[data-close-editor]').addEventListener('click', closeEditor);
    confirmButton.addEventListener('click', () => {
        editorStatus.value = 'confirmed';
        saveEditor(null, 'confirmed');
    });
    cancelButton.addEventListener('click', () => {
        editorStatus.value = 'cancelled';
        saveEditor();
    });
    editor.addEventListener('cancel', event => { event.preventDefault(); closeEditor(); });
    loadList();
});
