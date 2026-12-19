// Sayfaya özel küçük eklentiler: blogda "daha fazla göster", SSS'de tümünü aç/kapat, gizlilikte içindekiler.
(() => {
    const rawPage = location.pathname.replace(/\/+$/, '').split('/').pop() || 'index.html';
    const page = rawPage.includes('.') ? rawPage : `${rawPage}.html`;

    // İçerik sonradan (CMS/yazılar) değişebileceği için kısa gecikmeyle yeniden uygular.
    const watch = (root, run) => {
        let timer = null;
        const schedule = () => {
            clearTimeout(timer);
            timer = setTimeout(run, 150);
        };
        new MutationObserver(schedule).observe(root, { childList: true, subtree: true });
        run();
    };

    if (page === 'blog.html') {
        const list = document.querySelector('.article-list');
        if (!list) return;
        const STEP = 6;
        let shown = STEP;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'button button-quiet more-button';
        list.insertAdjacentElement('afterend', button);
        const apply = () => {
            const items = [...list.querySelectorAll('article.article-entry')];
            const target = location.hash ? items.indexOf(document.getElementById(location.hash.slice(1))) : -1;
            if (target >= shown) shown = target + 1;
            items.forEach((item, i) => { item.hidden = i >= shown; });
            const left = items.length - shown;
            button.hidden = left <= 0;
            button.textContent = `Daha fazla göster (${Math.max(left, 0)})`;
        };
        button.addEventListener('click', () => {
            shown += STEP;
            apply();
        });
        window.addEventListener('hashchange', () => {
            apply();
            document.getElementById(location.hash.slice(1))?.scrollIntoView();
        });
        watch(list, apply);
    }

    if (page === 'sss.html') {
        const faq = document.querySelector('.faq-list');
        if (!faq) return;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'button button-quiet faq-toggle';
        faq.insertAdjacentElement('beforebegin', button);
        const refresh = () => {
            const all = [...faq.querySelectorAll('details')];
            button.hidden = all.length < 2;
            button.textContent = all.every(d => d.open) ? 'Tümünü kapat' : 'Tümünü aç';
        };
        button.addEventListener('click', () => {
            const open = ![...faq.querySelectorAll('details')].every(d => d.open);
            faq.querySelectorAll('details').forEach(d => { d.open = open; });
            refresh();
        });
        faq.addEventListener('toggle', refresh, true);
        watch(faq, refresh);
    }

    if (page === 'privacy.html') {
        const content = document.querySelector('.treatment-content');
        if (!content) return;
        const nav = document.createElement('nav');
        nav.className = 'toc';
        nav.setAttribute('aria-label', 'İçindekiler');
        const anchor = content.querySelector('h1, .eyebrow');
        if (anchor) anchor.insertAdjacentElement('afterend', nav); else content.prepend(nav);
        const build = () => {
            const heads = [...content.querySelectorAll('h2')];
            heads.forEach((h, i) => { if (!h.id) h.id = `bolum-${i + 1}`; });
            const links = heads.map(h => {
                const a = document.createElement('a');
                a.href = `#${h.id}`;
                a.textContent = h.textContent;
                return a;
            });
            const title = document.createElement('strong');
            title.textContent = 'İçindekiler';
            nav.replaceChildren(title, ...links);
            nav.hidden = heads.length < 4;
        };
        let timer = null;
        const again = () => {
            clearTimeout(timer);
            timer = setTimeout(build, 200);
        };
        new MutationObserver(m => { if (m.some(r => !nav.contains(r.target))) again(); }).observe(content, { childList: true, subtree: true });
        build();
    }
})();