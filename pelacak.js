// Mencatat kunjungan ke tabel log_pengunjung (sekali per tab per halaman per akun)
(function () {
    const URL_API = 'https://gnytuyapiiickrieoboh.supabase.co/rest/v1/log_pengunjung';
    const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdueXR1eWFwaWlpY2tyaWVvYm9oIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE3NDAzMzksImV4cCI6MjA5NzMxNjMzOX0.-oa4YA-U8TDzWfrSHd9EkbnLNB8IyObFw0SziIkIpQo';
    try {
        const nip = sessionStorage.getItem('pegawai_nip');
        const nama = sessionStorage.getItem('pegawai_nama');
        const halaman = location.pathname.includes('dashboard-pegawai') ? 'Dashboard Pegawai' : 'Beranda';
        if (halaman === 'Dashboard Pegawai' && !nip) return;

        const tanda = 'kunjungan_' + halaman + '_' + (nip || 'tamu');
        if (sessionStorage.getItem(tanda)) return;

        // ID acak per browser, dasar hitungan pengunjung unik
        let id = localStorage.getItem('pendekar_visitor_id');
        if (!id) {
            id = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
            localStorage.setItem('pendekar_visitor_id', id);
        }

        sessionStorage.setItem(tanda, '1');
        fetch(URL_API, {
            method: 'POST',
            headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
            body: JSON.stringify({ visitor_id: id, halaman, nip, nama }),
            keepalive: true
        }).then(r => { if (!r.ok) sessionStorage.removeItem(tanda); })
          .catch(() => sessionStorage.removeItem(tanda));
    } catch (e) { /* pencatatan tidak boleh mengganggu halaman */ }
})();
