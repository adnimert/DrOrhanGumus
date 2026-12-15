const listBody = document.querySelector('[data-list]');
const message = document.querySelector('[data-message]');

function setMessage(text, kind) {
    message.className = 'message' + (kind ? ' ' + kind : '');
    message.textContent = text;
}

function preview(value) {
    if (value === null || value === undefined) return '(yok)';
    if (Array.isArray(value)) return `Liste: ${value.length} öğe`;
    const text = String(value);
    return text.length > 80 ? text.slice(0, 80) + '…' : text;
}

async function revert(entry) {
    if (!confirm('Bu alan, değişiklikten önceki değerine döndürülsün mü?')) return;
    const { error } = entry.old_value === null
        ? await db.from('site_content').delete().eq('key', entry.key)
        : await db.from('site_content').upsert({ key: entry.key, value: entry.old_value }, { onConflict: 'key' });
    if (error) return setMessage('Geri alınamadı: ' + error.message, 'error');
    setMessage('Geri alındı.', 'ok');
    await load();
}

async function load() {
    const { data, error } = await db.from('content_history')
        .select('*')
        .order('changed_at', { ascending: false })
        .limit(100);
    listBody.replaceChildren();
    if (error) return setMessage('Geçmiş yüklenemedi: ' + error.message, 'error');
    if (!data.length) return setMessage('Henüz değişiklik yok.');
    for (const entry of data) {
        listBody.append(el('tr', {},
            el('td', { text: new Date(entry.changed_at).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' }) }),
            el('td', { text: entry.key }),
            el('td', { text: preview(entry.old_value) }),
            el('td', { text: preview(entry.new_value) }),
            el('td', {}, el('button', { type: 'button', class: 'btn btn-quiet', text: 'Geri al', onclick: () => revert(entry) }))));
    }
}

requireAdmin().then(session => {
    if (session) load();
});
