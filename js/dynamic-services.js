(() => {
    const containers = [...document.querySelectorAll('[data-cms-list="services.items"], [data-cms-list="home.services"]')];
    if (!containers.length) return;

    const views = containers.map(container => ({
        container,
        templates: [...container.querySelectorAll(':scope > [data-cms-item]')]
    })).filter(view => view.templates.length);

    const renderDynamicServices = async () => {
        const data = typeof window.getPublishedServices === 'function'
            ? await window.getPublishedServices()
            : (await db.from('content_items')
                .select('slug, title, excerpt, image_url, image_alt, nav_label')
                .eq('kind', 'service')
                .eq('status', 'published')
                .order('sort_order')
                .order('title')).data;
        if (!data) return;

        views.forEach(({ container, templates }) => {
            const items = container.dataset.cmsList === 'home.services' ? data.slice(0, 3) : data;
            container.replaceChildren(...items.map((item, index) => {
                const template = templates.find(node => {
                    const link = node.matches('[data-cms-field-href]') ? node : node.querySelector('[data-cms-field-href]');
                    return link?.getAttribute('href') === `${item.slug}.html`;
                });
                const node = (template || templates[0]).cloneNode(true);
                const fields = {
                    category: item.nav_label || 'TEDAVİ',
                    title: item.title,
                    text: item.excerpt || '',
                    imageAlt: item.image_alt || '',
                    url: `/sayfa?slug=${encodeURIComponent(item.slug)}`
                };
                if (item.image_url || !template) fields.image = item.image_url || '';
                CMS.fillItem(node, fields, index);
                return node;
            }));
        });
    };

    document.addEventListener('cms:ready', renderDynamicServices);
    renderDynamicServices();
})();
