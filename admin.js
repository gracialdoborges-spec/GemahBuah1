// ==================== KONFIGURASI SUPABASE ====================
const SUPABASE_URL = 'https://fkeiggoxcllwyugurgpr.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZrZWlnZ294Y2xsd3l1Z3VyZ3ByIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQwNDQ2NTAsImV4cCI6MjA5OTYyMDY1MH0.COShd2hF4JpqfIJDphuZRyCmxODWSkZ6jx4ffg95gxg';

const { createClient } = supabase;
const supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ==================== DATA GLOBAL ====================
let produkList = [];
let riwayat = [];

// ==================== CEK AKSES ADMIN ====================
function cekAksesAdmin() {
    const sesi = localStorage.getItem('kasir_session');
    if (!sesi) {
        alert('❌ Anda harus login terlebih dahulu!');
        window.location.href = 'login.html';
        return;
    }

    const user = JSON.parse(sesi);
    if (user.username !== 'admin') {
        alert('❌ Akses ditolak! Hanya admin yang boleh masuk.');
        window.location.href = 'index.html';
        return;
    }

    // Akses diterima, load data
    loadAdminData();
}

// ==================== SIDEBAR TAB SWITCHING ====================
function switchTab(tabId) {
    const sections = ['dashboard', 'tambah', 'kelola', 'riwayat'];
    sections.forEach(s => {
        const sec = document.getElementById(`section-${s}`);
        if (sec) {
            sec.classList.replace('block', 'hidden');
        }
        
        const btn = document.getElementById(`menu-${s}`);
        if (btn) {
            btn.className = 'w-full text-left px-5 py-3 rounded-full text-sm font-semibold tracking-wide flex items-center gap-3 transition-all duration-150 text-ash hover:text-graphite hover:bg-bone';
        }
    });

    const activeSec = document.getElementById(`section-${tabId}`);
    if (activeSec) {
        activeSec.classList.replace('hidden', 'block');
    }

    const activeBtn = document.getElementById(`menu-${tabId}`);
    if (activeBtn) {
        activeBtn.className = 'w-full text-left px-5 py-3 rounded-full text-sm font-semibold tracking-wide flex items-center gap-3 transition-all duration-150 bg-electric-cobalt text-white';
    }

    const titleEl = document.getElementById('activeTabTitle');
    const descEl = document.getElementById('activeTabDesc');
    
    if (tabId === 'dashboard') {
        titleEl.textContent = 'Dashboard';
        descEl.textContent = 'Ikhtisar data transaksi, omset, dan laporan keuangan toko.';
    } else if (tabId === 'tambah') {
        titleEl.textContent = 'Tambah Buah';
        descEl.textContent = 'Formulir untuk mendaftarkan variasi produk buah baru.';
    } else if (tabId === 'kelola') {
        titleEl.textContent = 'Kelola Produk';
        descEl.textContent = 'Manajemen stok, perbarui harga, atau hapus produk dari database.';
    } else if (tabId === 'riwayat') {
        titleEl.textContent = 'Riwayat Transaksi';
        descEl.textContent = 'Daftar semua transaksi kasir yang tersimpan secara real-time.';
    }
}

// ==================== LOAD DATA ====================
async function loadAdminData() {
    await Promise.all([loadProdukAdmin(), loadRiwayatAdmin()]);
    updateStatistik();
    filterLaporan('tahun');
}

async function loadProdukAdmin() {
    const { data, error } = await supabaseClient
        .from('products')
        .select('*')
        .order('id', { ascending: true });

    if (error) {
        console.error('Error loading produk:', error);
        showToast('❌ Gagal memuat data produk!', true);
        return;
    }

    produkList = data.map(p => ({
        id: p.id,
        nama: p.nama,
        hargaKilo: p.harga_kilo,
        stok: p.stok,
        gambar: p.gambar
    }));

    renderProdukList();
    updateStatistik();
}

