(() => {
    const host = document.querySelector('[data-dynamic-page]');
    if (!host) return;

    const titleHost = document.querySelector('[data-dynamic-page-title]');
    const params = new URLSearchParams(location.search);
    const slug = params.get('slug')?.trim().toLowerCase();
    const previewRequested = params.get('preview') === '1';
    if (previewRequested) {
        const robots = document.querySelector('meta[name="robots"]') || document.head.appendChild(document.createElement('meta'));
        robots.setAttribute('name', 'robots');
        robots.setAttribute('content', 'noindex, nofollow');
    }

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
            const imageUrl = typeof block.url === 'string' && /^(https:\/\/|\/(?!\/)|images\/)/i.test(block.url) ? block.url : '';
            if (imageUrl || block.slot) {
                const image = Object.assign(document.createElement('img'), { alt: block.alt || '' });
                if (imageUrl) image.src = imageUrl;
                if (block.slot) image.dataset.cmsImage = block.slot;
                figure.append(image);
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
        let previewAdmin = false;
        if (previewRequested) {
            const { data, error } = await db.rpc('is_admin');
            previewAdmin = !error && data === true;
        }
        let query = db.from('content_items')
            .select('kind, title, excerpt, body, status, seo_title, seo_description')
            .eq('slug', pageSlug);
        if (!previewAdmin) query = query.eq('status', 'published');
        const dynamicResult = await query.maybeSingle();
        if (!dynamicResult.error && dynamicResult.data) {
            return {
                kind: dynamicResult.data.kind,
                status: dynamicResult.data.status,
                title: dynamicResult.data.title,
                description: dynamicResult.data.seo_description || dynamicResult.data.excerpt || '',
                blocks: Array.isArray(dynamicResult.data.body) ? dynamicResult.data.body : [],
                seoTitle: dynamicResult.data.seo_title || dynamicResult.data.title
            };
        }

        const legacyResult = await db.from('site_content').select('value').eq('key', 'cms.pages').maybeSingle();
        if (legacyResult.error) return null;
        const pages = Array.isArray(legacyResult.data?.value) ? legacyResult.data.value : [];
        return pages.find(item => item.slug === pageSlug && (previewAdmin || item.status === 'published')) || null;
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

        const blocks = page.blocks || [];
        const legacyImages = slug === 'tedavi-hacamat' ? [
            { type: 'image', slot: 'tedavi.hacamat.clinic', url: '/images/hacamat-klinik-hazirlik.jpg', alt: 'Hacamat uygulaması öncesinde kullanılan tıbbi malzemeler' },
            { type: 'image', slot: 'tedavi.hacamat.cups', url: '/images/hacamat-kupa-setleri.jpg', alt: 'Farklı boylarda kuru ve yaş kupa setleri' }
        ].filter(image => !blocks.some(block => block.type === 'image' && block.slot === image.slot)) : [];
        const fragment = document.createDocumentFragment();
        if (previewRequested && page.status === 'draft') fragment.append(addText('p', 'Taslak önizlemesi', 'notice'));
        blocks.forEach((block, index) => {
            if (index && block.type === 'heading' && legacyImages[0]?.slot === 'tedavi.hacamat.clinic') fragment.append(renderBlock(legacyImages.shift()));
            if (block.type === 'faq' && legacyImages[0]?.slot === 'tedavi.hacamat.cups') fragment.append(renderBlock(legacyImages.shift()));
            fragment.append(renderBlock(block));
        });
        legacyImages.forEach(image => fragment.append(renderBlock(image)));

        const oldHacamatIds = {
            1: 'hacamat-nedir', 2: 'destek-durumlari', 3: 'kimlere-yapilmaz',
            4: 'oncesi-sonrasi', 5: 'zamanlama', 7: 'uygulama-noktalari',
            8: 'kupa-farklari', 9: 'hacamat-sss'
        };
        const headings = [...fragment.querySelectorAll('h2')];
        const usedIds = new Set();
        headings.forEach(heading => {
            const text = heading.textContent.trim();
            const number = text.match(/^(\d+)\./)?.[1];
            let id = slug === 'tedavi-hacamat' && number ? oldHacamatIds[number] : '';
            if (slug === 'tedavi-hacamat' && text === 'Hacamatın tarihçesi') id = 'hacamat-tarihce';
            if (slug === 'tedavi-hacamat' && text === 'Hacamat nasıl yapılır?') id = 'hacamat-nasil-yapilir';
            if (!id) id = text.toLocaleLowerCase('tr').replace(/[çğıöşü]/g, character => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' })[character]).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'bolum';
            const base = id;
            let suffix = 2;
            while (usedIds.has(id)) id = `${base}-${suffix++}`;
            usedIds.add(id);
            heading.id = id;
        });
        const sections = headings.filter(heading => /^\d+\./.test(heading.textContent.trim()));
        if (sections.length >= 4) {
            const nav = document.createElement('nav');
            nav.className = 'topic-nav';
            nav.setAttribute('aria-label', 'Sayfa konuları');
            sections.forEach(heading => {
                const link = document.createElement('a');
                link.href = `#${heading.id}`;
                link.textContent = heading.textContent.replace(/^\d+\.\s*/, '');
                nav.append(link);
            });
            fragment.prepend(nav);
        }
        host.replaceChildren(fragment);
        if (location.hash) {
            try { document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView(); } catch {}
        }

        if (page.kind === 'service' && typeof window.getPublishedServices === 'function') {
            window.getPublishedServices().then(services => {
                const related = services?.filter(item => item.slug !== slug) || [];
                const footer = document.querySelector('[data-site-footer]');
                if (!related.length || !footer) return;
                const section = document.createElement('section');
                section.className = 'related-section';
                const container = document.createElement('div');
                container.className = 'container';
                container.append(addText('h2', 'Diğer uygulamalar'));
                const list = document.createElement('ul');
                list.className = 'related-list';
                related.forEach(item => {
                    const entry = document.createElement('li');
                    const link = document.createElement('a');
                    link.href = `/sayfa?slug=${encodeURIComponent(item.slug)}`;
                    link.textContent = item.title;
                    entry.append(link);
                    list.append(entry);
                });
                container.append(list);
                section.append(container);
                footer.parentNode.insertBefore(section, document.querySelector('.cta-band') || footer);
            });
        }

        const images = [...host.querySelectorAll('img[data-cms-image]')];
        if (images.length) {
            const { data } = await db.from('site_images').select('slot, image_url, alt, focus_y')
                .in('slot', [...new Set(images.map(image => image.dataset.cmsImage))])
                .eq('active', true).order('sort_order');
            images.forEach(image => {
                const saved = data?.find(item => item.slot === image.dataset.cmsImage);
                if (!saved) return;
                image.src = saved.image_url;
                image.alt = saved.alt;
                image.style.objectPosition = `50% ${saved.focus_y}%`;
            });
        }
    };

    render();
})();
