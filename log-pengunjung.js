// Menu "Log Pengunjung" di Admin Panel. Memakai `db` dari admin-panel.html
(function () {
    const NAMA_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    const PER_HALAMAN = 50;
    const sekarang = new Date(Date.now() + 7 * 3600 * 1000); // WIB
    let tahun = sekarang.getUTCFullYear();
    let bulan = sekarang.getUTCMonth() + 1;
    let halaman = 0;
    let urutanMuat = 0;

    // Isi log berasal dari publik, jadi wajib di-escape
    const aman = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const sel = 'padding:7px 8px; border-bottom:1px solid #edf2f9; text-align:left;';
    const tombolKecil = 'padding:6px 14px; border:1px solid #ddd; border-radius:8px; background:white; cursor:pointer; font-size:12px; font-weight:bold;';

    const tombol = document.createElement('button');
    tombol.textContent = '📈 Log Pengunjung';
    tombol.style.cssText = 'width:100%; padding:10px; margin-bottom:12px; border:none; border-radius:10px; background:#6f42c1; color:white; font-weight:bold; cursor:pointer;';

    const latar = document.createElement('div');
    latar.style.cssText = 'display:none; position:fixed; inset:0; background:rgba(26,35,58,0.5); z-index:100000; justify-content:center; align-items:center; padding:12px;';
    latar.innerHTML = `
        <div style="background:white; border-radius:16px; width:100%; max-width:720px; max-height:90vh; overflow-y:auto; padding:20px; color:#1a233a;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                <h3 style="margin:0; font-size:17px;">📈 Log Pengunjung</h3>
                <div style="display:flex; gap:8px;">
                    <select id="lp-tahun" style="${tombolKecil}"></select>
                    <button id="lp-tutup" style="${tombolKecil}">✕</button>
                </div>
            </div>
            <p style="font-size:12px; color:#888;">Klik baris bulan untuk melihat rinciannya. Unik = jumlah browser/perangkat berbeda dalam bulan itu.</p>
            <table style="width:100%; border-collapse:collapse; font-size:13px;">
                <thead><tr style="background:#f4f7fe;"><th style="${sel}">Bulan</th><th style="${sel}">Pengunjung Unik</th><th style="${sel}">Total Kunjungan</th></tr></thead>
                <tbody id="lp-rekap"></tbody>
            </table>
            <h4 id="lp-judul" style="margin:18px 0 8px;"></h4>
            <div style="overflow-x:auto;">
                <table style="width:100%; border-collapse:collapse; font-size:12px; white-space:nowrap;">
                    <thead><tr style="background:#f4f7fe;"><th style="${sel}">Waktu (WIB)</th><th style="${sel}">Halaman</th><th style="${sel}">Nama</th><th style="${sel}">NIP</th><th style="${sel}">ID Perangkat</th></tr></thead>
                    <tbody id="lp-log"></tbody>
                </table>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-top:10px; font-size:12px;">
                <button id="lp-sebelum" style="${tombolKecil}">‹ Sebelumnya</button>
                <span id="lp-info"></span>
                <button id="lp-sesudah" style="${tombolKecil}">Berikutnya ›</button>
            </div>
        </div>`;

    const $ = id => latar.querySelector('#' + id);
    const pesan = (kolom, teks) => `<tr><td colspan="${kolom}" style="${sel} text-align:center; color:#888;">${aman(teks)}</td></tr>`;

    async function muatRekap() {
        const diminta = tahun;
        $('lp-rekap').innerHTML = pesan(3, 'Memuat...');
        const { data, error } = await db.rpc('rekap_pengunjung', { p_tahun: diminta });
        if (diminta !== tahun) return;
        if (error) { $('lp-rekap').innerHTML = pesan(3, 'Gagal: ' + error.message); return; }
        $('lp-rekap').innerHTML = NAMA_BULAN.map((nama, i) => {
            const r = data.find(d => d.bulan === i + 1);
            return `<tr data-bulan="${i + 1}" style="cursor:pointer; ${i + 1 === bulan ? 'background:#f0e6fa; font-weight:bold;' : ''}">
                <td style="${sel}">${nama}</td><td style="${sel}">${r ? r.unik : 0}</td><td style="${sel}">${r ? r.kunjungan : 0}</td></tr>`;
        }).join('');
    }

    async function muatLog() {
        const urutan = ++urutanMuat;
        const awalBulan = (t, b) => `${t}-${String(b).padStart(2, '0')}-01T00:00:00+07:00`;
        $('lp-judul').textContent = `Rincian ${NAMA_BULAN[bulan - 1]} ${tahun}`;
        $('lp-log').innerHTML = pesan(5, 'Memuat...');
        $('lp-info').textContent = '';
        $('lp-sebelum').disabled = $('lp-sesudah').disabled = true;

        const { data, error, count } = await db.from('log_pengunjung')
            .select('*', { count: 'exact' })
            .gte('waktu', awalBulan(tahun, bulan))
            .lt('waktu', bulan === 12 ? awalBulan(tahun + 1, 1) : awalBulan(tahun, bulan + 1))
            .order('waktu', { ascending: false })
            .range(halaman * PER_HALAMAN, (halaman + 1) * PER_HALAMAN - 1);
        if (urutan !== urutanMuat) return;
        if (error) { $('lp-log').innerHTML = pesan(5, 'Gagal: ' + error.message); return; }

        $('lp-log').innerHTML = data.length ? data.map(d => `<tr>
            <td style="${sel}">${aman(new Date(d.waktu).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }))}</td>
            <td style="${sel}">${aman(d.halaman)}</td>
            <td style="${sel}">${aman(d.nama || 'Tamu')}</td>
            <td style="${sel}">${aman(d.nip || '-')}</td>
            <td style="${sel} color:#888;">${aman(d.visitor_id.slice(-6))}</td></tr>`).join('') : pesan(5, 'Belum ada kunjungan pada bulan ini.');

        const jumlahHalaman = Math.max(1, Math.ceil(count / PER_HALAMAN));
        $('lp-info').textContent = `Halaman ${halaman + 1} dari ${jumlahHalaman} (${count} catatan)`;
        $('lp-sebelum').disabled = halaman === 0;
        $('lp-sesudah').disabled = halaman + 1 >= jumlahHalaman;
    }

    for (let t = tahun; t >= 2026; t--) $('lp-tahun').add(new Option(t, t));
    tombol.onclick = () => { latar.style.display = 'flex'; halaman = 0; muatRekap(); muatLog(); };
    $('lp-tutup').onclick = () => { latar.style.display = 'none'; };
    $('lp-tahun').onchange = e => { tahun = Number(e.target.value); halaman = 0; muatRekap(); muatLog(); };
    $('lp-rekap').onclick = e => {
        const baris = e.target.closest('tr[data-bulan]');
        if (!baris) return;
        bulan = Number(baris.dataset.bulan); halaman = 0; muatRekap(); muatLog();
    };
    $('lp-sebelum').onclick = () => { halaman--; muatLog(); };
    $('lp-sesudah').onclick = () => { halaman++; muatLog(); };

    document.querySelector('.kotak-form h2').parentElement.querySelector('div').before(tombol);
    document.body.appendChild(latar);
})();
