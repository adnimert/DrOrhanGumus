async function countRows(table, narrow) {
    let query = db.from(table).select('*', { count: 'exact', head: true });
    if (narrow) query = narrow(query);
    const { count, error } = await query;
    return error ? '?' : String(count);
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
});
