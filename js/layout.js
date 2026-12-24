// Admin'in kaydettigi theme.* renkleri; gecersiz veya bos deger CSS varsayilanini korur.
window.applySiteTheme = (saved, root = document.documentElement) => {
    const map = window.__themePreview ?? saved;
    (root.__themeProps || []).forEach(name => root.style.removeProperty(name));
    root.__themeProps = [];
    for (const [key, value] of Object.entries(map || {})) {
        if (!/^theme\.[a-z-]+$/.test(key) || !/^#[0-9a-fA-F]{6}$/.test(value)) continue;
        const name = '--' + key.slice(6);
        const rgb = [1, 3, 5].map(i => parseInt(value.slice(i, i + 2), 16)).join(',');
        root.style.setProperty(name, value);
        root.style.setProperty(name + '-rgb', rgb);
        root.__themeProps.push(name, name + '-rgb');
    }
};
try {
    window.applySiteTheme(JSON.parse(localStorage.getItem('site-content-v1') ?? 'null'));
} catch { /* gecersiz onbellek yok sayilir */ }

window.applySiteLayout = (saved, root = document.documentElement) => {
    const map = window.__layoutPreview ?? saved;
    const numberValue = (key, fallback) => {
        const value = Number(map?.[key]);
        return Number.isFinite(value) && value >= 0 ? value : fallback;
    };
    const settings = {
        headerHeight: numberValue('layout.header-height', 72),
        mobileHeaderHeight: numberValue('layout.mobile-header-height', 64),
        stickyTop: numberValue('layout.sticky-top', 10),
        mobileSideMargin: numberValue('layout.mobile-side-margin', 12),
        hotspotHeight: numberValue('layout.hotspot-height', 92),
        hideAfterScroll: numberValue('layout.hide-after-scroll', 140),
        idleSeconds: numberValue('layout.auto-reveal-idle-seconds', 3),
        revealSeconds: numberValue('layout.auto-reveal-duration-seconds', 2)
    };
    window.__layoutSettings = settings;
    root.style.setProperty('--header-height', `${settings.headerHeight}px`);
    root.style.setProperty('--mobile-header-height', `${settings.mobileHeaderHeight}px`);
    root.style.setProperty('--sticky-top', `${settings.stickyTop}px`);
    root.style.setProperty('--mobile-header-margin', `${settings.mobileSideMargin}px`);
    root.style.setProperty('--header-hotspot-height', `${settings.hotspotHeight}px`);
    root.style.setProperty('--header-reveal-duration', `${settings.revealSeconds}s`);

    if (Array.isArray(map?.['cms.menu'])) {
        const menu = map['cms.menu'].filter(item => item?.label && item?.url);
        if (menu.length) {
            const current = location.pathname.replace(/\/+$/, '').split('/').pop() || 'index.html';
            const normalized = current.includes('.') ? current : `${current}.html`;
            document.querySelectorAll('.desktop-nav > ul, .mobile-nav nav > ul').forEach(list => {
                const links = menu.map(item => {
                    const url = CMS.safeUrl(item.url);
                    if (!url) return null;
                    const entry = document.createElement('li');
                    const link = document.createElement('a');
                    link.href = url;
                    link.textContent = item.label;
                    if (url === normalized || (url === 'services.html' && normalized.startsWith('tedavi-'))) link.setAttribute('aria-current', 'page');
                    entry.append(link);
                    return entry;
                }).filter(Boolean);
                list.replaceChildren(...links);
            });
            window.updateTreatmentNavigation?.();
        }
    }
};
try {
    window.applySiteLayout(JSON.parse(localStorage.getItem('site-content-v1') ?? 'null'));
} catch { /* gecersiz onbellek yok sayilir */ }
const pages = [
    ['index.html', 'Ana Sayfa'],
    ['about.html', 'Hakkımda'],
    ['oneriler.html', 'Öneriler'],
    ['services.html', 'Tedaviler'],
    ['testler.html', 'Testler'],
    ['yayinlarim.html', 'Yayınlarım'],
    ['blog.html', 'Blog'],
    ['sss.html', 'SSS'],
    ['contact.html', 'İletişim']
];

const whatsappUrl = 'https://wa.me/905441878780?text=' + encodeURIComponent('Merhaba, web siteniz üzerinden randevu hakkında bilgi almak istiyorum.');

const rawPage = location.pathname.replace(/\/+$/, '').split('/').pop() || 'index.html';
const currentPage = rawPage.includes('.') ? rawPage : `${rawPage}.html`;
const renderNavigation = list => list.map(([url, label]) => `<li><a href="${url}"${url === currentPage || (url === 'services.html' && currentPage.startsWith('tedavi-')) ? ' aria-current="page"' : ''}>${label}</a></li>`).join('');
if (typeof CMS !== 'undefined' && typeof CMS.normalizeHeading === 'function') {
    const titleParts = document.title.split(' | ');
    document.title = `${CMS.normalizeHeading(titleParts[0])}${titleParts.length > 1 ? ` | ${titleParts.slice(1).join(' | ')}` : ''}`;
}
const navigation = renderNavigation(pages);
const desktopNavigation = navigation;

document.querySelector('[data-site-header]').innerHTML = `
    <div class="topbar"><div class="container topbar-inner"><span data-cms="site.topbar">SAĞLIK &amp; İYİ YAŞAM</span><a href="tel:+905441878780" data-cms="site.phone" data-cms-href="site.phone" data-cms-href-format="tel">+90 (544) 187 87 80 <span aria-hidden="true">↗</span></a></div></div>
    <header class="site-header"><div class="container header-inner">
        <a class="brand" href="index.html" aria-label="Dr. Orhan Gümüş ana sayfa"><img class="brand-logo" src="https://static.wixstatic.com/media/376e77_1436319ffa2442c7b24601b456687130~mv2.png/v1/fill/w_648,h_160,al_c,q_90/logo.png" alt="Dr. Orhan Gümüş"></a>
        <nav class="desktop-nav" aria-label="Ana menü"><ul>${desktopNavigation}</ul></nav>
        <a class="button button-gold header-cta" href="contact.html">Randevu</a>
        <details class="mobile-nav"><summary aria-label="Menüyü aç"><span></span><span></span><span></span></summary><nav aria-label="Mobil menü"><ul>${navigation}</ul></nav></details>
    </div></header>`;

let serviceRequest;
window.getPublishedServices = () => {
    if (typeof db === 'undefined') return Promise.resolve(null);
    if (!serviceRequest) {
        serviceRequest = Promise.resolve(db.from('content_items')
            .select('slug, title, excerpt, image_url, image_alt, nav_label, nav_visible')
            .eq('kind', 'service')
            .eq('status', 'published')
            .order('sort_order')
            .order('title')).then(({ data, error }) => {
            if (error || !Array.isArray(data)) {
                serviceRequest = null;
                return null;
            }
            return data;
        }).catch(() => {
            serviceRequest = null;
            return null;
        });
    }
    return serviceRequest;
};

window.updateTreatmentNavigation = async () => {
    const services = await window.getPublishedServices();
    if (!services) return;
    const visible = services.filter(item => item.nav_visible);
    document.querySelectorAll('.desktop-nav > ul, .mobile-nav nav > ul').forEach(list => {
        const entry = [...list.children].find(item => {
            const link = item.querySelector(':scope > a');
            return link && ['/services', '/services.html'].includes(new URL(link.href, location.href).pathname);
        });
        if (!entry) return;
        entry.classList.add('treatment-nav');
        entry.querySelector(':scope > .treatment-menu-toggle')?.remove();
        entry.querySelector(':scope > .treatment-submenu')?.remove();
        if (!visible.length) return;
        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'treatment-menu-toggle';
        toggle.setAttribute('aria-label', 'Tedavi menüsünü aç');
        toggle.setAttribute('aria-expanded', 'false');
        const submenu = document.createElement('ul');
        submenu.className = 'treatment-submenu';
        submenu.hidden = true;
        visible.forEach(item => {
            const child = document.createElement('li');
            const link = document.createElement('a');
            link.href = `/sayfa?slug=${encodeURIComponent(item.slug)}`;
            link.textContent = item.title;
            if (new URLSearchParams(location.search).get('slug') === item.slug) link.setAttribute('aria-current', 'page');
            child.append(link);
            submenu.append(child);
        });
        const close = () => {
            submenu.hidden = true;
            toggle.setAttribute('aria-expanded', 'false');
        };
        toggle.addEventListener('click', () => {
            const expanded = toggle.getAttribute('aria-expanded') === 'true';
            submenu.hidden = expanded;
            toggle.setAttribute('aria-expanded', String(!expanded));
        });
        entry.addEventListener('keydown', event => {
            if (event.key === 'Escape') {
                close();
                toggle.focus();
            }
        });
        entry.append(toggle, submenu);
    });
};
window.updateTreatmentNavigation();

document.querySelector('[data-site-footer]').innerHTML = `
    <footer class="site-footer"><div class="container footer-grid">
        <div><a class="brand footer-brand" href="index.html"><img class="brand-logo" src="https://static.wixstatic.com/media/376e77_1436319ffa2442c7b24601b456687130~mv2.png/v1/fill/w_648,h_160,al_c,q_90/logo.png" alt="Dr. Orhan Gümüş"></a><p data-cms="site.footer.tagline">Sağlığa ve iyi yaşama bütüncül bir bakış.</p></div>
        <div><h2>Keşfedin</h2><ul><li><a href="about.html">Hakkımda</a></li><li><a href="oneriler.html">Öneriler</a></li><li><a href="services.html">Tedaviler</a></li><li><a href="yayinlarim.html">Yayınlarım</a></li><li><a href="blog.html">Blog</a></li></ul></div>
        <div><h2>Bilgi</h2><ul><li><a href="sss.html">Sık sorulan sorular</a></li><li><a href="hazirlik-listesi.html">Görüşme hazırlığı</a></li><li><a href="privacy.html">Gizlilik ve çerezler</a></li><li><a href="contact.html">İletişim</a></li></ul></div>
        <div><h2>İletişim</h2><p><a href="tel:+905441878780" data-cms="site.phone" data-cms-href="site.phone" data-cms-href-format="tel">+90 (544) 187 87 80</a><br><a href="mailto:tabip.orhangumus@gmail.com" data-cms="site.email" data-cms-href="site.email" data-cms-href-format="mailto">tabip.orhangumus@gmail.com</a></p><a class="footer-link" href="contact.html">İletişim sayfası ↗</a></div>
    </div><div class="container footer-bottom"><span>© ${new Date().getFullYear()} Dr. Orhan Gümüş</span> <span data-cms="site.footer.bottom">Sağlıkla kalın.</span></div></footer>`;

(() => {
    const bar = document.querySelector('.footer-bottom');
    if (!bar || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    bar.classList.add('reveal-pending');
    new IntersectionObserver((entries, io) => {
        if (entries.some(e => e.isIntersecting)) { bar.classList.add('in'); io.disconnect(); }
    }, { threshold: 0.6 }).observe(bar);
})();

(() => {
    const header = document.querySelector('.site-header');
    if (!header) return;
    const hotspot = document.createElement('div');
    hotspot.className = 'header-hotspot';
    document.body.appendChild(hotspot);
    let hover = false;
    let autoReveal = false;
    let idleTimer = null;
    const isDesktop = () => !matchMedia('(max-width: 850px)').matches;
    const layout = () => window.__layoutSettings || {};
    const update = () => header.classList.toggle('is-away', scrollY > (layout().hideAfterScroll ?? 140) && !hover && !autoReveal && !header.contains(document.activeElement));
    const scheduleAutoReveal = () => {
        clearTimeout(idleTimer);
        if (!isDesktop()) return;
        idleTimer = setTimeout(() => {
            if (scrollY > (layout().hideAfterScroll ?? 140) && !hover && header.classList.contains('is-away')) {
                header.classList.add('is-auto-reveal');
                autoReveal = true;
                update();
            }
        }, (layout().idleSeconds ?? 3) * 1000);
    };
    hotspot.addEventListener('mouseenter', () => { hover = true; clearTimeout(idleTimer); update(); });
    header.addEventListener('mouseenter', () => { hover = true; clearTimeout(idleTimer); update(); });
    header.addEventListener('mouseleave', () => { hover = false; update(); });
    header.addEventListener('focusout', () => setTimeout(update));
    hotspot.addEventListener('mouseleave', () => { if (!header.matches(':hover')) { hover = false; update(); } });
    addEventListener('scroll', () => {
        header.classList.remove('is-auto-reveal');
        autoReveal = false;
        update();
        scheduleAutoReveal();
    }, { passive: true });
    update();
    scheduleAutoReveal();
})();

document.body.insertAdjacentHTML('beforeend', `<a class="whatsapp-float" href="${whatsappUrl}" data-cms-href="site.whatsapp" data-cms-href-format="wa" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp ile yazın (yeni sekmede açılır)">WhatsApp</a>`);

function openLinkedArticle() {
    const fragment = location.hash.slice(1);
    const oldBlogLinks = { beslenme: 'beslenme', hareket: 'hareket', dinlenme: 'uyku' };
    if (currentPage === 'blog.html' && Object.hasOwn(oldBlogLinks, fragment)) {
        location.replace(`oneriler.html#${oldBlogLinks[fragment]}`);
        return;
    }
    const target = document.getElementById(fragment);
    const details = target?.querySelector('details');
    if (details) details.open = true;
}

window.addEventListener('hashchange', openLinkedArticle);
openLinkedArticle();

document.querySelector('[data-print]')?.addEventListener('click', () => window.print());

// Sayfa sonu iletişim bandı ve tedavi sayfalarında diğer uygulamalar.
const treatmentPages = [
    ['tedavi-hacamat.html', 'Hacamat'],
    ['tedavi-suluk.html', 'Sülük tedavisi'],
    ['tedavi-akupunktur.html', 'Akupunktur'],
    ['tedavi-prp.html', 'PRP'],
    ['tedavi-iv.html', 'IV terapiler'],
    ['tedavi-ozon.html', 'Ozon uygulamaları']
];
const footerHost = document.querySelector('[data-site-footer]');
if (footerHost && currentPage.startsWith('tedavi-')) {
    footerHost.insertAdjacentHTML('beforebegin', `
    <section class="related-section"><div class="container"><h2>Diğer uygulamalar</h2><ul class="related-list">${treatmentPages.filter(([url]) => url !== currentPage).map(([url, label]) => `<li><a href="${url}">${label} <span aria-hidden="true">↗</span></a></li>`).join('')}</ul></div></section>`);
}
if (footerHost && !document.querySelector('.cta-band') && !['contact.html', '404.html', 'hazirlik-listesi.html'].includes(currentPage)) {
    footerHost.insertAdjacentHTML('beforebegin', `
    <section class="cta-band"><div class="container cta-inner"><div><p class="eyebrow light">RANDEVU VE BİLGİ</p><h2>Sorularınız için bize ulaşın.</h2></div><div class="cta-actions"><a class="button button-gold" href="contact.html#randevu">Randevu talebi</a><a class="button button-outline" href="tel:+905441878780" data-cms-href="site.phone" data-cms-href-format="tel">Ara</a><a class="button button-outline" href="${whatsappUrl}" data-cms-href="site.whatsapp" data-cms-href-format="wa" target="_blank" rel="noopener noreferrer">WhatsApp</a></div></div></section>`);
}

if (['blog.html', 'sss.html', 'privacy.html'].includes(currentPage)) {
    const script = document.createElement('script');
    script.src = 'js/page-extras.js';
    script.defer = true;
    document.head.append(script);
}