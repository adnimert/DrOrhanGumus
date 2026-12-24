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
    { group: 'Yönetim' },
    { label: 'Randevular', href: 'appointments.html', id: 'appointments' },
    { label: 'Randevu takvimi', href: 'appointment-calendar.html', id: 'appointment-calendar' },
    { label: 'Değişiklik geçmişi', href: 'history.html', id: 'history' },
    { group: 'Sayfalar' },
    { label: 'Dinamik içerikler', href: 'content.html', id: 'content' },
    { label: 'Ana sayfa', href: 'page.html?p=home', id: 'home' },
    { label: 'Hakkımda', href: 'page.html?p=about', id: 'about' },
    { label: 'Ödüller', href: 'page.html?p=awards', id: 'awards' },
    { label: 'Kitaplar', href: 'page.html?p=books', id: 'books' },
    { label: 'Görüşme hazırlığı', href: 'page.html?p=hazirlik', id: 'hazirlik' },
    { label: 'Öneriler', href: 'posts.html?s=oneriler', id: 'oneriler' },
    { label: 'Tedaviler', href: 'page.html?p=services', id: 'services', parent: true },
    { label: 'Hacamat', href: 'content.html?slug=tedavi-hacamat', id: 'tedavi-hacamat', child: true },
    { label: 'Sülük tedavisi', href: 'content.html?slug=tedavi-suluk', id: 'tedavi-suluk', child: true },
    { label: 'Akupunktur', href: 'content.html?slug=tedavi-akupunktur', id: 'tedavi-akupunktur', child: true },
    { label: 'PRP', href: 'content.html?slug=tedavi-prp', id: 'tedavi-prp', child: true },
    { label: 'IV terapiler', href: 'content.html?slug=tedavi-iv', id: 'tedavi-iv', child: true },
    { label: 'Ozon uygulamaları', href: 'content.html?slug=tedavi-ozon', id: 'tedavi-ozon', child: true },
    { label: 'Testler', href: 'page.html?p=testler', id: 'testler' },
    { label: 'Yayınlarım', href: 'posts.html?s=yayinlar', id: 'yayinlar' },
    { label: 'Blog', href: 'posts.html?s=blog', id: 'blog' },
    { label: 'SSS', href: 'page.html?p=sss', id: 'sss' },
    { label: 'İletişim', href: 'page.html?p=contact', id: 'contact' },
    { label: 'Gizlilik ve çerezler', href: 'page.html?p=privacy', id: 'privacy' },
    { label: 'Genel ayarlar', href: 'page.html?p=general', id: 'general' },
    { label: 'Temalar', href: 'themes.html', id: 'themes' }
];

function renderAdminNav(navItems = ADMIN_NAV) {
    const host = document.querySelector('[data-admin-nav]');
    if (!host) return;
    host.replaceChildren();
    const body = document.body.dataset.page;
    const currentSlug = new URLSearchParams(location.search).get('slug');
    const current = body === 'page'
        ? new URLSearchParams(location.search).get('p')
        : body === 'blog' ? (new URLSearchParams(location.search).get('s') ?? 'blog') : body;
    const link = item => el('a', { href: item.href, text: item.label, ...(item.child ? { class: 'nav-child' } : {}), ...((item.id === current || item.slug === currentSlug) ? { 'aria-current': 'page' } : {}) });
    const items = [];
    for (let i = 0; i < navItems.length; i++) {
        const item = navItems[i];
        if (item.group) items.push(el('li', { class: 'nav-group', text: item.group }));
        else if (item.soon) items.push(el('li', {}, el('span', { class: 'nav-soon', text: item.label }, el('small', { text: 'Yakında' }))));
        else if (item.parent) {
            const children = [];
            while (navItems[i + 1]?.child) children.push(navItems[++i]);
            const open = item.id === current || children.some(child => child.id === current || (currentSlug && child.slug === currentSlug));
            const sub = el('ul', { id: `nav-sub-${item.id}`, class: 'nav-sub', ...(open ? {} : { hidden: '' }) }, ...children.map(child => el('li', {}, link(child))));
            const toggle = el('button', {
                type: 'button',
                class: 'nav-toggle',
                'aria-label': `${item.label} alt sayfaları`,
                'aria-expanded': String(open),
                'aria-controls': sub.id,
                onclick: () => {
                    const expanded = toggle.getAttribute('aria-expanded') === 'true';
                    toggle.setAttribute('aria-expanded', String(!expanded));
                    sub.hidden = expanded;
                }
            });
            items.push(el('li', {}, el('div', { class: 'nav-parent' }, link(item), toggle), sub));
        } else items.push(el('li', {}, link(item)));
    }
    const list = el('ul', {}, ...items);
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

(async () => {
    const { data, error } = await db.from('content_items')
        .select('id, slug, title, nav_label, sort_order')
        .eq('kind', 'service')
        .eq('status', 'published')
        .eq('nav_visible', true)
        .order('sort_order')
        .order('title');
    if (error || !Array.isArray(data)) return;

    const dynamicChildren = data.map(item => ({
        label: item.title,
        href: `content.html?slug=${encodeURIComponent(item.slug)}`,
        id: `content-${item.id}`,
        slug: item.slug,
        child: true
    }));
    const dynamicNav = [];
    for (const item of ADMIN_NAV) {
        if (item.child) continue;
        dynamicNav.push(item);
        if (item.id === 'services') dynamicNav.push(...dynamicChildren);
    }
    renderAdminNav(dynamicNav);
})();
