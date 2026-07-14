// ==================== HARDCODE LOGIN ====================
const ADMIN_USERNAME = 'admin';
const ADMIN_PASSWORD = '12345678';

// Cek jika sudah login
document.addEventListener('DOMContentLoaded', () => {
    const sesi = localStorage.getItem('kasir_session');
    if (sesi) {
        window.location.href = 'index.html';
    }
});

// Menangani submit form login
function handleLogin(event) {
    event.preventDefault();
    
    const usernameInput = document.getElementById('username').value.trim();
    const passwordInput = document.getElementById('password').value;
    const errorEl = document.getElementById('errorMessage');
    
    if (usernameInput === ADMIN_USERNAME && passwordInput === ADMIN_PASSWORD) {
        const sesi = { username: usernameInput };
        localStorage.setItem('kasir_session', JSON.stringify(sesi));
        
        // Redirect ke kasir
        window.location.href = 'index.html';
    } else {
        errorEl.textContent = 'Username atau password salah!';
        errorEl.classList.remove('hidden');
        document.getElementById('password').value = '';
    }
}
