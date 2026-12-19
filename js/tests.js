const defaultWhatsappNumber = '905441878780';
const currentWhatsappNumber = () => String(window.cmsContent?.['site.whatsapp'] ?? defaultWhatsappNumber).replace(/\D/g, '');
const cardsHost = document.querySelector('[data-test-cards]');
const listHost = document.querySelector('[data-test-list]');
const quizHost = document.querySelector('[data-quiz]');
const dataHost = document.querySelector('[data-test-data]');

const esc = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

// Test verisi sayfadaki gizli liste öğelerinden okunur; panelden düzenlenince aynı öğeler güncellenir.
function readData() {
    const items = list => [...dataHost.querySelectorAll(`[data-cms-list="${list}"] > [data-cms-item]`)];
    const field = (item, name) => item.querySelector(`[data-cms-field="${name}"]`);
    const textOf = (item, name) => (field(item, name)?.textContent ?? '').trim();

    const tests = items('testler.items').map((item, index) => ({
        id: `t${index}`,
        title: typeof CMS.normalizeHeading === 'function' ? CMS.normalizeHeading(textOf(item, 'title')) : textOf(item, 'title'),
        minutes: textOf(item, 'minutes'),
        summary: textOf(item, 'summary'),
        questions: [...(field(item, 'questions')?.children ?? [])].map(el => el.textContent.trim()).filter(Boolean),
        links: [...(field(item, 'links')?.querySelectorAll('a[href]') ?? [])].map(a => [a.textContent.trim(), a.getAttribute('href')])
    })).filter(test => test.title && test.questions.length);

    const scale = items('testler.scale').map(item => textOf(item, 'label')).filter(Boolean);
    const bands = items('testler.bands').map(item => ({
        max: Number(textOf(item, 'max')),
        title: typeof CMS.normalizeHeading === 'function' ? CMS.normalizeHeading(textOf(item, 'title')) : textOf(item, 'title'),
        text: textOf(item, 'text')
    })).filter(band => Number.isFinite(band.max) && band.title).sort((a, b) => a.max - b.max);

    return { tests, scale: scale.length >= 2 ? scale : ['Hiç / Nadiren', 'Bazen', 'Sık sık', 'Çoğu zaman'], bands };
}

let current = null;

function renderCards() {
    current = readData();
    cardsHost.innerHTML = current.tests.map(test => `<article class="test-card"><span class="meta">${test.questions.length} soru${test.minutes ? ` · yaklaşık ${esc(test.minutes)} dakika` : ''}</span><h2>${esc(test.title)}</h2><p>${esc(test.summary)}</p><button class="button button-gold" type="button" data-start="${esc(test.id)}">Teste başlayın</button></article>`).join('');
}

cardsHost.addEventListener('click', event => {
    const id = event.target.closest('[data-start]')?.dataset.start;
    const test = current.tests.find(item => item.id === id);
    if (test) startQuiz(test, current.scale, current.bands);
});

renderCards();
document.addEventListener('cms:ready', () => { if (quizHost.hidden) renderCards(); });

function startQuiz(test, answerScale, bands) {
    const answers = Array(test.questions.length).fill(null);
    let step = 0;
    listHost.hidden = true;
    quizHost.hidden = false;

    function renderQuestion() {
        const percent = Math.round((step / test.questions.length) * 100);
        quizHost.innerHTML = `
            <p class="eyebrow">${esc(test.title.toUpperCase())}</p>
            <p aria-live="polite">Soru ${step + 1} / ${test.questions.length}</p>
            <div class="quiz-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><span style="width:${percent}%"></span></div>
            <fieldset><legend>${esc(test.questions[step])}</legend>
            ${answerScale.map((label, value) => `<label class="quiz-option"><input type="radio" name="answer" value="${value}"${answers[step] === value ? ' checked' : ''}> ${esc(label)}</label>`).join('')}</fieldset>
            <div class="quiz-actions"><button class="button button-quiet" type="button" data-back>${step === 0 ? 'Testlere dön' : 'Geri'}</button><button class="button button-gold" type="button" data-next disabled>${step === test.questions.length - 1 ? 'Sonucu gör' : 'Devam'}</button></div>`;
        const next = quizHost.querySelector('[data-next]');
        next.disabled = answers[step] === null;
        quizHost.querySelectorAll('input[name=answer]').forEach(input => input.addEventListener('change', () => {
            answers[step] = Number(input.value);
            next.disabled = false;
        }));
        next.addEventListener('click', () => { step++; step < test.questions.length ? renderQuestion() : renderResult(); });
        quizHost.querySelector('[data-back]').addEventListener('click', () => { if (step === 0) closeQuiz(); else { step--; renderQuestion(); } });
        quizHost.querySelector('legend').setAttribute('tabindex', '-1');
        quizHost.querySelector('legend').focus();
    }

    function renderResult() {
        const percent = Math.round(answers.reduce((total, value) => total + value, 0) / (test.questions.length * (answerScale.length - 1)) * 100);
        const band = bands.find(item => percent <= item.max) ?? bands[bands.length - 1] ?? { title: '', text: '' };
        const message = `Merhaba, "${test.title}" testini tamamladım. Sonuç: ${band.title}. Bu konuda randevu hakkında bilgi almak istiyorum.`;
        const links = test.links.map(([label, url]) => [label, CMS.safeUrl(url)]).filter(([, url]) => url);
        quizHost.innerHTML = `
            <div class="quiz-result">
                <p class="eyebrow">SONUÇ</p>
                <h2>${esc(test.title)}: ${esc(typeof CMS.normalizeHeading === 'function' ? CMS.normalizeHeading(band.title) : band.title)}</h2>
                <p>${esc(band.text)}</p>
                ${links.length ? `<h3>Size uygun okumalar</h3><ul>${links.map(([label, url]) => `<li><a class="text-link" href="${esc(url)}">${esc(label)}</a></li>`).join('')}</ul>` : ''}
                <p class="notice">Bu sonuç tanı değildir; hekim görüşmesinin yerini tutmaz. Ani başlayan şiddetli yakınmalar, nefes darlığı, göğüs ağrısı veya bilinç değişikliğinde 112'yi arayın.</p>
                <div class="quiz-actions"><a class="button button-gold" href="https://wa.me/${currentWhatsappNumber()}?text=${encodeURIComponent(message)}" target="_blank" rel="noopener noreferrer">Sonucu WhatsApp ile iletin</a><button class="button button-quiet" type="button" data-restart>Başka test seçin</button></div>
            </div>`;
        quizHost.querySelector('[data-restart]').addEventListener('click', closeQuiz);
        quizHost.querySelector('h2').setAttribute('tabindex', '-1');
        quizHost.querySelector('h2').focus();
    }

    renderQuestion();
}

function closeQuiz() {
    quizHost.hidden = true;
    listHost.hidden = false;
    renderCards();
}