async function loadRiwayatAdmin() {
    const { data, error } = await supabaseClient
        .from('orders')
        .select('*')
        .order('tanggal', { ascending: false });

    if (error) {
        console.error('Error loading riwayat:', error);
        showToast('❌ Gagal memuat riwayat!', true);
        riwayat = [];
        return;
    }

    riwayat = data
        .filter(r => r.kasir !== 'system_accounts')
        .map(r => ({
            id: r.id,
            tanggal: r.tanggal,
            tanggalFormatted: new Date(r.tanggal).toLocaleString('id-ID'),
            items: r.items || [],
            total: r.total,
            bayar: r.bayar,
            kembalian: r.kembalian,
            kasir: r.kasir
        }));

    renderRiwayatAdmin();
    updateStatistik();

    // Refresh laporan jika filter aktif
    const activeFilter = document.getElementById('filterTanggalSpesifik')?.value;
    if (activeFilter) {
        filterLaporanByDate();
    }
}

// ==================== RENDER PRODUK ====================
function renderProdukList() {
    const tbody = document.getElementById('produkList');
    if (!tbody) return;

    tbody.innerHTML = '';

    if (produkList.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center py-6 text-ash">Belum ada produk</td></tr>';
        return;
    }

    produkList.forEach(p => {
        const row = tbody.insertRow();
        row.className = 'hover:bg-bone transition-colors duration-150';
        row.innerHTML = `
            <td class="p-3 font-mono font-semibold">${p.id}</td>
            <td class="p-3"><img src="${p.gambar || 'https://placehold.co/50x50'}" class="w-10 h-10 object-cover rounded-images" onerror="this.src='https://placehold.co/50x50'"></td>
            <td class="p-3 font-semibold text-graphite">${p.nama}</td>
            <td class="p-3 text-electric-cobalt font-bold">Rp ${formatRupiah(p.hargaKilo)}</td>
            <td class="p-3">
                <input 
                    type="number" 
                    id="stok_${p.id}" 
                    value="${p.stok}" 
                    class="w-24 px-3 py-1.5 bg-paper border border-concrete text-obsidian rounded-full text-sm text-center focus:outline-none focus:border-electric-cobalt font-mono" 
                    min="0"
                >
            </td>
            <td class="p-3 text-center flex items-center justify-center gap-2">
                <button class="px-4 py-2 bg-electric-cobalt text-white font-semibold rounded-full hover:bg-opacity-90 active:scale-95 transition-all text-xs flex items-center gap-1" onclick="updateStok(${p.id})">
                    <i class="fas fa-save"></i> Simpan
                </button>
                <button class="px-4 py-2 bg-red-50 text-red-600 font-semibold rounded-full hover:bg-red-100 active:scale-95 transition-all text-xs flex items-center gap-1" onclick="deleteProduk(${p.id})">
                    <i class="fas fa-trash"></i> Hapus
                </button>
            </td>
        `;
    });
}

async function updateStok(id) {
    const stokInput = document.getElementById(`stok_${id}`);
    const stokBaru = parseFloat(stokInput.value);

    if (isNaN(stokBaru) || stokBaru < 0) {
        alert('Stok tidak valid!');
        return;
    }

    const { error } = await supabaseClient
        .from('products')
        .update({ stok: stokBaru })
        .eq('id', id);

    if (error) {
        showToast('❌ Gagal update stok!', true);
        return;
    }

    showToast('✅ Stok berhasil diupdate!');
    await loadProdukAdmin();
}

async function deleteProduk(id) {
    const produk = produkList.find(p => p.id === id);
    if (!produk) return;

    if (confirm(`Hapus produk ${produk.nama}?`)) {
        const { error } = await supabaseClient
            .from('products')
            .delete()
            .eq('id', id);

        if (error) {
            showToast('❌ Gagal menghapus!', true);
            return;
        }

        showToast(`✅ ${produk.nama} dihapus`);
        await loadProdukAdmin();
    }
}

