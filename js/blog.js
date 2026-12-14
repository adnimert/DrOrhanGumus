// Blog sayfası interaktivitesi
document.addEventListener('DOMContentLoaded', function() {
    // Blog kartları hover effect
    const blogCards = document.querySelectorAll('.blog-card');
    
    blogCards.forEach(card => {
        card.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-5px)';
            this.style.boxShadow = '0 10px 20px rgba(0,0,0,0.1)';
        });
        
        card.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0)';
            this.style.boxShadow = 'none';
        });
    });
    
    // Read more butonları
    const readMoreBtns = document.querySelectorAll('.read-more');
    
    readMoreBtns.forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            const article = this.closest('.blog-card');
            // Detay sayfasına yönlendirme veya modal açma
            console.log('Devamını oku:', article.querySelector('h3').textContent);
        });
    });
});