(async () => {
    const host = document.querySelector('[data-dynamic-posts]');
    if (!host) return;
    const summary = host.dataset.summary || 'Yazının devamını okuyun';

    const section = host.dataset.section || 'blog';
    const fetchPosts = columns => db.from('posts')
        .select(columns)
        .eq('status', 'published')
        .eq('section', section)
        .order('published_at', { ascending: false });

    let { data, error } = await fetchPosts('slug, title, excerpt, body, image_url, image_alt, category, source_url');
    if (error && (error.code === '42703' || String(error.message).includes('source_url'))) {
        ({ data, error } = await fetchPosts('slug, title, excerpt, body, image_url, image_alt, category'));
    }
    if (error || !data?.length) return;
    document.querySelector('[data-empty]')?.remove();

    const make = (tag, attrs = {}, ...children) => {
        const node = document.createElement(tag);
        for (const [key, value] of Object.entries(attrs)) {
            if (key === 'text') node.textContent = value;
            else node.setAttribute(key, value);
        }
        node.append(...children);
        return node;
    };

    for (const post of data) {
        // Panele aktarılmış yazının sayfadaki sabit kopyası kaldırılır.
        const duplicate = document.getElementById(post.slug);
        if (duplicate && !host.contains(duplicate)) duplicate.remove();

        const content = make('div');
        if (post.category) content.append(make('p', { class: 'eyebrow', text: post.category.toLocaleUpperCase('tr') }));
        content.append(make('h2', { text: post.title }));
        if (post.excerpt) content.append(make('p', { text: post.excerpt }));
        const blocks = CMS.renderBlocks(post.body);
        const source = post.source_url?.startsWith('https://')
            ? make('p', { class: 'source-line' }, make('a', { class: 'text-link', href: post.source_url, target: '_blank', rel: 'noopener noreferrer', text: 'Kaynak ↗' }))
            : null;
        if (blocks.length) content.append(make('details', {}, make('summary', { text: summary }), ...blocks, ...(source ? [source] : [])));
        else if (source) content.append(source);
        const article = make('article', { class: 'article-entry', id: post.slug });
        if (post.image_url?.startsWith('https://')) {
            article.append(make('img', { src: post.image_url, alt: post.image_alt ?? '', loading: 'lazy' }));
        }
        article.append(content);
        host.append(article);
    }

    const target = location.hash ? document.getElementById(location.hash.slice(1)) : null;
    if (target) {
        const details = target.querySelector('details');
        if (details) details.open = true;
        target.scrollIntoView();
    }
})();