async function tambahProduk() {
    const nama = document.getElementById('namaBaru').value.trim();
    const harga = parseFloat(document.getElementById('hargaBaru').value);
    const stok = parseFloat(document.getElementById('stokBaru').value);
    const gambar = document.getElementById('gambarBaru').value.trim() || 'https://placehold.co/80x80';

    if (!nama || isNaN(harga) || isNaN(stok)) {
        alert('Isi semua data dengan benar!');
        return;
    }

    const { error } = await supabaseClient
        .from('products')
        .insert([{ nama, harga_kilo: harga, stok, gambar }]);

    if (error) {
        showToast('❌ Gagal menambah produk!', true);
        return;
    }

    showToast(`✅ Produk ${nama} berhasil ditambahkan!`);
    
    // Reset inputs
    document.getElementById('namaBaru').value = '';
    document.getElementById('hargaBaru').value = '';
    document.getElementById('stokBaru').value = '';
    document.getElementById('gambarBaru').value = '';
    
    await loadProdukAdmin();
    
    // Alihkan ke kelola tab
    switchTab('kelola');
}

// ==================== RENDER RIWAYAT ====================
function renderRiwayatAdmin() {
    const container = document.getElementById('riwayatAdmin');
    if (!container) return;

    if (riwayat.length === 0) {
        container.innerHTML = '<div class="text-center py-10 text-ash">📭 Belum ada transaksi</div>';
        return;
    }

    container.innerHTML = '';

    riwayat.forEach(r => {
        const transactionDate = r.tanggalFormatted || new Date(r.tanggal).toLocaleString('id-ID');
        const itemsCount = r.items ? r.items.length : 0;
        const totalAmount = r.total || 0;

        let itemsHtml = '';
        if (r.items && r.items.length > 0) {
            itemsHtml = '<ul class="space-y-1 mt-3 pl-5 list-disc text-sm text-ash font-medium">';
            r.items.forEach(item => {
                const beratTampil = item.beratGram ? `${item.beratGram}gr` : `${item.beratKg}kg`;
                itemsHtml += `<li>${item.nama}: ${beratTampil} x Rp ${formatRupiah(item.harga)} = Rp ${formatRupiah(item.subtotal)}</li>`;
            });
            itemsHtml += '</ul>';
        }

        container.innerHTML += `
            <div class="bg-paper border border-concrete rounded-cards p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div class="space-y-1">
                    <div class="flex items-center gap-3">
                        <span class="text-xs font-bold text-ash font-mono">📅 ${transactionDate}</span>
                        <span class="text-xs px-2 py-0.5 bg-bone text-graphite rounded-tags font-semibold">${itemsCount} item</span>
                    </div>
                    ${itemsHtml}
                    ${r.kasir ? `<div class="text-[10px] text-ash font-semibold uppercase tracking-wider mt-2">🧑 Kasir: ${r.kasir}</div>` : ''}
                </div>
                <div class="text-right">
                    <div class="text-xs font-bold text-ash uppercase tracking-wider mb-1">Total Belanja</div>
                    <div class="text-xl font-black text-electric-cobalt">Rp ${formatRupiah(totalAmount)}</div>
                </div>
            </div>
        `;
    });
}

