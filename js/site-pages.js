(() => {
    const host = document.querySelector('[data-dynamic-page]');
    if (!host) return;

    const titleHost = document.querySelector('[data-dynamic-page-title]');
    const slug = new URLSearchParams(location.search).get('slug')?.trim().toLowerCase();

    const safeUrl = url => {
        if (typeof url !== 'string') return null;
        const value = url.trim();
        if (!value) return null;
        if (/^(https?:|mailto:|tel:)/i.test(value)) return value;
        if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return null;
        return value;
    };

    const addText = (tag, text, className) => {
        const node = document.createElement(tag);
        if (className) node.className = className;
        node.textContent = /^H[1-3]$/.test(tag) && typeof CMS.normalizeHeading === 'function' ? CMS.normalizeHeading(text || '') : text || '';
        return node;
    };

    const renderParagraphs = value => String(value || '').split(/\n{2,}/).filter(Boolean).map(part => {
        const p = document.createElement('p');
        part.split('\n').forEach((line, index) => {
            if (index) p.append(document.createElement('br'));
            p.append(document.createTextNode(line));
        });
        return p;
    });

    const renderBlock = block => {
        const type = block?.type || 'text';
        if (type === 'hero') {
            const section = document.createElement('div');
            section.className = 'dynamic-hero';
            section.append(addText('h2', block.title));
            section.append(...renderParagraphs(block.body));
            const url = safeUrl(block.buttonUrl);
            if (block.buttonLabel && url) {
                const link = document.createElement('a');
                link.className = 'button button-gold';
                link.href = url;
                link.textContent = block.buttonLabel;
                section.append(link);
            }
            return section;
        }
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
                if (!item?.trim()) return;
                list.append(addText('li', item));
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

    const renderNotFound = () => {
        if (titleHost) titleHost.textContent = 'Sayfa bulunamadı';
        document.title = 'Sayfa bulunamadı | Dr. Orhan Gümüş';
        host.replaceChildren(addText('p', 'Bu sayfa yayında değil veya kaldırılmış.', 'notice'));
    };

    const loadPage = async pageSlug => {
        const dynamicResult = await db.from('content_items')
            .select('kind, title, excerpt, body, seo_title, seo_description')
            .eq('slug', pageSlug)
            .eq('status', 'published')
            .maybeSingle();
        if (!dynamicResult.error && dynamicResult.data) {
            return {
                title: dynamicResult.data.title,
                description: dynamicResult.data.seo_description || dynamicResult.data.excerpt || '',
                blocks: Array.isArray(dynamicResult.data.body) ? dynamicResult.data.body : [],
                seoTitle: dynamicResult.data.seo_title || dynamicResult.data.title
            };
        }

        const legacyResult = await db.from('site_content').select('value').eq('key', 'cms.pages').maybeSingle();
        if (legacyResult.error) return null;
        const pages = Array.isArray(legacyResult.data?.value) ? legacyResult.data.value : [];
        return pages.find(item => item.slug === pageSlug && item.status === 'published') || null;
    };

    const render = async () => {
        if (!slug) return renderNotFound();
        const page = await loadPage(slug);
        if (!page) return renderNotFound();

        const pageTitle = typeof CMS.normalizeHeading === 'function' ? CMS.normalizeHeading(page.title) : page.title;
        if (titleHost) titleHost.textContent = pageTitle;
        document.title = `${page.seoTitle || pageTitle} | Dr. Orhan Gümüş`;
        const description = document.querySelector('meta[name="description"]');
        if (description && page.description) description.setAttribute('content', page.description);

        const fragment = document.createDocumentFragment();
        (page.blocks || []).forEach(block => fragment.append(renderBlock(block)));
        host.replaceChildren(fragment);
    };

    render();
})();
