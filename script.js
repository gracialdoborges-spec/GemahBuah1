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
        
        // Sembunyikan FAB Admin jika rolenya PEMBELI
        const adminFab = document.getElementById('adminFab');
        if (adminFab) {
            if (currentUser.role === 'PEMBELI') {
                adminFab.classList.add('hidden');
            } else {
                adminFab.classList.remove('hidden');
            }
        }
        
        inisialisasiApp();
    } else {
        window.location.href = 'login.html';
    }
}

function tampilkanUserInfo(user) {
    const userNameEl = document.getElementById('userName');
    const userAvatarEl = document.getElementById('userAvatar');
    const userRoleEl = document.getElementById('userRole');
    const logoutBtn = document.getElementById('logoutBtn');
    if (userNameEl) userNameEl.innerHTML = user.username;
    if (userAvatarEl) userAvatarEl.innerHTML = user.username.charAt(0).toUpperCase();
    if (userRoleEl) userRoleEl.innerHTML = user.role || 'KASIR';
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
        card.dataset.produkId = p.id;
        card.addEventListener('click', (evt) => pilihProdukById(p.id, evt));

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

    if (select) {
        select.onchange = (event) => {
            const selectedId = event.target.value;
            if (selectedId) {
                pilihProdukById(selectedId);
            } else {
                const hargaManual = document.getElementById('hargaManual');
                if (hargaManual) hargaManual.value = '0';
                hitungSubtotal();
            }
        };
    }
}

let prevHarga = 0;
let prevBerat = 1000;
let syncInputInProgress = false;

function pilihProdukById(id, evt) {
    const select = document.getElementById('pilihProduk');
    if (select && id) select.value = id;
    const produk = produkList?.find(p => p.id == id);
    if (produk) {
        const hargaManual = document.getElementById('hargaManual');
        const beratManual = document.getElementById('beratManual');
        if (hargaManual) hargaManual.value = produk.hargaKilo || 0;
        if (beratManual && !beratManual.value) beratManual.value = '1000';
        if (hargaManual) prevHarga = parseFloat(hargaManual.value) || 0;
        if (beratManual) prevBerat = parseFloat(beratManual.value) || 1000;
    }
    hitungSubtotal();
    
    document.querySelectorAll('.produk-card').forEach(c => {
        c.classList.remove('border-electric-cobalt', 'ring-2', 'ring-electric-cobalt');
    });
    if (evt && evt.currentTarget) {
        evt.currentTarget.classList.add('border-electric-cobalt', 'ring-2', 'ring-electric-cobalt');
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

function sinkronHargaBerat(changedField) {
    if (syncInputInProgress) return;
    const hargaManualEl = document.getElementById('hargaManual');
    const beratManualEl = document.getElementById('beratManual');
    if (!hargaManualEl || !beratManualEl) return;

    const harga = parseFloat(hargaManualEl.value) || 0;
    const beratGram = parseFloat(beratManualEl.value) || 0;

    syncInputInProgress = true;
    if (changedField === 'harga' && prevHarga > 0) {
        const ratio = harga / prevHarga;
        if (ratio > 0) {
            const nextBerat = Math.max(1, Math.round(prevBerat * ratio));
            beratManualEl.value = nextBerat;
            prevBerat = nextBerat;
        }
        prevHarga = harga;
    } else if (changedField === 'berat' && prevBerat > 0) {
        const ratio = beratGram / prevBerat;
        if (ratio > 0) {
            const nextHarga = Math.max(1, Math.round(prevHarga * ratio));
            hargaManualEl.value = nextHarga;
            prevHarga = nextHarga;
        }
        prevBerat = beratGram;
    }

    hitungSubtotal();
    syncInputInProgress = false;
}

const hargaManualEl = document.getElementById('hargaManual');
const beratManualEl = document.getElementById('beratManual');
if (hargaManualEl) {
    hargaManualEl.addEventListener('focus', () => {
        prevHarga = parseFloat(hargaManualEl.value) || 0;
    });
    hargaManualEl.addEventListener('change', () => sinkronHargaBerat('harga'));
}
if (beratManualEl) {
    beratManualEl.addEventListener('focus', () => {
        prevBerat = parseFloat(beratManualEl.value) || 1000;
    });
    beratManualEl.addEventListener('input', () => sinkronHargaBerat('berat'));
}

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

    const metode = document.getElementById('metodePembayaran')?.value || 'Tunai';
    const total = keranjang.reduce((s, i) => s + (i.subtotal || 0), 0);
    let uang = 0;

    if (metode === 'Tunai') {
        const uangInput = document.getElementById('uangBayar');
        uang = parseFloat(uangInput?.value) || 0;
        if (!uang || uang < total) {
            showToast('Uang tidak cukup!', true);
            return;
        }
    } else {
        uang = total; // QRIS / Transfer exact payment
    }

    const kembalian = uang - total;

    // Simpan order ke Supabase
    const transaksiBaru = {
        tanggal: new Date().toISOString(),
        items: keranjang.map((i, idx) => ({
            nama: i.nama,
            beratGram: i.beratGram,
            beratKg: i.beratKg,
            harga: i.harga,
            subtotal: i.subtotal,
            ...(idx === 0 ? { metode_pembayaran: metode } : {})
        })),
        total: total,
        bayar: uang,
        kembalian: kembalian,
        // Append payment method langsung ke kasir username untuk kecocokan cepat
        kasir: (currentUser ? currentUser.username : 'admin') + ` (${metode})`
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
        supabaseClient.from('orders').insert([transaksiBaru]).select(),
        ...stokUpdates
    ]);

    if (orderResult.error) {
        console.error('Error saving order:', orderResult.error);
        showToast('❌ Gagal menyimpan transaksi!', true);
        return;
    }

    // Ambil detail transaksi terdaftar dari DB
    const insertedOrder = orderResult.data?.[0] || { id: 'TRX-' + Date.now(), tanggal: transaksiBaru.tanggal };
    
    // Simpan referensi transaksi terakhir untuk modal
    window.terakhirTransaksi = {
        id: insertedOrder.id,
        tanggal: insertedOrder.tanggal,
        total: total,
        bayar: uang,
        kembalian: kembalian,
        kasir: transaksiBaru.kasir,
        items: transaksiBaru.items,
        metode: metode
    };

    // Tampilkan modal sukses
    const shortId = insertedOrder.id.substring(0, 8).toUpperCase();
    document.getElementById('modalOrderId').textContent = shortId;
    document.getElementById('modalPaymentMethod').textContent = metode === 'Transfer' ? 'Transfer Bank BCA' : metode;
    document.getElementById('modalTotal').textContent = `Rp ${formatRupiah(total)}`;
    document.getElementById('successModal').classList.remove('hidden');

    // Reset keranjang
    keranjang = [];
    const uangInput = document.getElementById('uangBayar');
    if (uangInput) uangInput.value = '';
    renderProduk();
    renderKeranjang();
    hitungTotal();
    showToast('✅ Transaksi berhasil!');

    // Reload riwayat
    await loadRiwayat();
}

