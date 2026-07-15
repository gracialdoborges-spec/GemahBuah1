// ==================== KONFIGURASI SUPABASE ====================
const SUPABASE_URL = 'https://fkeiggoxcllwyugurgpr.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZrZWlnZ294Y2xsd3l1Z3VyZ3ByIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQwNDQ2NTAsImV4cCI6MjA5OTYyMDY1MH0.COShd2hF4JpqfIJDphuZRyCmxODWSkZ6jx4ffg95gxg';

const { createClient } = supabase;
const supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ==================== HARDCODE LOGIN ADMIN ====================
const ADMIN_USERNAME = 'admin';
const ADMIN_PASSWORD = '12345678';

let currentMode = 'login';

// Cek jika sudah login
document.addEventListener('DOMContentLoaded', () => {
    const sesi = localStorage.getItem('kasir_session');
    if (sesi) {
        window.location.href = 'index.html';
    }
});

// Mengubah mode form (Login atau Daftar)
function setFormMode(mode) {
    currentMode = mode;
    const fullNameGroup = document.getElementById('fullNameGroup');
    const submitBtn = document.getElementById('submitBtn');
    const errorEl = document.getElementById('errorMessage');
    
    errorEl.classList.add('hidden');
    errorEl.textContent = '';
    
    const tabLogin = document.getElementById('tabLogin');
    const tabRegister = document.getElementById('tabRegister');
    
    if (mode === 'login') {
        fullNameGroup.classList.add('hidden');
        document.getElementById('fullName').required = false;
        submitBtn.textContent = 'Masuk ke Aplikasi';
        tabLogin.className = 'flex-1 pb-3 text-sm font-bold border-b-2 border-electric-cobalt text-electric-cobalt uppercase tracking-wider transition-all duration-150';
        tabRegister.className = 'flex-1 pb-3 text-sm font-semibold border-b-2 border-transparent text-ash hover:text-graphite uppercase tracking-wider transition-all duration-150';
    } else {
        fullNameGroup.classList.remove('hidden');
        document.getElementById('fullName').required = true;
        submitBtn.textContent = 'Daftar Sekarang';
        tabRegister.className = 'flex-1 pb-3 text-sm font-bold border-b-2 border-electric-cobalt text-electric-cobalt uppercase tracking-wider transition-all duration-150';
        tabLogin.className = 'flex-1 pb-3 text-sm font-semibold border-b-2 border-transparent text-ash hover:text-graphite uppercase tracking-wider transition-all duration-150';
    }
}

// Menangani submit form (Login/Daftar)
async function handleSubmit(event) {
    event.preventDefault();
    
    const usernameInput = document.getElementById('username').value.trim();
    const passwordInput = document.getElementById('password').value;
    const errorEl = document.getElementById('errorMessage');
    
    errorEl.classList.add('hidden');
    
    if (currentMode === 'login') {
        // 1. Cek Admin Hardcoded
        if (usernameInput === ADMIN_USERNAME && passwordInput === ADMIN_PASSWORD) {
            const sesi = { username: usernameInput, nama: 'Administrator', role: 'ADMIN' };
            localStorage.setItem('kasir_session', JSON.stringify(sesi));
            window.location.href = 'index.html';
            return;
        }
        
        // 2. Cek Pembeli / User di Supabase
        try {
            const accounts = await fetchAccounts();
            const user = accounts.find(u => u.username === usernameInput && u.password === passwordInput);
            if (user) {
                const sesi = { username: user.username, nama: user.nama || user.username, role: user.role || 'PEMBELI' };
                localStorage.setItem('kasir_session', JSON.stringify(sesi));
                window.location.href = 'index.html';
            } else {
                showError('Username atau password salah!');
            }
        } catch (e) {
            console.error(e);
            showError('Gagal melakukan autentikasi database!');
        }
    } else {
        // Registrasi Baru
        const fullName = document.getElementById('fullName').value.trim();
        if (!fullName) {
            showError('Nama lengkap harus diisi!');
            return;
        }
        if (usernameInput.toLowerCase() === 'admin') {
            showError('Username "admin" tidak dapat digunakan.');
            return;
        }
        
        try {
            const record = await getOrCreateAccountsRecord();
            const accounts = record.items || [];
            
            // Cek jika username sudah ada
            if (accounts.some(u => u.username.toLowerCase() === usernameInput.toLowerCase())) {
                showError('Username sudah terdaftar!');
                return;
            }
            
            // Simpan akun baru ke list
            const newAccount = {
                username: usernameInput,
                password: passwordInput,
                nama: fullName,
                role: 'PEMBELI'
            };
            accounts.push(newAccount);
            
            const success = await updateAccountsRecord(record.id, accounts);
            if (success) {
                alert('Registrasi sukses! Silakan masuk.');
                setFormMode('login');
                document.getElementById('username').value = usernameInput;
                document.getElementById('password').value = '';
            } else {
                showError('Gagal menyimpan akun!');
            }
        } catch (e) {
            console.error(e);
            showError('Terjadi kesalahan saat registrasi!');
        }
    }
}

// Helpers Supabase
async function fetchAccounts() {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/orders?kasir=eq.system_accounts`, {
        headers: {
            'apikey': SUPABASE_ANON_KEY,
            'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
        }
    });
    const data = await response.json();
    return data[0]?.items || [];
}

async function getOrCreateAccountsRecord() {
    const response1 = await fetch(`${SUPABASE_URL}/rest/v1/orders?kasir=eq.system_accounts`, {
        headers: {
            'apikey': SUPABASE_ANON_KEY,
            'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
        }
    });
    const data1 = await response1.json();
    if (data1[0]) return data1[0];
    
    // Buat record baru jika belum ada
    const payload = {
        tanggal: new Date().toISOString(),
        total: 0,
        bayar: 0,
        kembalian: 0,
        kasir: 'system_accounts',
        items: []
    };
    const response2 = await fetch(`${SUPABASE_URL}/rest/v1/orders`, {
        method: 'POST',
        headers: {
            'apikey': SUPABASE_ANON_KEY,
            'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
            'Prefer': 'return=representation'
        },
        body: JSON.stringify(payload)
    });
    const data2 = await response2.json();
    return data2[0];
}

async function updateAccountsRecord(recordId, accounts) {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/orders?id=eq.${recordId}`, {
        method: 'PATCH',
        headers: {
            'apikey': SUPABASE_ANON_KEY,
            'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ items: accounts })
    });
    return response.ok;
}

function showError(msg) {
    const errorEl = document.getElementById('errorMessage');
    errorEl.textContent = msg;
    errorEl.classList.remove('hidden');
}
