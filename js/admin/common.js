function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
        if (key === 'text') node.textContent = value;
        else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
        else node.setAttribute(key, value);
    }
    node.append(...children);
    return node;
}

async function isAdmin() {
    const { data, error } = await db.rpc('is_admin');
    return !error && data === true;
}

async function requireAdmin() {
    const { data: { session } } = await db.auth.getSession();
    if (!session) {
        location.replace('login.html');
        return null;
    }
    if (!(await isAdmin())) {
        await db.auth.signOut();
        location.replace('login.html?e=yetki');
        return null;
    }
    return session;
}

const ADMIN_NAV = [
    { label: 'Özet', href: 'index.html', id: 'index' },
    { group: 'Sayfalar' },
    { label: 'Ana sayfa', href: 'page.html?p=home', id: 'home' },
    { label: 'Hakkımda', href: 'page.html?p=about', id: 'about' },
    { label: 'Öneriler', id: 'oneriler', soon: true },
    { label: 'Tedaviler', id: 'tedaviler', soon: true },
    { label: 'Testler', id: 'testler', soon: true },
    { label: 'Blog', href: 'posts.html', id: 'blog' },
    { label: 'SSS', id: 'sss', soon: true },
    { label: 'İletişim', href: 'page.html?p=contact', id: 'contact' },
    { label: 'Genel ayarlar', href: 'page.html?p=general', id: 'general' },
    { group: 'Yönetim' },
    { label: 'Randevu talepleri', href: 'appointments.html', id: 'appointments' },
    { label: 'Değişiklik geçmişi', href: 'history.html', id: 'history' }
];

function renderAdminNav() {
    const host = document.querySelector('[data-admin-nav]');
    if (!host) return;
    const body = document.body.dataset.page;
    const current = body === 'page' ? new URLSearchParams(location.search).get('p') : body;
    const list = el('ul', {}, ...ADMIN_NAV.map(item => {
        if (item.group) return el('li', { class: 'nav-group', text: item.group });
        if (item.soon) return el('li', {}, el('span', { class: 'nav-soon', text: item.label }, el('small', { text: 'Yakında' })));
        return el('li', {}, el('a', { href: item.href, text: item.label, ...(item.id === current ? { 'aria-current': 'page' } : {}) }));
    }));
    const logout = el('button', {
        type: 'button',
        class: 'btn btn-quiet',
        text: 'Çıkış yap',
        onclick: async () => {
            await db.auth.signOut();
            location.replace('login.html');
        }
    });
    host.append(el('strong', { text: 'Yönetim paneli' }), list, logout);
}

renderAdminNav();