// ==================== METODE PEMBAYARAN DYNAMIC ====================
function switchMetodePembayaran() {
    const metode = document.getElementById('metodePembayaran')?.value || 'Tunai';
    const panelTunai = document.getElementById('panelTunai');
    const panelQRIS = document.getElementById('panelQRIS');
    const panelTransfer = document.getElementById('panelTransfer');
    const uangBayar = document.getElementById('uangBayar');

    if (!panelTunai || !panelQRIS || !panelTransfer) return;

    if (metode === 'Tunai') {
        panelTunai.classList.remove('hidden');
        panelQRIS.classList.add('hidden');
        panelTransfer.classList.add('hidden');
        if (uangBayar) uangBayar.required = true;
    } else if (metode === 'QRIS') {
        panelTunai.classList.add('hidden');
        panelQRIS.classList.remove('hidden');
        panelTransfer.classList.add('hidden');
        if (uangBayar) {
            uangBayar.required = false;
            uangBayar.value = '';
        }
    } else if (metode === 'Transfer') {
        panelTunai.classList.add('hidden');
        panelQRIS.classList.add('hidden');
        panelTransfer.classList.remove('hidden');
        if (uangBayar) {
            uangBayar.required = false;
            uangBayar.value = '';
        }
    }
}

// ==================== ACTIONS DIALOG SUKSES ====================
function tutupSuccessModal() {
    document.getElementById('successModal').classList.add('hidden');
}

function cetakPDFTerakhir() {
    if (!window.terakhirTransaksi) {
        showToast('Data transaksi tidak ditemukan!', true);
        return;
    }
    cetakStrukPDF(window.terakhirTransaksi);
}

function hubungiWATerakhir() {
    if (!window.terakhirTransaksi) {
        showToast('Data transaksi tidak ditemukan!', true);
        return;
    }
    bukaKonfirmasiWhatsApp(window.terakhirTransaksi);
}

