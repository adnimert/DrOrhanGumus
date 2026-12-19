(() => {
    const container = document.querySelector('[data-cms-list="services.items"]');
    if (!container) return;

    const template = container.querySelector(':scope > [data-cms-item]');
    if (!template) return;

    let renderInFlight = false;

    const renderDynamicServices = async () => {
        if (renderInFlight) return;
        renderInFlight = true;
        try {
            const { data, error } = await db.from('content_items')
                .select('slug, title, excerpt, image_url, image_alt, nav_label')
                .eq('kind', 'service')
                .eq('status', 'published')
                .order('sort_order')
                .order('title');
            if (error || !Array.isArray(data) || !data.length) return;

            const legacyServiceUrls = {
                'tedavi-hacamat': 'tedavi-hacamat.html',
                'tedavi-suluk': 'tedavi-suluk.html',
                'tedavi-akupunktur': 'tedavi-akupunktur.html',
                'tedavi-prp': 'tedavi-prp.html',
                'tedavi-iv': 'tedavi-iv.html',
                'tedavi-ozon': 'tedavi-ozon.html'
            };
            const items = data.map(item => ({
                category: item.nav_label || 'TEDAVİ',
                title: item.title,
                text: item.excerpt || '',
                image: item.image_url || '',
                imageAlt: item.image_alt || '',
                url: legacyServiceUrls[item.slug] || `sayfa.html?slug=${encodeURIComponent(item.slug)}`
            }));
            container.replaceChildren(...items.map((item, index) => {
                const node = template.cloneNode(true);
                CMS.fillItem(node, item, index);
                return node;
            }));
        } finally {
            renderInFlight = false;
        }
    };

    document.addEventListener('cms:ready', renderDynamicServices);
    renderDynamicServices();
})();
