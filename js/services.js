// Tab sistemi için
document.addEventListener('DOMContentLoaded', function() {
    const tabs = document.querySelectorAll('.tab');
    const serviceContent = document.getElementById('service-content');
    
    tabs.forEach(tab => {
        tab.addEventListener('click', function() {
            // Aktif tabı güncelle
            tabs.forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            
            // İçeriği güncelle
            const tabId = this.getAttribute('data-tab');
            loadServiceContent(tabId);
        });
    });
});

function loadServiceContent(tabId) {
    const contents = {
        'family': `
            <div class="service-detail-card">
                <h3>Aile Hekimliği</h3>
                <p>Tüm aile üyeleri için kapsam sağlık hizmetleri...</p>
                <ul>
                    <li>Bebeğinizden büyüklere totaller</li>
                    <li>Kronik hastalık takibi</li>
                    <li>Vaccination ve preventif tedavi</li>
                </ul>
            </div>
        `,
        'weight': `
            <div class="service-detail-card">
                <h3>Zayıflama Programları</h3>
                <p>Kişiye özel metabolik ve diyet programları...</p>
                <ul>
                    <li>Metabolik analiz</li>
                    <li>Kişiye özel diyet planları</li>
                    <li>Davranışsal terapi</li>
                </ul>
            </div>
        `,
        'medical': `
            <div class="service-detail-card">
                <h3>Medikal Estetik</h3>
                <p>Cilt yenileme, conturing ve estetik uygulamalar...</p>
                <ul>
                    <li>Cilt yenileme terapileri</li>
                    <li>Estetik conturing uygulamaları</li>
                    <li>Anti-aging tedaviler</li>
                </ul>
            </div>
        `
    };
    
    serviceContent.innerHTML = contents[tabId] || '<p>Hizmet bilgisi bulunamadı</p>';
}