// ==================== GENERATE STRUK PDF ====================
function cetakStrukPDF(transaksi) {
    const { jsPDF } = window.jspdf;
    
    // Hitung tinggi halaman dinamis berdasarkan jumlah item
    const itemHeight = 6;
    const baseHeight = 90;
    const pageHeight = baseHeight + (transaksi.items.length * itemHeight);
    
    // Buat PDF dengan lebar 80mm dan tinggi dinamis dalam mm (format struk kasir)
    const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [80, pageHeight]
    });

    // Font Styling
    doc.setFont("courier", "bold");
    doc.setFontSize(10);
    doc.text("🍍 GEMAH BUAH 🍎", 40, 10, { align: "center" });
    
    doc.setFont("courier", "normal");
    doc.setFontSize(7);
    doc.text("Premium Fruit Store", 40, 14, { align: "center" });
    doc.text("-------------------------------------", 40, 18, { align: "center" });
    
    // Meta Info
    const tanggalStr = new Date(transaksi.tanggal).toLocaleString('id-ID');
    doc.text(`Tgl   : ${tanggalStr}`, 5, 23);
    doc.text(`ID    : ${transaksi.id.substring(0, 8).toUpperCase()}`, 5, 27);
    doc.text(`Kasir : ${transaksi.kasir.split(' ')[0]}`, 5, 31);
    doc.text(`Bayar : ${transaksi.metode === 'Transfer' ? 'Transfer Bank' : transaksi.metode}`, 5, 35);
    doc.text("-------------------------------------", 40, 40, { align: "center" });

    // Header Tabel Struk
    doc.setFont("courier", "bold");
    doc.text("Item", 5, 44);
    doc.text("Qty(gr)", 35, 44);
    doc.text("Harga", 52, 44);
    doc.text("Subtotal", 75, 44, { align: "right" });
    doc.text("-------------------------------------", 40, 48, { align: "center" });

    // Daftar Item
    doc.setFont("courier", "normal");
    let currentY = 52;
    
    transaksi.items.forEach(i => {
        // Nama item (dipotong jika kepanjangan)
        const nama = i.nama.substring(0, 15);
        doc.text(nama, 5, currentY);
        doc.text(`${i.beratGram}g`, 35, currentY);
        doc.text(`${formatRupiah(i.harga)}`, 52, currentY);
        doc.text(`${formatRupiah(i.subtotal)}`, 75, currentY, { align: "right" });
        currentY += 6;
    });

    doc.text("-------------------------------------", 40, currentY, { align: "center" });
    currentY += 5;

    // Total & Kembalian
    doc.setFont("courier", "bold");
    doc.text("TOTAL   :", 5, currentY);
    doc.text(`Rp ${formatRupiah(transaksi.total)}`, 75, currentY, { align: "right" });
    currentY += 5;
    
    doc.setFont("courier", "normal");
    doc.text("BAYAR   :", 5, currentY);
    doc.text(`Rp ${formatRupiah(transaksi.bayar)}`, 75, currentY, { align: "right" });
    currentY += 5;
    
    doc.text("KEMBALI :", 5, currentY);
    doc.text(`Rp ${formatRupiah(transaksi.kembalian)}`, 75, currentY, { align: "right" });
    currentY += 8;

    // Catatan Kaki
    doc.setFont("courier", "bold");
    doc.text("Terima Kasih!", 40, currentY, { align: "center" });
    currentY += 4;
    doc.text("Belanja Lagi Ya! 🥭", 40, currentY, { align: "center" });

    // Simpan/Unduh file PDF
    doc.save(`Struk-GemahBuah-${transaksi.id.substring(0, 8).toUpperCase()}.pdf`);
}

// ==================== BUKA KONFIRMASI WHATSAPP ====================
function bukaKonfirmasiWhatsApp(transaksi) {
    const adminPhone = '6281215100164'; // Nomor WA Business Admin
    
    let message = `*KONFIRMASI PESANAN - GEMAH BUAH*\n`;
    message += `------------------------------------\n`;
    message += `*No. Transaksi:* ${transaksi.id.substring(0, 8).toUpperCase()}\n`;
    message += `*Tanggal:* ${new Date(transaksi.tanggal).toLocaleString('id-ID')}\n`;
    message += `*Metode Pembayaran:* ${transaksi.metode === 'Transfer' ? 'Transfer Bank BCA' : transaksi.metode}\n`;
    message += `*Status:* ${transaksi.metode === 'Tunai' ? 'LUNAS (Tunai)' : 'Menunggu Verifikasi Pembayaran'}\n`;
    message += `------------------------------------\n`;
    
    transaksi.items.forEach(i => {
        message += `• ${i.nama} (${i.beratGram}gr) - Rp ${formatRupiah(i.subtotal)}\n`;
    });
    
    message += `------------------------------------\n`;
    message += `*TOTAL TAGIHAN: Rp ${formatRupiah(transaksi.total)}*\n\n`;
    
    if (transaksi.metode === 'QRIS') {
        message += `Saya telah melakukan scan QRIS dan membayar sebesar *Rp ${formatRupiah(transaksi.total)}*. Harap verifikasi dan proses pesanan saya. Terima kasih!`;
    } else if (transaksi.metode === 'Transfer') {
        message += `Saya telah melakukan transfer ke rekening BCA sebesar *Rp ${formatRupiah(transaksi.total)}*. Harap verifikasi dan proses pesanan saya. Terima kasih!`;
    } else {
        message += `Pesanan tunai telah diselesaikan. Terima kasih!`;
    }
    
    const waUrl = `https://wa.me/${adminPhone}?text=${encodeURIComponent(message)}`;
    try {
        const newWindow = window.open(waUrl, '_blank', 'noopener,noreferrer');
        if (!newWindow) {
            console.warn('Popup blocked, redirecting current window to WhatsApp URL');
            window.location.href = waUrl;
        }
    } catch (error) {
        console.error('Gagal membuka WhatsApp:', error);
        window.location.href = waUrl;
    }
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
    switchMetodePembayaran(); // Sinkronkan UI panel pembayaran di awal

    const uangBayar = document.getElementById('uangBayar');
    if (uangBayar) {
        uangBayar.addEventListener('input', hitungKembalian);
    }

    // Jalankan cek sesi login saat pertama kali dimuat
    cekSesiLogin();
});