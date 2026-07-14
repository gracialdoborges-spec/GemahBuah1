// ==================== KONFIGURASI SUPABASE ====================
const SUPABASE_URL = 'https://fkeiggoxcllwyugurgpr.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZrZWlnZ294Y2xsd3l1Z3VyZ3ByIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQwNDQ2NTAsImV4cCI6MjA5OTYyMDY1MH0.COShd2hF4JpqfIJDphuZRyCmxODWSkZ6jx4ffg95gxg';

const { createClient } = supabase;
const supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ==================== DATA GLOBAL ====================
let produkList = [];
let keranjang = [];
let riwayat = [];
let currentUser = null;

// ==================== CEK SESI LOGIN ====================
function cekSesiLogin() {
    const sesi = localStorage.getItem('kasir_session');
    if (sesi) {
        currentUser = JSON.parse(sesi);
        tampilkanUserInfo(currentUser);
        inisialisasiApp();
    } else {
        window.location.href = 'login.html';
    }
}

function tampilkanUserInfo(user) {
    const userNameEl = document.getElementById('userName');
    const userAvatarEl = document.getElementById('userAvatar');
    const logoutBtn = document.getElementById('logoutBtn');
    if (userNameEl) userNameEl.innerHTML = user.username;
    if (userAvatarEl) userAvatarEl.innerHTML = user.username.charAt(0).toUpperCase();
    if (logoutBtn) logoutBtn.style.display = 'inline-block';
}

function logout() {
    if (!confirm('Yakin ingin logout?')) return;
    localStorage.removeItem('kasir_session');
    currentUser = null;
    window.location.href = 'login.html';
}

// ==================== INISIALISASI APP ====================
async function inisialisasiApp() {
    await loadProduk();
    await loadRiwayat();
}

// ==================== FUNGSI UTILITAS ====================
function showToast(msg, isError = false) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    if (isError) {
        toast.style.background = '#f44336';
    } else {
        toast.style.background = '#2f59f8'; // Electric Cobalt
    }
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), 2500);
}

