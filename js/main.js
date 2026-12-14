// Sayfa yüklendiğinde aktif navbar
document.addEventListener('DOMContentLoaded', function() {
    // Mobil menü toggle (eğer gerekirse)
    const nav = document.querySelector('nav');
    const navLinks = document.querySelector('.nav-links');
    
    // Scroll effect
    let lastScroll = 0;
    window.addEventListener('scroll', function() {
        const currentScroll = window.pageYOffset;
        
        if (currentScroll > lastScroll && currentScroll > 100) {
            // Aşağı kaydırılıyorsa
            nav.style.boxShadow = '0 2px 10px rgba(0,0,0,0.1)';
        } else {
            // Yukarı kaydırılıyorsa
            nav.style.boxShadow = '0 2px 5px rgba(0,0,0,0.1)';
        }
        
        lastScroll = currentScroll;
    });
    
    // Smooth scroll for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });
});