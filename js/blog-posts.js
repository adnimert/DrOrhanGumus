(async () => {
    const host = document.querySelector('[data-dynamic-posts]');
    if (!host) return;

    const { data, error } = await db.from('posts')
        .select('slug, title, excerpt, body, image_url, category')
        .eq('status', 'published')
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
        const content = make('div');
        if (post.category) content.append(make('p', { class: 'eyebrow', text: post.category.toLocaleUpperCase('tr') }));
        content.append(make('h2', { text: post.title }));
        if (post.excerpt) content.append(make('p', { text: post.excerpt }));
        const paragraphs = post.body.split(/\n{2,}/).map(part => part.trim()).filter(Boolean);
        if (paragraphs.length) {
            content.append(make('details', {},
                make('summary', { text: 'Yazının devamını okuyun' }),
                ...paragraphs.map(text => make('p', { text }))));
        }
        const article = make('article', { class: 'article-entry', id: post.slug });
        if (post.image_url?.startsWith('https://')) {
            article.append(make('img', { src: post.image_url, alt: '', loading: 'lazy' }));
        }
        article.append(content);
        host.append(article);
    }
})();
