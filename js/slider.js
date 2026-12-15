(async () => {
    const SLIDE_MS = 30000;
    const MOVE_MS = 800;

    const host = document.querySelector('[data-slider-slot]');
    if (!host) return;

    const { data, error } = await db.from('site_images')
        .select('image_url, alt, focus_y, zoom')
        .eq('slot', host.dataset.sliderSlot)
        .eq('active', true)
        .order('sort_order', { ascending: true });
    if (error || !data?.length) return;

    const make = (tag, attrs = {}) => {
        const node = document.createElement(tag);
        for (const [key, value] of Object.entries(attrs)) {
            if (key === 'text') node.textContent = value;
            else node.setAttribute(key, value);
        }
        return node;
    };

    const slides = data.map(item => {
        const img = make('img', { alt: item.alt, decoding: 'async' });
        img.src = item.image_url;
        img.style.objectPosition = `50% ${item.focus_y}%`;
        img.style.transformOrigin = `50% ${item.focus_y}%`;
        img.style.transform = `scale(${item.zoom / 100})`;
        const slide = make('div', { class: 'slide' });
        slide.append(img);
        return slide;
    });

    const stage = make('div', { class: 'hero-slides' });
    stage.append(slides[0]);
    host.prepend(stage);
    await slides[0].firstChild.decode().catch(() => {});
    host.classList.add('has-slides');

    if (slides.length < 2) return;

    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let index = 0;
    let paused = reducedMotion;
    let timer = null;
    let moving = false;

    const dots = slides.map((_, i) => {
        const dot = make('button', { type: 'button', class: 'hero-dot', 'aria-label': `Fotoğraf ${i + 1}` });
        dot.addEventListener('click', () => goTo(i));
        return dot;
    });
    const pauseButton = make('button', { type: 'button', class: 'hero-pause' });
    const controls = make('div', { class: 'hero-controls' });
    const dotsBox = make('div', { class: 'hero-dots' });
    dotsBox.append(...dots);
    controls.append(dotsBox, pauseButton);
    host.append(controls);

    const refreshControls = () => {
        dots.forEach((dot, i) => dot.setAttribute('aria-current', String(i === index)));
        pauseButton.textContent = paused ? 'Oynat' : 'Duraklat';
        pauseButton.setAttribute('aria-label', paused ? 'Fotoğraf geçişini başlat' : 'Fotoğraf geçişini durdur');
    };

    const schedule = () => {
        clearTimeout(timer);
        if (!paused) timer = setTimeout(() => goTo((index + 1) % slides.length), SLIDE_MS);
    };

    async function goTo(next) {
        if (moving || next === index) return;
        moving = true;
        const current = slides[index];
        const upcoming = slides[next];
        await upcoming.firstChild.decode().catch(() => {});
        stage.append(upcoming);
        const options = { duration: reducedMotion ? 0 : MOVE_MS, easing: 'ease-in-out', fill: 'forwards' };
        upcoming.animate([{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], options);
        const leaving = current.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-100%)' }], options);
        await leaving.finished;
        current.remove();
        current.getAnimations().forEach(animation => animation.cancel());
        upcoming.getAnimations().forEach(animation => animation.cancel());
        index = next;
        moving = false;
        refreshControls();
        schedule();
    }

    pauseButton.addEventListener('click', () => {
        paused = !paused;
        refreshControls();
        schedule();
    });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) clearTimeout(timer);
        else schedule();
    });

    refreshControls();
    schedule();
})();
