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
    { label: 'Öneriler', href: 'posts.html?s=oneriler', id: 'oneriler' },
    { label: 'Tedaviler', href: 'page.html?p=services', id: 'services' },
    { label: 'Hacamat', href: 'page.html?p=tedavi-hacamat', id: 'tedavi-hacamat', child: true },
    { label: 'Sülük tedavisi', href: 'page.html?p=tedavi-suluk', id: 'tedavi-suluk', child: true },
    { label: 'Akupunktur', href: 'page.html?p=tedavi-akupunktur', id: 'tedavi-akupunktur', child: true },
    { label: 'PRP', href: 'page.html?p=tedavi-prp', id: 'tedavi-prp', child: true },
    { label: 'IV terapiler', href: 'page.html?p=tedavi-iv', id: 'tedavi-iv', child: true },
    { label: 'Ozon uygulamaları', href: 'page.html?p=tedavi-ozon', id: 'tedavi-ozon', child: true },
    { label: 'Testler', href: 'page.html?p=testler', id: 'testler' },
    { label: 'Blog', href: 'posts.html?s=blog', id: 'blog' },
    { label: 'SSS', href: 'page.html?p=sss', id: 'sss' },
    { label: 'İletişim', href: 'page.html?p=contact', id: 'contact' },
    { label: 'Gizlilik ve çerezler', href: 'page.html?p=privacy', id: 'privacy' },
    { label: 'Genel ayarlar', href: 'page.html?p=general', id: 'general' },
    { group: 'Yönetim' },
    { label: 'Randevu talepleri', href: 'appointments.html', id: 'appointments' },
    { label: 'Değişiklik geçmişi', href: 'history.html', id: 'history' }
];

function renderAdminNav() {
    const host = document.querySelector('[data-admin-nav]');
    if (!host) return;
    const body = document.body.dataset.page;
    const current = body === 'page'
        ? new URLSearchParams(location.search).get('p')
        : body === 'blog' ? (new URLSearchParams(location.search).get('s') ?? 'blog') : body;
    const list = el('ul', {}, ...ADMIN_NAV.map(item => {
        if (item.group) return el('li', { class: 'nav-group', text: item.group });
        if (item.soon) return el('li', {}, el('span', { class: 'nav-soon', text: item.label }, el('small', { text: 'Yakında' })));
        return el('li', {}, el('a', { href: item.href, text: item.label, ...(item.child ? { class: 'nav-child' } : {}), ...(item.id === current ? { 'aria-current': 'page' } : {}) }));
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