// ==================== STATISTIK ====================
function updateStatistik() {
    const totalProdukElem = document.getElementById('totalProduk');
    const totalStokElem = document.getElementById('totalStok');
    const totalTransaksiElem = document.getElementById('totalTransaksi');
    const totalOmsetElem = document.getElementById('totalOmset');

    if (totalProdukElem) totalProdukElem.innerText = produkList.length;

    const totalStok = produkList.reduce((sum, p) => sum + (p.stok || 0), 0);
    if (totalStokElem) totalStokElem.innerText = totalStok;

    if (totalTransaksiElem) totalTransaksiElem.innerText = riwayat.length;

    const totalOmset = riwayat.reduce((sum, r) => sum + (r.total || 0), 0);
    if (totalOmsetElem) totalOmsetElem.innerText = `Rp ${formatRupiah(totalOmset)}`;

    // Kalkulasi Statistik Metode Pembayaran
    let tunaiOmset = 0, tunaiTrx = 0;
    let qrisOmset = 0, qrisTrx = 0;
    let transferOmset = 0, transferTrx = 0;

    riwayat.forEach(r => {
        // Deteksi metode pembayaran
        let metode = 'Tunai'; // Default fallback
        
        // Cari di data item pertama
        if (r.items && r.items[0] && r.items[0].metode_pembayaran) {
            metode = r.items[0].metode_pembayaran;
        } else if (r.kasir && r.kasir.includes('(')) {
            // Atau parse dari format kasir: "username (Metode)"
            const match = r.kasir.match(/\(([^)]+)\)/);
            if (match && match[1]) {
                const parsedVal = match[1].trim();
                if (parsedVal === 'Tunai' || parsedVal === 'QRIS' || parsedVal === 'Transfer') {
                    metode = parsedVal;
                }
            }
        }

        const amt = r.total || 0;
        if (metode === 'Tunai') {
            tunaiOmset += amt;
            tunaiTrx++;
        } else if (metode === 'QRIS') {
            qrisOmset += amt;
            qrisTrx++;
        } else if (metode === 'Transfer') {
            transferOmset += amt;
            transferTrx++;
        }
    });

    const omsetTunaiEl = document.getElementById('omsetTunai');
    const transaksiTunaiEl = document.getElementById('transaksiTunai');
    const omsetQRISEl = document.getElementById('omsetQRIS');
    const transaksiQRISEl = document.getElementById('transaksiQRIS');
    const omsetTransferEl = document.getElementById('omsetTransfer');
    const transaksiTransferEl = document.getElementById('transaksiTransfer');

    if (omsetTunaiEl) omsetTunaiEl.innerText = `Rp ${formatRupiah(tunaiOmset)}`;
    if (transaksiTunaiEl) transaksiTunaiEl.innerText = `${tunaiTrx} trx`;
    if (omsetQRISEl) omsetQRISEl.innerText = `Rp ${formatRupiah(qrisOmset)}`;
    if (transaksiQRISEl) transaksiQRISEl.innerText = `${qrisTrx} trx`;
    if (omsetTransferEl) omsetTransferEl.innerText = `Rp ${formatRupiah(transferOmset)}`;
    if (transaksiTransferEl) transaksiTransferEl.innerText = `${transferTrx} trx`;
}

// ==================== LAPORAN & FILTER ====================
function filterLaporan(jenis) {
    const now = new Date();
    let filtered = [];
    let title = '';

    switch (jenis) {
        case 'hari':
            const today = now.toISOString().split('T')[0];
            filtered = riwayat.filter(r => r.tanggal && r.tanggal.split('T')[0] === today);
            title = `Laporan Hari Ini (${today})`;
            break;
        case 'bulan':
            const currentMonth = now.getMonth();
            const currentYear = now.getFullYear();
            filtered = riwayat.filter(r => {
                if (!r.tanggal) return false;
                const date = new Date(r.tanggal);
                return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
            });
            title = `Laporan Bulan ${now.toLocaleString('id-ID', { month: 'long', year: 'numeric' })}`;
            break;
        case 'tahun':
            const year = now.getFullYear();
            filtered = riwayat.filter(r => {
                if (!r.tanggal) return false;
                return new Date(r.tanggal).getFullYear() === year;
            });
            title = `Laporan Tahun ${year}`;
            break;
        default:
            filtered = riwayat;
            title = 'Semua Laporan';
    }

    const totalOmset = filtered.reduce((sum, r) => sum + (r.total || 0), 0);
    const totalTransaksi = filtered.length;

    const content = `
        <div class="space-y-6">
            <h3 class="text-sm font-bold text-graphite uppercase tracking-wider">${title}</h3>
            <div class="grid grid-cols-2 gap-4">
                <div class="bg-paper border border-concrete p-5 rounded-cards text-center">
                    <strong class="text-xs text-ash uppercase tracking-wider">Total Omset</strong>
                    <span class="block text-2xl font-black text-green-600 mt-1">Rp ${formatRupiah(totalOmset)}</span>
                </div>
                <div class="bg-paper border border-concrete p-5 rounded-cards text-center">
                    <strong class="text-xs text-ash uppercase tracking-wider">Total Transaksi</strong>
                    <span class="block text-2xl font-black text-electric-cobalt mt-1">${totalTransaksi}</span>
                </div>
            </div>
            <div class="divide-y divide-concrete bg-paper border border-concrete rounded-cards max-h-[300px] overflow-y-auto">
                ${filtered.length === 0 ? '<div class="text-center py-8 text-ash">📭 Tidak ada transaksi</div>' : ''}
                ${filtered.map(r => `
                    <div class="p-4 flex items-center justify-between hover:bg-bone transition-colors duration-150">
                        <div>
                            <strong class="text-xs text-graphite block font-mono">${new Date(r.tanggal).toLocaleString('id-ID')}</strong>
                            <span class="text-xs text-ash">${r.items ? r.items.map(i => `${i.nama} (${i.beratGram ? i.beratGram + 'gr' : i.beratKg + 'kg'})`).join(', ') : '-'}</span>
                        </div>
                        <span class="font-bold text-electric-cobalt text-sm">Rp ${formatRupiah(r.total)}</span>
                    </div>
                `).join('')}
            </div>
        </div>
    `;

    document.getElementById('laporanContent').innerHTML = content;
}

