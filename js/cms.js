(async () => {
    const CACHE_KEY = 'site-content-v1';

    // Tek görsel alanları: panelde ilk etkin fotoğraf, sayfadaki yedek görselin yerine geçer.
    async function applyImages() {
        const targets = [...document.querySelectorAll('img[data-cms-image]')];
        if (!targets.length) return;
        const { data, error } = await db.from('site_images')
            .select('slot, image_url, alt, focus_y')
            .in('slot', [...new Set(targets.map(img => img.dataset.cmsImage))])
            .eq('active', true)
            .order('sort_order', { ascending: true });
        if (error || !data) return;
        for (const img of targets) {
            const item = data.find(row => row.slot === img.dataset.cmsImage);
            if (!item) continue;
            img.src = item.image_url;
            img.alt = item.alt;
            img.style.objectPosition = `50% ${item.focus_y}%`;
        }
    }
    applyImages();

    const bindings = [];
    for (const el of document.querySelectorAll('[data-cms],[data-cms-href]')) {
        bindings.push({
            kind: 'simple',
            el,
            textKey: el.dataset.cms,
            hrefKey: el.dataset.cmsHref,
            hrefFormat: el.dataset.cmsHrefFormat,
            type: el.dataset.cmsType,
            defaultNodes: [...el.childNodes].map(node => node.cloneNode(true)),
            defaultHref: el.getAttribute('href'),
            textApplied: false,
            hrefApplied: false
        });
    }
    for (const container of document.querySelectorAll('[data-cms-list]')) {
        if (['home.services', 'services.items'].includes(container.dataset.cmsList)) continue;
        const originals = [...container.querySelectorAll(':scope > [data-cms-item]')];
        if (!originals.length) continue;
        bindings.push({ kind: 'list', container, key: container.dataset.cmsList, template: originals[0].cloneNode(true), originals, applied: false });
    }
    if (!bindings.length) return;

    function hrefFor(b, map) {
        const value = map[b.hrefKey];
        if (typeof value !== 'string' || !value.trim()) return null;
        switch (b.hrefFormat) {
            case 'tel':
                return 'tel:' + value.replace(/[^0-9+]/g, '');
            case 'mailto':
                return 'mailto:' + value.trim();
            case 'wa': {
                let message = map['site.whatsapp.message'];
                if (typeof message !== 'string') {
                    try { message = new URL(b.defaultHref).searchParams.get('text'); } catch { message = null; }
                }
                return `https://wa.me/${value.replace(/\D/g, '')}` + (message ? `?text=${encodeURIComponent(message)}` : '');
            }
            default:
                return CMS.safeUrl(value);
        }
    }

    function apply(map) {
        for (const b of bindings) {
            if (b.kind === 'list') {
                const value = map[b.key];
                if (Array.isArray(value)) {
                    b.container.replaceChildren(...value.map((item, index) => {
                        const node = (b.originals[index] ?? b.template).cloneNode(true);
                        CMS.fillItem(node, item ?? {}, index);
                        return node;
                    }));
                    b.applied = true;
                } else if (b.applied) {
                    b.container.replaceChildren(...b.originals);
                    b.applied = false;
                }
                continue;
            }
            const text = b.textKey ? map[b.textKey] : undefined;
            if (typeof text === 'string') {
                if (b.type === 'paragraphs') CMS.setParagraphs(b.el, text);
                else if (b.type === 'lines') CMS.setLines(b.el, text);
                else CMS.setText(b.el, text);
                b.textApplied = true;
            } else if (b.textApplied) {
                b.el.replaceChildren(...b.defaultNodes.map(node => node.cloneNode(true)));
                b.textApplied = false;
            }
            const href = b.hrefKey ? hrefFor(b, map) : null;
            if (href) {
                b.el.setAttribute('href', href);
                b.hrefApplied = true;
            } else if (b.hrefApplied) {
                if (b.defaultHref === null) b.el.removeAttribute('href');
                else b.el.setAttribute('href', b.defaultHref);
                b.hrefApplied = false;
            }
        }
        window.cmsContent = map;
        window.applySiteTheme?.(map);
        window.applySiteLayout?.(map);
        document.dispatchEvent(new CustomEvent('cms:ready', { detail: map }));
    }

    try {
        const cached = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null');
        if (cached && typeof cached === 'object') apply(cached);
    } catch { /* geçersiz önbellek yok sayılır */ }

    const { data, error } = await db.from('site_content').select('key, value');
    if (error || !data) return;
    const map = Object.fromEntries(data.map(row => [row.key, row.value]));
    try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(map));
    } catch { /* depolama dolu veya kapalı */ }
    apply(map);
})();
