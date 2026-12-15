(async () => {
    const DEFAULT_SECONDS = 30;
    const MOVE_MS = 800;
    const SWIPE_PX = 50;

    const host = document.querySelector('[data-slider-slot]');
    if (!host) return;

    const slot = host.dataset.sliderSlot;
    const [{ data, error }, { data: setting }] = await Promise.all([
        db.from('site_images')
            .select('image_url, alt, focus_y, zoom')
            .eq('slot', slot)
            .eq('active', true)
            .order('sort_order', { ascending: true }),
        db.from('site_content').select('value').eq('key', `${slot}.interval`).maybeSingle()
    ]);
    if (error || !data?.length) return;

    const seconds = Number(setting?.value);
    const SLIDE_MS = (Number.isFinite(seconds) && seconds >= 3 && seconds <= 120 ? seconds : DEFAULT_SECONDS) * 1000;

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

    const multiple = slides.length > 1;
    const prevButton = make('button', { type: 'button', class: 'hero-arrow hero-arrow-prev', 'aria-label': 'Önceki fotoğraf', text: '‹' });
    const nextButton = make('button', { type: 'button', class: 'hero-arrow hero-arrow-next', 'aria-label': 'Sonraki fotoğraf', text: '›' });
    host.append(prevButton, nextButton);
    if (!multiple) {
        for (const button of [prevButton, nextButton]) {
            button.hidden = true;
            button.disabled = true;
        }
        return;
    }

    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let index = 0;
    let timer = null;
    let moving = false;

    const dots = slides.map((_, i) => {
        const dot = make('button', { type: 'button', class: 'hero-dot', 'aria-label': `Fotoğraf ${i + 1}` });
        dot.addEventListener('click', () => goTo(i, i > index ? 1 : -1));
        return dot;
    });
    const controls = make('div', { class: 'hero-controls' });
    const dotsBox = make('div', { class: 'hero-dots' });
    dotsBox.append(...dots);
    controls.append(dotsBox);
    host.append(controls);

    const refreshControls = () => {
        dots.forEach((dot, i) => dot.setAttribute('aria-current', String(i === index)));
    };

    const step = dir => goTo((index + dir + slides.length) % slides.length, dir);

    const schedule = () => {
        clearTimeout(timer);
        if (!reducedMotion) timer = setTimeout(() => step(1), SLIDE_MS);
    };

    async function goTo(next, dir = 1) {
        if (moving || next === index) return;
        moving = true;
        const current = slides[index];
        const upcoming = slides[next];
        await upcoming.firstChild.decode().catch(() => {});
        stage.append(upcoming);
        const options = { duration: reducedMotion ? 0 : MOVE_MS, easing: 'ease-in-out', fill: 'forwards' };
        upcoming.animate([{ transform: `translateX(${dir * 100}%)` }, { transform: 'translateX(0)' }], options);
        const leaving = current.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-dir * 100}%)` }], options);
        await leaving.finished;
        current.remove();
        current.getAnimations().forEach(animation => animation.cancel());
        upcoming.getAnimations().forEach(animation => animation.cancel());
        index = next;
        moving = false;
        refreshControls();
        schedule();
    }

    prevButton.addEventListener('click', () => step(-1));
    nextButton.addEventListener('click', () => step(1));

    let startX = 0;
    let startY = 0;
    host.addEventListener('touchstart', event => {
        startX = event.touches[0].clientX;
        startY = event.touches[0].clientY;
    }, { passive: true });
    host.addEventListener('touchend', event => {
        const dx = event.changedTouches[0].clientX - startX;
        const dy = event.changedTouches[0].clientY - startY;
        if (Math.abs(dx) >= SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
    }, { passive: true });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) clearTimeout(timer);
        else schedule();
    });

    refreshControls();
    schedule();
})();