function filterLaporanByDate() {
    const dateInput = document.getElementById('filterTanggalSpesifik');
    const selectedDate = dateInput.value;

    if (!selectedDate) {
        alert('Pilih tanggal terlebih dahulu!');
        return;
    }

    const formattedDate = new Date(selectedDate).toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });

    const filtered = riwayat.filter(r => {
        if (!r.tanggal) return false;
        return r.tanggal.split('T')[0] === selectedDate;
    });

    const totalOmset = filtered.reduce((sum, r) => sum + (r.total || 0), 0);

    document.getElementById('selectedDateDisplay').innerHTML = `<i class="fas fa-calendar-check text-electric-cobalt"></i> ${formattedDate}`;
    document.getElementById('dateOmset').innerHTML = `Rp ${formatRupiah(totalOmset)}`;
    document.getElementById('dateTransaksiCount').innerHTML = filtered.length;

    const listContainer = document.getElementById('dateTransaksiList');
    if (filtered.length === 0) {
        listContainer.innerHTML = '<div class="text-center py-6 text-ash">📭 Tidak ada transaksi</div>';
    } else {
        listContainer.innerHTML = filtered.map(r => `
            <div class="py-3 flex justify-between items-center text-xs">
                <div>
                    <span class="font-bold text-graphite block">⏰ ${new Date(r.tanggal).toLocaleTimeString('id-ID')}</span>
                    <span class="text-ash">${r.kasir || 'admin'}</span>
                </div>
                <strong class="text-electric-cobalt">Rp ${formatRupiah(r.total)}</strong>
            </div>
        `).join('');
    }

    document.getElementById('tanggalSpesifikResult').classList.remove('hidden');

    // Update laporan utama
    const content = `
        <div class="space-y-6">
            <h3 class="text-sm font-bold text-graphite uppercase tracking-wider">Laporan Tanggal ${formattedDate}</h3>
            <div class="grid grid-cols-2 gap-4">
                <div class="bg-paper border border-concrete p-5 rounded-cards text-center">
                    <strong class="text-xs text-ash uppercase tracking-wider">Total Omset</strong>
                    <span class="block text-2xl font-black text-green-600 mt-1">Rp ${formatRupiah(totalOmset)}</span>
                </div>
                <div class="bg-paper border border-concrete p-5 rounded-cards text-center">
                    <strong class="text-xs text-ash uppercase tracking-wider">Total Transaksi</strong>
                    <span class="block text-2xl font-black text-electric-cobalt mt-1">${filtered.length}</span>
                </div>
            </div>
            <div class="divide-y divide-concrete bg-paper border border-concrete rounded-cards max-h-[300px] overflow-y-auto">
                ${filtered.map(r => `
                    <div class="p-4 flex items-center justify-between hover:bg-bone transition-colors duration-150">
                        <div>
                            <strong class="text-xs text-graphite block font-mono">${new Date(r.tanggal).toLocaleString('id-ID')}</strong>
                            <span class="text-xs text-ash">${r.items ? r.items.map(i => `${i.nama} (${i.beratGram ? i.beratGram + 'gr' : i.beratKg + 'kg'})`).join(', ') : '-'}</span>
                        </div>
                        <span class="font-bold text-electric-cobalt text-sm">Rp ${formatRupiah(r.total)}</span>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
    document.getElementById('laporanContent').innerHTML = content;
}

