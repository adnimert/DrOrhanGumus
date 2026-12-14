// Contact page interaktivitesi
document.addEventListener('DOMContentLoaded', function() {
    // Form gönderimi simülasyonu
    const form = document.querySelector('.contact-form-wrapper');
    
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        const btn = this.querySelector('button');
        const originalText = btn.textContent;
        
        btn.textContent = 'Mesaj Gönderildi!';
        btn.style.background = '#4caf50';
        
        setTimeout(() => {
            btn.textContent = originalText;
            btn.style.background = '';
            form.reset();
        }, 3000);
    });
});