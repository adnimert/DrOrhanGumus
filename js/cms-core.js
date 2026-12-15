// Ortak yardımcılar: genel sayfalardaki cms.js ve admin panelindeki sayfa düzenleyici kullanır.
const CMS = (() => {
    const safeUrl = value => {
        if (typeof value !== 'string') return null;
        const url = value.trim();
        if (!url) return null;
        if (/^(https?:|mailto:|tel:)/i.test(url)) return url;
        if (/^[a-z][a-z0-9+.-]*:/i.test(url)) return null;
        return url;
    };

    const paragraphsOf = text => String(text).split(/\n{2,}/).map(part => part.trim()).filter(Boolean);

    const textNodeOf = el => [...el.childNodes].find(node => node.nodeType === 3 && node.data.trim());

    const getText = el => (textNodeOf(el)?.data ?? el.textContent).trim();

    function setText(el, value) {
        const node = textNodeOf(el);
        if (!node) {
            el.textContent = value;
            return;
        }
        const lead = node.data.match(/^\s*/)[0];
        const trail = node.data.match(/\s*$/)[0];
        node.data = lead + value + trail;
    }

    const getParagraphs = el => {
        const paragraphs = [...el.querySelectorAll('p')].map(p => p.textContent.trim()).filter(Boolean);
        return paragraphs.length ? paragraphs.join('\n\n') : el.textContent.trim();
    };

    function setParagraphs(el, value) {
        el.replaceChildren(...paragraphsOf(value).map(text => {
            const p = document.createElement('p');
            p.textContent = text;
            return p;
        }));
    }

    // Satır sonlarının <br> ile ayrıldığı kısa bloklar (adres gibi).
    const getLines = el => [...el.childNodes].filter(node => node.nodeType === 3 && node.data.trim()).map(node => node.data.trim()).join('\n');

    function setLines(el, value) {
        const nodes = [];
        String(value).split('\n').map(part => part.trim()).filter(Boolean).forEach((part, index) => {
            if (index) nodes.push(document.createElement('br'));
            nodes.push(document.createTextNode(part));
        });
        el.replaceChildren(...nodes);
    }

    const withRoot = (root, selector) => [...(root.matches(selector) ? [root] : []), ...root.querySelectorAll(selector)];

    // Liste öğesindeki düzenlenebilir alanlar: [{ name, label, type }]
    function itemFields(item) {
        const fields = [];
        for (const el of withRoot(item, '[data-cms-field],[data-cms-field-href]')) {
            if (el.dataset.cmsField) {
                fields.push({
                    name: el.dataset.cmsField,
                    label: el.dataset.cmsLabel || el.dataset.cmsField,
                    type: el.dataset.cmsFieldType === 'paragraphs' ? 'paragraphs' : 'text'
                });
            }
            if (el.dataset.cmsFieldHref) {
                fields.push({
                    name: el.dataset.cmsFieldHref,
                    label: el.dataset.cmsHrefLabel || 'Bağlantı adresi',
                    type: 'url'
                });
            }
        }
        return fields;
    }

    function readItem(item) {
        const data = {};
        for (const el of withRoot(item, '[data-cms-field],[data-cms-field-href]')) {
            if (el.dataset.cmsField) {
                data[el.dataset.cmsField] = el.dataset.cmsFieldType === 'paragraphs' ? getParagraphs(el) : getText(el);
            }
            if (el.dataset.cmsFieldHref) data[el.dataset.cmsFieldHref] = el.getAttribute('href') ?? '';
        }
        return data;
    }

    function fillItem(item, data, index) {
        for (const el of withRoot(item, '[data-cms-field],[data-cms-field-href]')) {
            const text = data[el.dataset.cmsField];
            if (el.dataset.cmsField && typeof text === 'string') {
                if (el.dataset.cmsFieldType === 'paragraphs') setParagraphs(el, text);
                else setText(el, text);
            }
            const href = safeUrl(data[el.dataset.cmsFieldHref]);
            if (el.dataset.cmsFieldHref && href) el.setAttribute('href', href);
        }
        for (const el of withRoot(item, '[data-cms-index]')) {
            el.textContent = String(index + 1).padStart(2, '0');
        }
    }

    return { safeUrl, paragraphsOf, getText, setText, getParagraphs, setParagraphs, getLines, setLines, itemFields, readItem, fillItem };
})();