function resetFilterDate() {
    document.getElementById('filterTanggalSpesifik').value = '';
    document.getElementById('tanggalSpesifikResult').classList.add('hidden');
    filterLaporan('tahun');
}

async function hapusSemuaRiwayatAdmin() {
    if (confirm('⚠️ YAKIN ingin menghapus SEMUA riwayat transaksi? Data tidak dapat dikembalikan!')) {
        const { error } = await supabaseClient
            .from('orders')
            .delete()
            .neq('id', '00000000-0000-0000-0000-000000000000'); // hapus semua

        if (error) {
            showToast('❌ Gagal menghapus riwayat!', true);
            return;
        }

        showToast('✅ Semua riwayat transaksi telah dihapus!');
        riwayat = [];
        renderRiwayatAdmin();
        updateStatistik();
        filterLaporan('tahun');
    }
}

async function resetAllStokAdmin() {
    if (confirm('Reset semua stok produk ke 100kg?')) {
        const updates = produkList.map(p =>
            supabaseClient.from('products').update({ stok: 100 }).eq('id', p.id)
        );
        await Promise.all(updates);
        showToast('✅ Semua stok direset ke 100kg');
        await loadProdukAdmin();
    }
}

// ==================== EXPORT ====================
function exportLaporanAdmin() {
    if (riwayat.length === 0) {
        alert('Tidak ada data untuk diekspor!');
        return;
    }

    const data = riwayat.map(r => ({
        'Tanggal': new Date(r.tanggal).toLocaleString('id-ID'),
        'Total': r.total,
        'Item': r.items ? r.items.map(i => `${i.nama}(${i.beratGram ? i.beratGram + 'gr' : i.beratKg + 'kg'})`).join(', ') : '-',
        'Kasir': r.kasir || '-'
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Laporan Transaksi');
    XLSX.writeFile(wb, `laporan_transaksi_${new Date().toISOString().split('T')[0]}.xlsx`);
    showToast('✅ Laporan berhasil diekspor!');
}

function exportToPDFAdmin() {
    if (riwayat.length === 0) {
        alert('Tidak ada data untuk diekspor!');
        return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    doc.setFontSize(16);
    doc.text('Laporan Transaksi Gemah Buah', 14, 20);
    doc.setFontSize(10);
    doc.text(`Tanggal cetak: ${new Date().toLocaleString('id-ID')}`, 14, 30);
    doc.text(`Total Transaksi: ${riwayat.length}`, 14, 37);

    let y = 50;
    doc.setFontSize(10);

    riwayat.slice(0, 20).forEach((r, i) => {
        if (y > 270) {
            doc.addPage();
            y = 20;
        }
        const date = new Date(r.tanggal).toLocaleString('id-ID');
        doc.text(`${i + 1}. ${date} - Rp ${formatRupiah(r.total)} - ${r.items ? r.items.length : 0} item`, 14, y);
        y += 7;
    });

    doc.save(`laporan_transaksi_${new Date().toISOString().split('T')[0]}.pdf`);
    showToast('✅ PDF berhasil dibuat!');
}

// ==================== UTILITAS ====================
function formatRupiah(angka) {
    if (isNaN(angka) || angka === undefined || angka === null) return '0';
    return Math.round(angka).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function showToast(msg, isError = false) {
    const toast = document.getElementById('adminToast');
    if (!toast) return;

    toast.textContent = msg;
    if (isError) {
        toast.style.background = '#f44336';
    } else {
        toast.style.background = '#2f59f8'; // Electric Cobalt
    }
    
    toast.classList.remove('hidden');
    setTimeout(() => {
        toast.classList.add('hidden');
    }, 2500);
}

// Clock
function updateClock() {
    const now = new Date();
    const timeEl = document.getElementById('liveTime');
    if (timeEl) timeEl.innerHTML = now.toLocaleTimeString('id-ID');
}
setInterval(updateClock, 1000);
updateClock();

// ==================== INIT ====================
document.addEventListener('DOMContentLoaded', () => {
    cekAksesAdmin();
});