function formatRupiah(angka) {
    if (isNaN(angka) || angka === undefined || angka === null) return '0';
    return Math.round(angka).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

// Jam Real-time
function updateClock() {
    const now = new Date();
    const timeEl = document.getElementById('liveTime');
    const dateEl = document.getElementById('liveDate');
    if (timeEl) timeEl.innerHTML = now.toLocaleTimeString('id-ID');
    if (dateEl) dateEl.innerHTML = now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}
setInterval(updateClock, 1000);
updateClock();

// ==================== LOAD DATA DARI SUPABASE ====================
async function loadProduk() {
    const { data, error } = await supabaseClient
        .from('products')
        .select('*')
        .order('id', { ascending: true });

    if (error) {
        console.error('Error loading produk:', error);
        showToast('❌ Gagal memuat produk!', true);
        return;
    }

    produkList = data.map(p => ({
        id: p.id,
        nama: p.nama,
        hargaKilo: p.harga_kilo,
        stok: p.stok,
        gambar: p.gambar
    }));

    renderProduk();
}

async function loadRiwayat() {
    const { data, error } = await supabaseClient
        .from('orders')
        .select('*')
        .order('tanggal', { ascending: false });

    if (error) {
        console.error('Error loading riwayat:', error);
        riwayat = [];
        renderRiwayat();
        return;
    }

    riwayat = data.map(r => ({
        id: r.id,
        tanggal: r.tanggal,
        tanggalFormatted: new Date(r.tanggal).toLocaleString('id-ID'),
        items: r.items || [],
        total: r.total,
        bayar: r.bayar,
        kembalian: r.kembalian,
        kasir: r.kasir
    }));

    renderRiwayat();
}

// ==================== RENDER PRODUK ====================
function renderProduk() {
    const grid = document.getElementById('produkGrid');
    const select = document.getElementById('pilihProduk');

    if (!grid) return;

    grid.innerHTML = '';
    if (select) select.innerHTML = '<option value="">-- Pilih Buah --</option>';

    if (!produkList || produkList.length === 0) {
        grid.innerHTML = '<div class="col-span-full text-center py-10 text-ash">📦 Belum ada produk.</div>';
        return;
    }

    produkList.forEach(p => {
        const card = document.createElement('div');
        card.className = 'produk-card bg-paper border border-concrete rounded-cards p-4 cursor-pointer hover:-translate-y-1 transition-all duration-200';
        card.setAttribute('onclick', `pilihProdukById(${p.id})`);

        const gambarUrl = p.gambar && p.gambar !== ''
            ? p.gambar
            : 'https://placehold.co/80x80/2e7d32/white?text=Buah';

        card.innerHTML = `
            <div class="w-full h-24 overflow-hidden rounded-images bg-bone mb-3 flex items-center justify-center">
                <img src="${gambarUrl}" alt="${p.nama}" class="w-full h-full object-cover" onerror="this.src='https://placehold.co/80x80/2e7d32/white?text=Buah'">
            </div>
            <div class="font-bold text-graphite text-sm tracking-tight truncate">${p.nama || 'Produk'}</div>
            <div class="text-xs text-ash mt-0.5">Stok: ${p.stok || 0} kg</div>
            <div class="text-sm font-bold text-electric-cobalt mt-2">Rp ${formatRupiah(p.hargaKilo || 0)}/kg</div>
        `;
        grid.appendChild(card);

        if (select) {
            const option = document.createElement('option');
            option.value = p.id;
            option.textContent = `${p.nama} - Rp ${formatRupiah(p.hargaKilo || 0)}/kg (Stok: ${p.stok || 0}kg)`;
            select.appendChild(option);
        }
    });

    // Setup search filter
    const searchInput = document.getElementById('searchProduk');
    if (searchInput) {
        const newSearch = searchInput.cloneNode(true);
        searchInput.parentNode.replaceChild(newSearch, searchInput);
        newSearch.addEventListener('input', (e) => {
            const keyword = e.target.value.toLowerCase();
            document.querySelectorAll('.produk-card').forEach(card => {
                const nama = card.querySelector('.font-bold')?.innerText.toLowerCase();
                card.style.display = nama?.includes(keyword) ? 'block' : 'none';
            });
        });
    }
}

function pilihProdukById(id) {
    const select = document.getElementById('pilihProduk');
    if (select && id) select.value = id;
    const produk = produkList?.find(p => p.id == id);
    if (produk) {
        const hargaManual = document.getElementById('hargaManual');
        if (hargaManual) hargaManual.value = produk.hargaKilo || 0;
    }
    hitungSubtotal();
    
    document.querySelectorAll('.produk-card').forEach(c => {
        c.classList.remove('border-electric-cobalt', 'ring-2', 'ring-electric-cobalt');
    });
    if (event && event.currentTarget) {
        event.currentTarget.classList.add('border-electric-cobalt', 'ring-2', 'ring-electric-cobalt');
    }
}

function hitungSubtotal() {
    const harga = parseFloat(document.getElementById('hargaManual')?.value) || 0;
    const beratGram = parseFloat(document.getElementById('beratManual')?.value) || 0;
    const beratKg = beratGram / 1000;
    const subtotal = harga * beratKg;
    const subtotalView = document.getElementById('subtotalView');
    if (subtotalView) subtotalView.innerHTML = `Rp ${formatRupiah(subtotal)}`;
}

const hargaManualEl = document.getElementById('hargaManual');
const beratManualEl = document.getElementById('beratManual');
if (hargaManualEl) hargaManualEl.addEventListener('input', hitungSubtotal);
if (beratManualEl) beratManualEl.addEventListener('input', hitungSubtotal);

// ==================== KERANJANG ====================
function tambahKeKeranjang() {
    const selectProduk = document.getElementById('pilihProduk');
    const hargaInput = document.getElementById('hargaManual');
    const beratInput = document.getElementById('beratManual');

    const produkId = parseInt(selectProduk?.value);
    const harga = parseFloat(hargaInput?.value) || 0;
    const beratGram = parseFloat(beratInput?.value) || 0;
    const beratKg = beratGram / 1000;

    if (!produkId) { showToast('Pilih buah dulu!', true); return; }
    if (isNaN(beratGram) || beratGram <= 0) { showToast('Berat harus > 0!', true); return; }
    if (isNaN(harga) || harga <= 0) { showToast('Harga tidak valid!', true); return; }

    const produk = produkList.find(p => p.id === produkId);
    if (!produk) { showToast('Produk tidak ditemukan!', true); return; }
    if (produk.stok < beratKg) { showToast(`Stok tidak cukup! Tersedia: ${produk.stok} kg`, true); return; }

    produk.stok = Math.round((produk.stok - beratKg) * 1000) / 1000;

    keranjang.push({
        id: produk.id,
        nama: produk.nama,
        gambar: produk.gambar,
        harga: harga,
        beratGram: beratGram,
        beratKg: beratKg,
        subtotal: harga * beratKg
    });

    renderProduk();
    renderKeranjang();
    hitungTotal();

    if (beratInput) beratInput.value = '1000';
    hitungSubtotal();
    showToast(`✓ ${produk.nama} ditambahkan`);
}

function renderKeranjang() {
    const tbody = document.getElementById('cartList');
    if (!tbody) return;
    tbody.innerHTML = '';

    if (keranjang.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center py-8 text-ash">🛒 Keranjang kosong</td></tr>';
        return;
    }

    keranjang.forEach((item, i) => {
        const gambarUrl = item.gambar && item.gambar !== '' ? item.gambar : 'https://placehold.co/30x30';
        tbody.innerHTML += `
            <tr class="hover:bg-bone transition-colors duration-150">
                <td class="p-3 font-semibold text-graphite flex items-center gap-2">
                    <img src="${gambarUrl}" class="w-8 h-8 object-cover rounded-images" onerror="this.src='https://placehold.co/30x30'"> 
                    ${item.nama}
                </td>
                <td class="p-3 text-graphite">Rp ${formatRupiah(item.harga)}</td>
                <td class="p-3 text-graphite font-mono">${item.beratGram}g</td>
                <td class="p-3 text-graphite font-bold">Rp ${formatRupiah(item.subtotal)}</td>
                <td class="p-3 text-center">
                    <button onclick="hapusItemKeranjang(${i})" class="w-8 h-8 rounded-full bg-red-50 text-red-600 hover:bg-red-100 flex items-center justify-center mx-auto transition-colors duration-150">
                        <i class="fas fa-trash-alt text-xs"></i>
                    </button>
                </td>
            </tr>
        `;
    });
}

function hapusItemKeranjang(idx) {
    const item = keranjang[idx];
    const produk = produkList.find(p => p.id === item.id);
    if (produk) {
        produk.stok = Math.round((produk.stok + item.beratKg) * 1000) / 1000;
    }
    keranjang.splice(idx, 1);
    renderProduk();
    renderKeranjang();
    hitungTotal();
    showToast(`✓ ${item.nama} dihapus`);
}

function hitungTotal() {
    const total = keranjang.reduce((s, i) => s + (i.subtotal || 0), 0);
    const totalBayar = document.getElementById('totalBayar');
    if (totalBayar) totalBayar.innerHTML = `Rp ${formatRupiah(total)}`;
    hitungKembalian();
}

function hitungKembalian() {
    const uangInput = document.getElementById('uangBayar');
    const uang = parseFloat(uangInput?.value) || 0;
    const total = keranjang.reduce((s, i) => s + (i.subtotal || 0), 0);
    const kembalian = uang - total;
    const kembalianView = document.getElementById('kembalianView');
    if (!kembalianView) return;

    if (uang <= 0) {
        kembalianView.innerHTML = 'Rp 0';
        kembalianView.className = 'text-lg font-bold text-graphite';
    } else if (kembalian >= 0) {
        kembalianView.innerHTML = `Rp ${formatRupiah(kembalian)}`;
        kembalianView.className = 'text-lg font-bold text-green-600';
    } else {
        kembalianView.innerHTML = `Kurang Rp ${formatRupiah(Math.abs(kembalian))}`;
        kembalianView.className = 'text-lg font-bold text-red-600';
    }
}

function resetKeranjang() {
    if (keranjang.length === 0) return;
    if (!confirm('Yakin reset keranjang?')) return;

    keranjang.forEach(item => {
        const produk = produkList.find(p => p.id === item.id);
        if (produk) produk.stok = Math.round((produk.stok + item.beratKg) * 1000) / 1000;
    });
    keranjang = [];
    const uangBayar = document.getElementById('uangBayar');
    if (uangBayar) uangBayar.value = '';
    renderProduk();
    renderKeranjang();
    hitungTotal();
    showToast('✅ Keranjang direset');
}

// ==================== TRANSAKSI ====================
async function selesaikanTransaksi() {
    if (keranjang.length === 0) {
        showToast('Keranjang kosong!', true);
        return;
    }

    const uangInput = document.getElementById('uangBayar');
    const uang = parseFloat(uangInput?.value) || 0;
    const total = keranjang.reduce((s, i) => s + (i.subtotal || 0), 0);

    if (!uang || uang < total) {
        showToast('Uang tidak cukup!', true);
        return;
    }

    const kembalian = uang - total;

    // Simpan order ke Supabase
    const transaksiBaru = {
        tanggal: new Date().toISOString(),
        items: keranjang.map(i => ({
            nama: i.nama,
            beratGram: i.beratGram,
            beratKg: i.beratKg,
            harga: i.harga,
            subtotal: i.subtotal
        })),
        total: total,
        bayar: uang,
        kembalian: kembalian,
        kasir: currentUser ? currentUser.username : 'admin'
    };

    showToast('⏳ Menyimpan transaksi...');

    // Update stok produk di Supabase
    const stokUpdates = keranjang.map(item =>
        supabaseClient
            .from('products')
            .update({ stok: produkList.find(p => p.id === item.id)?.stok })
            .eq('id', item.id)
    );

    const [orderResult, ...stokResults] = await Promise.all([
        supabaseClient.from('orders').insert([transaksiBaru]),
        ...stokUpdates
    ]);

    if (orderResult.error) {
        console.error('Error saving order:', orderResult.error);
        showToast('❌ Gagal menyimpan transaksi!', true);
        return;
    }

    // Tampilkan struk via alert saja (cetak struk & pdf dihapus)
    let struk = '🍍 GEMAH BUAH 🍎\n';
    struk += '================================\n';
    struk += new Date().toLocaleString('id-ID') + '\n';
    struk += `Kasir: ${transaksiBaru.kasir}\n`;
    struk += '================================\n\n';
    keranjang.forEach(i => {
        struk += `${i.nama}\n`;
        struk += `${i.beratGram}gr (${i.beratKg}kg) x Rp ${formatRupiah(i.harga)} = Rp ${formatRupiah(i.subtotal)}\n\n`;
    });
    struk += '================================\n';
    struk += `TOTAL   : Rp ${formatRupiah(total)}\n`;
    struk += `BAYAR   : Rp ${formatRupiah(uang)}\n`;
    struk += `KEMBALI : Rp ${formatRupiah(kembalian)}\n`;
    struk += '================================\n';
    struk += 'Terima Kasih!\nBelanja Lagi Ya!\n';
    alert(struk);

    keranjang = [];
    if (uangInput) uangInput.value = '';
    renderKeranjang();
    hitungTotal();
    showToast('✅ Transaksi selesai!');

    // Reload riwayat
    await loadRiwayat();
}

// ==================== RIWAYAT ====================
function renderRiwayat() {
    const container = document.getElementById('riwayatList');
    if (!container) return;

    if (!riwayat || riwayat.length === 0) {
        container.innerHTML = '<div class="text-center py-10 text-ash">📭 Belum ada transaksi</div>';
        return;
    }

    container.innerHTML = '';

    riwayat.forEach((r) => {
        const transactionDate = r.tanggalFormatted || (r.tanggal ? new Date(r.tanggal).toLocaleString('id-ID') : 'Tanggal tidak tersedia');
        const itemsCount = r.items ? r.items.length : 0;
        const itemsList = r.items ? r.items.map(i => `${i.nama}: ${i.beratGram || (i.beratKg * 1000)}gr`).join(', ') : '-';
        const totalAmount = r.total || 0;

        container.innerHTML += `
            <div class="bg-paper border border-concrete rounded-cards p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div class="space-y-2">
                    <div class="flex items-center gap-3">
                        <span class="text-xs font-bold text-ash font-mono">📅 ${transactionDate}</span>
                        <span class="text-xs px-2 py-0.5 bg-bone text-graphite rounded-tags font-semibold">${itemsCount} item</span>
                    </div>
                    <div class="text-sm text-ash font-medium leading-relaxed">${itemsList}</div>
                    ${r.kasir ? `<div class="text-[10px] text-ash font-semibold uppercase tracking-wider">🧑 Kasir: ${r.kasir}</div>` : ''}
                </div>
                <div class="text-right">
                    <div class="text-xs font-bold text-ash uppercase tracking-wider mb-1">Total Transaksi</div>
                    <div class="text-xl font-black text-electric-cobalt">Rp ${formatRupiah(totalAmount)}</div>
                </div>
            </div>
        `;
    });
}

function filterRiwayat() {
    const tanggal = document.getElementById('filterDate')?.value || '';
    const bulan = document.getElementById('filterMonth')?.value || '';

    let filtered = [...riwayat];

    if (tanggal) {
        filtered = filtered.filter(r => {
            const rDate = r.tanggal ? r.tanggal.split('T')[0] : '';
            return rDate === tanggal;
        });
    } else if (bulan) {
        const [year, month] = bulan.split('-');
        filtered = filtered.filter(r => {
            if (!r.tanggal) return false;
            const date = new Date(r.tanggal);
            return date.getFullYear() == year && date.getMonth() + 1 == parseInt(month);
        });
    }

    const container = document.getElementById('riwayatList');
    if (!container) return;

    container.innerHTML = '';
    if (filtered.length === 0) {
        container.innerHTML = '<div class="text-center py-10 text-ash">📭 Tidak ada transaksi</div>';
        return;
    }

    filtered.forEach(r => {
        const transactionDate = r.tanggalFormatted || (r.tanggal ? new Date(r.tanggal).toLocaleString('id-ID') : '-');
        const itemsCount = r.items ? r.items.length : 0;
        const itemsList = r.items ? r.items.map(i => `${i.nama}: ${i.beratGram || (i.beratKg * 1000)}gr`).join(', ') : '-';

        container.innerHTML += `
            <div class="bg-paper border border-concrete rounded-cards p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div class="space-y-2">
                    <div class="flex items-center gap-3">
                        <span class="text-xs font-bold text-ash font-mono">📅 ${transactionDate}</span>
                        <span class="text-xs px-2 py-0.5 bg-bone text-graphite rounded-tags font-semibold">${itemsCount} item</span>
                    </div>
                    <div class="text-sm text-ash font-medium leading-relaxed">${itemsList}</div>
                </div>
                <div class="text-right">
                    <div class="text-xs font-bold text-ash uppercase tracking-wider mb-1">Total Transaksi</div>
                    <div class="text-xl font-black text-electric-cobalt">Rp ${formatRupiah(r.total)}</div>
                </div>
            </div>
        `;
    });
}

function resetFilter() {
    const filterDate = document.getElementById('filterDate');
    const filterMonth = document.getElementById('filterMonth');
    if (filterDate) filterDate.value = '';
    if (filterMonth) filterMonth.value = '';
    renderRiwayat();
}

// ==================== ADMIN REDIRECT ====================
function goToAdmin() {
    window.location.href = 'admin.html';
}

// ==================== TAB NAVIGATION ====================
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => {
            b.classList.remove('active', 'border-b-2', 'border-electric-cobalt', 'text-electric-cobalt', 'bg-paper');
            b.classList.add('text-ash');
        });
        btn.classList.add('active', 'border-b-2', 'border-electric-cobalt', 'text-electric-cobalt', 'bg-paper');
        btn.classList.remove('text-ash');
        
        document.querySelectorAll('.tab-content').forEach(c => c.classList.replace('block', 'hidden'));
        const tabId = `tab-${btn.dataset.tab}`;
        const tabContent = document.getElementById(tabId);
        if (tabContent) {
            tabContent.classList.replace('hidden', 'block');
        }
        if (btn.dataset.tab === 'riwayat') {
            loadRiwayat();
        }
    });
});

// ==================== SHORTCUT KEYBOARD ====================
document.addEventListener('keydown', (e) => {
    if (e.key === 'F1') {
        e.preventDefault();
        const searchInput = document.getElementById('searchProduk');
        if (searchInput) searchInput.focus();
    } else if (e.key === 'F2') {
        e.preventDefault();
        const selectProduk = document.getElementById('pilihProduk');
        if (selectProduk?.value) {
            tambahKeKeranjang();
        } else {
            showToast('Pilih produk dulu!', true);
        }
    } else if (e.key === 'F3') {
        e.preventDefault();
        resetKeranjang();
    }
});

// ==================== INIT ====================
document.addEventListener('DOMContentLoaded', () => {
    renderKeranjang();
    hitungTotal();

    const uangBayar = document.getElementById('uangBayar');
    if (uangBayar) {
        uangBayar.addEventListener('input', hitungKembalian);
    }

    // Jalankan cek sesi login saat pertama kali dimuat
    cekSesiLogin();
});