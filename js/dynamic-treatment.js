(() => {
    const host = document.querySelector('.treatment-content');
    if (!host) return;

    const legacySlugs = {
        'tedavi-hacamat.html': 'tedavi-hacamat',
        'tedavi-suluk.html': 'tedavi-suluk',
        'tedavi-akupunktur.html': 'tedavi-akupunktur',
        'tedavi-prp.html': 'tedavi-prp',
        'tedavi-iv.html': 'tedavi-iv',
        'tedavi-ozon.html': 'tedavi-ozon'
    };
    const fileName = location.pathname.split('/').pop();
    const slug = legacySlugs[fileName];
    if (!slug) return;

    let renderInFlight = false;

    const addText = (tag, text, className) => {
        const node = document.createElement(tag);
        if (className) node.className = className;
        node.textContent = typeof CMS?.normalizeHeading === 'function' && /^H[1-3]$/.test(tag)
            ? CMS.normalizeHeading(text || '')
            : text || '';
        return node;
    };

    const renderParagraphs = value => String(value || '').split(/\n{2,}/).filter(Boolean).map(part => {
        const paragraph = document.createElement('p');
        part.split('\n').forEach((line, index) => {
            if (index) paragraph.append(document.createElement('br'));
            paragraph.append(document.createTextNode(line));
        });
        return paragraph;
    });

    const safeUrl = value => {
        if (typeof value !== 'string') return null;
        const url = value.trim();
        if (!url) return null;
        if (/^(https?:|mailto:|tel:)/i.test(url)) return url;
        if (/^[a-z][a-z0-9+.-]*:/i.test(url)) return null;
        return url;
    };

    const renderBlock = block => {
        const type = block?.type || 'text';
        if (type === 'heading') return addText('h2', block.title);
        if (type === 'paragraph') {
            const fragment = document.createDocumentFragment();
            if (block.title) fragment.append(addText('h2', block.title));
            fragment.append(...renderParagraphs(block.body));
            return fragment;
        }
        if (type === 'list') {
            const section = document.createElement('div');
            section.className = 'dynamic-list';
            if (block.title) section.append(addText('h2', block.title));
            const list = document.createElement('ul');
            (block.items || []).forEach(item => {
                if (item?.trim()) list.append(addText('li', item));
            });
            section.append(list);
            return section;
        }
        if (type === 'faq') {
            const section = document.createElement('div');
            section.className = 'faq-list';
            if (block.title) section.append(addText('h2', block.title));
            (block.items || []).forEach(item => {
                if (!item?.question) return;
                const details = document.createElement('details');
                details.append(addText('summary', item.question));
                details.append(...renderParagraphs(item.answer));
                section.append(details);
            });
            return section;
        }
        if (type === 'image') {
            const figure = document.createElement('figure');
            figure.className = 'dynamic-image';
            if (block.url?.startsWith('https://')) {
                figure.append(Object.assign(document.createElement('img'), { src: block.url, alt: block.alt || '' }));
            }
            if (block.caption) figure.append(addText('figcaption', block.caption));
            return figure;
        }
        if (type === 'button') {
            const url = safeUrl(block.url);
            if (!url || !block.label) return document.createDocumentFragment();
            const link = document.createElement('a');
            link.className = 'text-link';
            link.href = url;
            link.textContent = block.label;
            return link;
        }
        const section = document.createElement('div');
        if (block.title) section.append(addText('h2', block.title));
        section.append(...renderParagraphs(block.body));
        return section;
    };

    const renderDynamicTreatment = async () => {
        if (renderInFlight) return;
        renderInFlight = true;
        try {
            const { data, error } = await db
                .from('content_items')
                .select('title, excerpt, body, seo_title, seo_description')
                .eq('slug', slug)
                .eq('kind', 'service')
                .eq('status', 'published')
                .maybeSingle();
            if (error || !data || !Array.isArray(data.body) || !data.body.length) return;

            if (data.seo_title) document.title = `${data.seo_title} | Dr. Orhan Gümüş`;
            const description = document.querySelector('meta[name="description"]');
            if (description) description.setAttribute('content', data.seo_description || data.excerpt || '');

            const fragment = document.createDocumentFragment();
            data.body.forEach(block => fragment.append(renderBlock(block)));
            host.replaceChildren(fragment);
        } finally {
            renderInFlight = false;
        }
    };

    document.addEventListener('cms:ready', renderDynamicTreatment);
    renderDynamicTreatment();
})();
