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

function renderAdminNav() {
    const host = document.querySelector('[data-admin-nav]');
    if (!host) return;
    const current = document.body.dataset.page;
    const links = [
        ['index.html', 'Özet', 'index'],
        ['posts.html', 'Yazılar', 'posts'],
        ['images.html', 'Görseller', 'images'],
        ['appointments.html', 'Randevu talepleri', 'appointments']
    ];
    const list = el('ul', {}, ...links.map(([href, label, id]) =>
        el('li', {}, el('a', { href, text: label, ...(id === current ? { 'aria-current': 'page' } : {}) }))));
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
