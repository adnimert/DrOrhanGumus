const form = document.querySelector('[data-login-form]');
const message = document.querySelector('[data-message]');
const submit = form.querySelector('button[type=submit]');

function showError(text) {
    message.className = 'message error';
    message.textContent = text;
}

if (new URLSearchParams(location.search).get('e') === 'yetki') {
    showError('Bu hesabın yönetici yetkisi yok.');
}

(async () => {
    const { data: { session } } = await db.auth.getSession();
    if (session && await isAdmin()) location.replace('index.html');
})();

form.addEventListener('submit', async event => {
    event.preventDefault();
    message.textContent = '';
    submit.disabled = true;
    const { error } = await db.auth.signInWithPassword({
        email: form.email.value.trim(),
        password: form.password.value
    });
    if (error) {
        showError('E-posta veya şifre hatalı.');
        submit.disabled = false;
        return;
    }
    if (!(await isAdmin())) {
        await db.auth.signOut();
        showError('Bu hesabın yönetici yetkisi yok.');
        submit.disabled = false;
        return;
    }
    location.replace('index.html');
});
