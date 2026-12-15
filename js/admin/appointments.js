const STATUSES = { new: 'Yeni', contacted: 'Arandı', done: 'Tamamlandı', cancelled: 'İptal' };

const listBody = document.querySelector('[data-list]');
const message = document.querySelector('[data-message]');
const filter = document.querySelector('[data-filter]');

function setMessage(text, kind) {
    message.className = 'message' + (kind ? ' ' + kind : '');
    message.textContent = text;
}

function formatDate(value) {
    return new Date(value).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' });
}

async function changeStatus(id, status) {
    const { error } = await db.from('appointments').update({ status }).eq('id', id);
    setMessage(error ? 'Durum güncellenemedi: ' + error.message : 'Durum güncellendi.', error ? 'error' : 'ok');
}

async function removeAppointment(id) {
    if (!confirm('Bu talep kalıcı olarak silinsin mi?')) return;
    const { error } = await db.from('appointments').delete().eq('id', id);
    if (error) return setMessage('Silinemedi: ' + error.message, 'error');
    await loadList();
}

function statusSelect(row) {
    const select = el('select', { 'aria-label': 'Durum' },
        ...Object.entries(STATUSES).map(([value, label]) => el('option', { value, text: label })));
    select.value = row.status;
    select.addEventListener('change', () => changeStatus(row.id, select.value));
    return select;
}

async function loadList() {
    let query = db.from('appointments').select('*').order('created_at', { ascending: false });
    if (filter.value) query = query.eq('status', filter.value);
    const { data, error } = await query;
    listBody.replaceChildren();
    if (error) return setMessage('Talepler yüklenemedi: ' + error.message, 'error');
    setMessage(data.length ? '' : 'Talep bulunamadı.');
    for (const row of data) {
        const dial = row.phone.replace(/[^0-9+]/g, '');
        listBody.append(el('tr', {},
            el('td', { text: formatDate(row.created_at) }),
            el('td', { text: row.name }),
            el('td', {}, el('a', { href: 'tel:' + dial, text: row.phone })),
            el('td', { text: row.topic }),
            el('td', { text: row.preferred_time ?? '' }),
            el('td', { text: row.note ?? '' }),
            el('td', { text: `${formatDate(row.consent_at)} (${row.consent_version})` }),
            el('td', {}, statusSelect(row)),
            el('td', {}, el('button', { type: 'button', class: 'btn btn-danger', text: 'Sil', onclick: () => removeAppointment(row.id) }))
        ));
    }
}

requireAdmin().then(session => {
    if (!session) return;
    filter.addEventListener('change', loadList);
    loadList();
});
