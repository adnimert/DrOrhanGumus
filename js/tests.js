const answerScale = ['Hiç / Nadiren', 'Bazen', 'Sık sık', 'Çoğu zaman'];

const tests = [
    {
        id: 'yasam',
        title: 'Günlük yaşam alışkanlıkları',
        minutes: '3-4',
        summary: 'Beslenme, hareket, uyku ve stres alışkanlıklarınızı birlikte gözden geçirin.',
        questions: [
            'Öğünlerimi atlıyor veya düzensiz yiyorum.',
            'Gün içinde hareketsiz, uzun süre oturarak geçiriyorum.',
            'Gece yeterince uyuyamıyorum.',
            'Uyandığımda dinlenmiş hissetmiyorum.',
            'Günlük işlerim beni gergin hissettiriyor.',
            'Kendime dinlenmek için zaman ayıramıyorum.',
            'Gün içinde yeterli su içmeyi unutuyorum.',
            'Yatmadan önce uzun süre ekrana bakıyorum.'
        ],
        links: [['Beslenme önerileri', 'oneriler.html#beslenme'], ['Hareket önerileri', 'oneriler.html#hareket'], ['Uyku önerileri', 'oneriler.html#uyku'], ['Stres önerileri', 'oneriler.html#stres']]
    },
    {
        id: 'yorgunluk',
        title: 'Yorgunluk ve enerji',
        minutes: '2-3',
        summary: 'Gün içindeki enerji düzeyinizi ve yorgunluğun günlük yaşamınıza etkisini değerlendirin.',
        questions: [
            'Sabahları güne enerjisiz başlıyorum.',
            'Gün içinde yorgunluk nedeniyle işlerimi bırakmak zorunda kalıyorum.',
            'Dinlenince bile yorgunluğum geçmiyor.',
            'Odaklanmakta veya hatırlamakta zorlanıyorum.',
            'Kendimi halsiz ve isteksiz hissediyorum.',
            'Yorgunluk sosyal hayatımı ve işimi etkiliyor.'
        ],
        links: [['Yorgunluk üzerine yazı', 'blog.html#yorgunluk'], ['Kan sonuçlarını değerlendirme', 'blog.html#kan-degerleri'], ['Uyku önerileri', 'oneriler.html#uyku']]
    },
    {
        id: 'sindirim',
        title: 'Sindirim konforu',
        minutes: '2-3',
        summary: 'Şişkinlik, hazımsızlık ve bağırsak alışkanlıklarınızı birlikte gözden geçirin.',
        questions: [
            'Yemeklerden sonra şişkinlik hissediyorum.',
            'Karın ağrısı veya rahatsızlığı yaşıyorum.',
            'Hazımsızlık veya mide yanması yaşıyorum.',
            'Bağırsak alışkanlıklarım düzensiz (kabızlık veya ishal).',
            'Bazı yiyeceklerden sonra yakınmalarım artıyor.',
            'Sindirim yakınmaları günlük yaşamımı etkiliyor.'
        ],
        links: [['Sindirim üzerine yazı', 'blog.html#sindirim'], ['Beslenme önerileri', 'oneriler.html#beslenme']]
    }
];

const bands = [
    { max: 33, title: 'Şu an düşük düzeyde', text: 'Yanıtlarınıza göre bu alanda belirgin bir yük görünmüyor. Yakınmalarınız artarsa veya sizi rahatsız ederse hekiminize danışın.' },
    { max: 66, title: 'Orta düzeyde', text: 'Bazı alanlarda iyileştirme yapılabilir. Aşağıdaki okumalar ve hekim görüşmesi, hangi adımın size uygun olduğunu netleştirmeye yardımcı olabilir.' },
    { max: 100, title: 'Yüksek düzeyde', text: 'Yanıtlarınız bu alanda sizi belirgin biçimde etkileyen yakınmalar olduğunu düşündürüyor. Muayene olarak değerlendirmek faydalı olabilir.' }
];

const defaultWhatsappNumber = '905441878780';
const currentWhatsappNumber = () => String(window.cmsContent?.['site.whatsapp'] ?? defaultWhatsappNumber).replace(/\D/g, '');
const cardsHost = document.querySelector('[data-test-cards]');
const listHost = document.querySelector('[data-test-list]');
const quizHost = document.querySelector('[data-quiz]');

cardsHost.innerHTML = tests.map(test => `<article class="test-card"><span class="meta">${test.questions.length} soru · yaklaşık ${test.minutes} dakika</span><h2>${test.title}</h2><p>${test.summary}</p><button class="button button-gold" type="button" data-start="${test.id}">Teste başlayın</button></article>`).join('');

cardsHost.addEventListener('click', event => {
    const id = event.target.closest('[data-start]')?.dataset.start;
    if (id) startQuiz(tests.find(test => test.id === id));
});

function startQuiz(test) {
    const answers = Array(test.questions.length).fill(null);
    let step = 0;
    listHost.hidden = true;
    quizHost.hidden = false;

    function renderQuestion() {
        const percent = Math.round((step / test.questions.length) * 100);
        quizHost.innerHTML = `
            <p class="eyebrow">${test.title.toUpperCase()}</p>
            <p aria-live="polite">Soru ${step + 1} / ${test.questions.length}</p>
            <div class="quiz-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><span style="width:${percent}%"></span></div>
            <fieldset><legend>${test.questions[step]}</legend>
            ${answerScale.map((label, value) => `<label class="quiz-option"><input type="radio" name="answer" value="${value}"${answers[step] === value ? ' checked' : ''}> ${label}</label>`).join('')}</fieldset>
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
        const percent = Math.round(answers.reduce((total, value) => total + value, 0) / (test.questions.length * 3) * 100);
        const band = bands.find(item => percent <= item.max);
        const message = `Merhaba, "${test.title}" testini tamamlad\u0131m. Sonu\u00e7: ${band.title}. Bu konuda randevu hakk\u0131nda bilgi almak istiyorum.`;
        quizHost.innerHTML = `
            <div class="quiz-result">
                <p class="eyebrow">SONUÇ</p>
                <h2>${test.title}: ${band.title}</h2>
                <p>${band.text}</p>
                <h3>Size uygun okumalar</h3>
                <ul>${test.links.map(([label, url]) => `<li><a class="text-link" href="${url}">${label}</a></li>`).join('')}</ul>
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
}
