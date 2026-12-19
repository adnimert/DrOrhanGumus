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
    const headingCorrections = Object.freeze({
        'Sık Sorulan Sorular': 'Sık sorulan sorular',
        'Sülük Tedavisi': 'Sülük tedavisi',
        'IV Terapiler': 'IV terapiler',
        'Ozon Uygulamaları': 'Ozon uygulamaları',
        'İyi Beslenmenin Küçük Adımları': 'İyi beslenmenin küçük adımları'
    });
    const normalizeHeading = value => headingCorrections[String(value).trim()] ?? value;

    const textNodeOf = el => [...el.childNodes].find(node => node.nodeType === 3 && node.data.trim());

    const getText = el => (textNodeOf(el)?.data ?? el.textContent).trim();

    function setText(el, value) {
        if (/^H[1-3]$/.test(el.tagName)) value = normalizeHeading(value);
        const node = textNodeOf(el);
        if (!node) {
            el.textContent = value;
            return;
        }
        const lead = node.data.match(/^\s*/)[0];
        const trail = node.data.match(/\s*$/)[0];
        node.data = lead + value + trail;
    }

    // Metin biçimi: boş satır = yeni paragraf, "- " ile başlayan satırlar = madde listesi,
    // [yazı](adres) = bağlantı.
    function inlineToText(node) {
        let out = '';
        for (const child of node.childNodes) {
            if (child.nodeType === 3) out += child.data.replace(/\s+/g, ' ');
            else if (child.nodeName === 'BR') out += '\n';
            else if (child.nodeName === 'A' && child.getAttribute('href')) out += `[${child.textContent.trim()}](${child.getAttribute('href')})`;
            else out += inlineToText(child);
        }
        return out;
    }

    const getParagraphs = el => {
        const blocks = [];
        for (const child of el.children) {
            if (child.matches('ul,ol')) {
                blocks.push([...child.children].map(item => `- ${inlineToText(item).trim()}`).join('\n'));
            } else {
                const text = inlineToText(child).trim();
                if (text) blocks.push(text);
            }
        }
        return blocks.length ? blocks.join('\n\n') : inlineToText(el).trim();
    };

    function appendInline(parent, text) {
        let last = 0;
        for (const match of text.matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)) {
            if (match.index > last) parent.append(document.createTextNode(text.slice(last, match.index)));
            const url = safeUrl(match[2]);
            if (url) {
                const link = document.createElement('a');
                link.className = 'text-link';
                link.href = url;
                link.textContent = match[1];
                if (/^https?:/i.test(url)) {
                    link.target = '_blank';
                    link.rel = 'noopener noreferrer';
                }
                parent.append(link);
            } else {
                parent.append(document.createTextNode(match[1]));
            }
            last = match.index + match[0].length;
        }
        if (last < text.length) parent.append(document.createTextNode(text.slice(last)));
    }

    function renderBlocks(value) {
        return paragraphsOf(value).map(block => {
            const lines = block.split('\n').map(line => line.trim()).filter(Boolean);
            if (lines.every(line => line.startsWith('- '))) {
                const list = document.createElement('ul');
                for (const line of lines) {
                    const item = document.createElement('li');
                    appendInline(item, line.slice(2));
                    list.append(item);
                }
                return list;
            }
            const paragraph = document.createElement('p');
            lines.forEach((line, index) => {
                if (index) paragraph.append(document.createElement('br'));
                appendInline(paragraph, line);
            });
            return paragraph;
        });
    }

    const setParagraphs = (el, value) => el.replaceChildren(...renderBlocks(value));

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
        for (const el of withRoot(item, '[data-cms-field],[data-cms-field-href],[data-cms-field-image],[data-cms-field-alt]')) {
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
            if (el.dataset.cmsFieldImage) {
                fields.push({
                    name: el.dataset.cmsFieldImage,
                    label: el.dataset.cmsImageLabel || 'Görsel',
                    type: 'image'
                });
            }
            if (el.dataset.cmsFieldAlt) {
                fields.push({
                    name: el.dataset.cmsFieldAlt,
                    label: el.dataset.cmsAltLabel || 'Görsel alt metni',
                    type: 'text'
                });
            }
        }
        return fields;
    }

    function readItem(item) {
        const data = {};
        for (const el of withRoot(item, '[data-cms-field],[data-cms-field-href],[data-cms-field-image],[data-cms-field-alt]')) {
            if (el.dataset.cmsField) {
                data[el.dataset.cmsField] = el.dataset.cmsFieldType === 'paragraphs' ? getParagraphs(el) : getText(el);
            }
            if (el.dataset.cmsFieldHref) data[el.dataset.cmsFieldHref] = el.getAttribute('href') ?? '';
            if (el.dataset.cmsFieldImage) data[el.dataset.cmsFieldImage] = el.getAttribute('src') ?? '';
            if (el.dataset.cmsFieldAlt) data[el.dataset.cmsFieldAlt] = el.getAttribute('alt') ?? '';
        }
        return data;
    }

    function fillItem(item, data, index) {
        for (const el of withRoot(item, '[data-cms-field],[data-cms-field-href],[data-cms-field-image],[data-cms-field-alt]')) {
            const text = data[el.dataset.cmsField];
            if (el.dataset.cmsField && typeof text === 'string') {
                if (el.dataset.cmsFieldType === 'paragraphs') setParagraphs(el, text);
                else setText(el, text);
            }
            const href = safeUrl(data[el.dataset.cmsFieldHref]);
            if (el.dataset.cmsFieldHref && href) el.setAttribute('href', href);
            if (el.dataset.cmsFieldImage && Object.prototype.hasOwnProperty.call(data, el.dataset.cmsFieldImage)) {
                const image = safeUrl(data[el.dataset.cmsFieldImage]);
                const fallback = safeUrl(el.dataset.cmsImageFallback);
                if (image || fallback) el.setAttribute('src', image || fallback);
                else el.removeAttribute('src');
            }
            if (el.dataset.cmsFieldAlt && typeof data[el.dataset.cmsFieldAlt] === 'string') el.setAttribute('alt', data[el.dataset.cmsFieldAlt]);
        }
        for (const el of withRoot(item, '[data-cms-index]')) {
            el.textContent = String(index + 1).padStart(2, '0');
        }
    }

    document.querySelectorAll('h1,h2,h3').forEach(el => setText(el, getText(el)));

    return { safeUrl, paragraphsOf, getText, setText, normalizeHeading, getParagraphs, setParagraphs, renderBlocks, getLines, setLines, itemFields, readItem, fillItem };
})();
