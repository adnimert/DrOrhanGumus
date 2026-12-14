const mapBox = document.querySelector('[data-map]');

mapBox.querySelector('[data-map-load]').addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.src = mapBox.dataset.src;
    frame.title = 'Muayenehane konumu, Google Haritalar';
    frame.loading = 'lazy';
    frame.referrerPolicy = 'no-referrer-when-downgrade';
    mapBox.replaceChildren(frame);
});
