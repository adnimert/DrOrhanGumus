(async () => {
    const host = document.querySelector('[data-dynamic-posts]');
    if (!host) return;
    const summary = host.dataset.summary || 'Yazının devamını okuyun';

    const { data, error } = await db.from('posts')
        .select('slug, title, excerpt, body, image_url, image_alt, category')
        .eq('status', 'published')
        .eq('section', host.dataset.section || 'blog')
        .order('published_at', { ascending: false });
    if (error || !data?.length) return;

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
        if (blocks.length) content.append(make('details', {}, make('summary', { text: summary }), ...blocks));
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
