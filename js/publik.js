/* publik.js — halaman untuk pengunjung: beranda, berita, guru, galeri, PPDB, cek status, masuk. */
'use strict';

function halPublik(id, judul, render) {
  Router.daftar(id, {
    area: 'publik', judul: judul, kerangka: 'publik',
    muat: function () { return [['pub.boot', {}]]; },
    render: function (ctx) { return ctx.data().then(function (h) { Shell.gambarPublik(h[0]); return render(ctx, h[0]); }); }
  });
}

function kartuBerita(b) {
  var m = String(b.tanggal).match(/^(\d{4})-(\d\d)-(\d\d)/), warna = { Pengumuman: 'kuning', Berita: 'merah', Prestasi: 'hijau' }[b.kategori] || '';
  return '<article class="kartu berita">' + (idDrive(b.gambar_url) ? '<div class="gambar">' + img(b.gambar_url, b.judul, 640) + '</div>' : '') +
    '<div class="isi"><div class="flex antara gap-1">' + (m ? '<span class="tgl"><b>' + (+m[3]) + '</b>' + BLN[m[2] - 1] + ' ' + m[1] + '</span>' : '') +
    '<span class="lencana ' + warna + '">' + esc(b.kategori) + '</span></div><h3>' + esc(b.judul) + '</h3><p>' + esc(b.konten) + '</p>' +
    '<button class="btn btn-teks" data-berita="' + esc(b.id) + '">Baca selengkapnya ' + ik('arrow-right') + (b.lampiran_url ? ' <span class="lencana">PDF</span>' : '') + '</button></div></article>';
}
function detailBerita(b) {
  var lamp = idDrive(b.lampiran_url);
  buka(b.judul, '<p class="redup kecil">' + tgl(b.tanggal) + ' · ' + esc(b.kategori) + ' · ' + esc(b.penulis) + '</p>' +
    (idDrive(b.gambar_url) ? '<img class="pratinjau-img" src="' + gambar(b.gambar_url, 1200) + '" alt="' + esc(b.judul) + '" referrerpolicy="no-referrer">' : '') +
    '<div class="praformat">' + esc(b.konten) + '</div>' + (lamp ? '<iframe class="pratinjau mt-2" src="' + DRIVE + '/file/d/' + lamp + '/preview" title="Surat edaran"></iframe>' : ''),
    (lamp ? '<a class="btn btn-marun" target="_blank" rel="noopener" href="' + DRIVE + '/uc?export=download&id=' + lamp + '">' + ik('download') + ' Unduh PDF</a>' : '') +
    '<button class="btn btn-lembut" data-bagikan="' + esc(b.id) + '">' + ik('share') + ' Bagikan</button>');
  if (b.status === 'Terbit' && !SS.get('lihat_' + b.id)) { SS.set('lihat_' + b.id, '1'); T('pub.dilihat', { id: b.id }, { diam: true }).catch(function () { }); }
}
document.addEventListener('click', function (ev) {
  var t = ev.target.closest('[data-berita],[data-bagikan],[data-galeri]');
  if (!t) return;
  var pub = (Data.c[Data.kunci('pub.boot', {})] || {}).d || { berita: [], galeri: [] };
  if (t.dataset.berita) { var b = pub.berita.filter(function (x) { return x.id === t.dataset.berita; })[0]; if (b) detailBerita(b); }
  if (t.dataset.galeri) { var g = pub.galeri.filter(function (x) { return x.id === t.dataset.galeri; })[0]; if (g) pratinjauDrive(g.file_url, g.judul_kegiatan, g.tipe_media === 'dokumen'); }
  if (t.dataset.bagikan) {
    var url = location.href.split('#')[0] + '#/berita?id=' + t.dataset.bagikan, judul = $('#modalJudul').textContent;
    if (navigator.share) navigator.share({ title: judul, url: url }).catch(function () { });
    else window.open('https://wa.me/?text=' + encodeURIComponent(judul + ' ' + url), '_blank', 'noopener');
  }
});
var avatarGuru = function (g) { return '<div class="avatar">' + (idDrive(g.foto_url) ? img(g.foto_url, 'Foto ' + g.nama_lengkap, 240) : esc(inisial(g.nama_lengkap))) + '</div>'; };
function kartuGuru(g) {
  return '<article class="kartu guru' + (/kepala sekolah/i.test(g.jabatan) ? ' utama-guru' : '') + '">' + avatarGuru(g) + '<span class="lencana">' + esc(g.jabatan) + '</span><h3>' + esc(g.nama_lengkap) + '</h3>' +
    (g.nip ? '<div class="kecil redup">NIP. ' + esc(g.nip) + '</div>' : '') + '</article>';
}
function chip(daftar, aktif, kunci) {
  return daftar.map(function (k) { return '<button type="button" data-chip="' + kunci + '" data-nilai="' + esc(k) + '" aria-pressed="' + (k === aktif) + '">' + esc(k) + '</button>'; }).join('');
}

/* ---------------- Beranda ---------------- */
halPublik('beranda', '', function (ctx, d) {
  var c = d.config, buka_ = c.ppdb_status === 'Buka';
  ctx.el.innerHTML =
    '<section class="hero' + (idDrive(c.banner_url) ? ' berbanner' : '') + '" style="' + (idDrive(c.banner_url) ? '--banner:url(&quot;' + gambar(c.banner_url, 1600) + '&quot;)' : '') + '"><div class="wadah hero-grid"><div>' +
    '<span class="pil">' + ik('patch-check') + ' Website resmi sekolah</span><h1 class="judul-hero">' + esc(c.hero_judul) + '</h1><p class="lead-hero">' + esc(c.hero_deskripsi) + '</p>' +
    '<div class="flex wrap gap-1"><a class="btn btn-marun" href="#/ppdb">Daftar PPDB ' + ik('arrow-right') + '</a><a class="btn btn-lembut" href="#/berita">Berita &amp; kegiatan ' + ik('newspaper') + '</a></div></div>' +
    '<form class="kartu kartu-cepat" id="formCepat" novalidate><div class="flex antara tengah-v mb-1"><span class="eyebrow mb-0">Pendaftaran cepat</span>' + lencana(buka_ ? 'Terbit' : 'Gagal', buka_ ? 'PPDB dibuka' : 'PPDB ditutup') + '</div>' +
    '<h2 class="h4">Penerimaan Siswa Baru</h2><p class="redup kecil">Isi tiga data ini, lalu lengkapi berkas di formulir PPDB.</p>' +
    '<div class="field"><label class="label" for="cNama">Nama calon siswa</label><input class="input" id="cNama" name="nama_siswa" required maxlength="100" autocomplete="off"></div>' +
    '<div class="field"><label class="label" for="cOrtu">Nama orang tua / wali</label><input class="input" id="cOrtu" name="nama_ortu" required maxlength="100" autocomplete="name"></div>' +
    '<div class="field"><label class="label" for="cWa">Nomor WhatsApp aktif</label><input class="input" id="cWa" name="no_wa" required inputmode="tel" autocomplete="tel" placeholder="081234567890"></div>' +
    '<button class="btn btn-marun w-100">Lanjutkan pendaftaran ' + ik('send') + '</button></form></div></section>' +
    '<div class="wadah"><div class="grid g-4 statistik">' + [['people', c.jumlah_siswa, 'Siswa aktif'], ['person-badge', c.jumlah_guru, 'Guru & tendik'], ['door-open', c.jumlah_rombel, 'Rombongan belajar'], ['award', c.akreditasi, 'Akreditasi']]
      .map(function (x) { return '<div class="kartu angka">' + ik(x[0]) + '<b>' + esc(x[1]) + '</b><span class="redup kecil">' + x[2] + '</span></div>'; }).join('') + '</div></div>' +
    '<section class="wadah bagian sambutan"><figure class="kartu kepsek"><div class="foto">' + (idDrive(c.foto_kepsek_url) ? img(c.foto_kepsek_url, 'Foto ' + c.kepala_sekolah, 600) : ik('person-fill')) +
    '</div><figcaption><b class="serif blok">' + esc(c.kepala_sekolah) + '</b><span class="kecil redup">Kepala Sekolah</span></figcaption></figure>' +
    '<div><span class="eyebrow">Sambutan Kepala Sekolah</span><h2>Tempat setiap anak bertumbuh, berkembang, &amp; bersinar</h2><p class="redup praformat">' + esc(c.sambutan) + '</p>' +
    '<a class="btn btn-garis" href="#/guru">Kenali guru &amp; staf ' + ik('arrow-right') + '</a></div></section>' +
    '<section class="pita"><div class="wadah bagian"><div class="flex antara wrap gap-1 mb-2" style="align-items:flex-end"><div><span class="eyebrow">Kabar &amp; agenda sekolah</span><h2 class="mb-0">Berita &amp; Pengumuman Terbaru</h2></div>' +
    '<a class="btn btn-teks" href="#/berita">Lihat semua ' + ik('arrow-right') + '</a></div><div class="grid g-3">' + (d.berita.slice(0, 3).map(kartuBerita).join('') || kosong('Belum ada berita.')) + '</div></div></section>' +
    '<section class="wadah bagian teks-tengah"><span class="eyebrow">Tenaga pendidik</span><h2>Guru &amp; Staf Berdedikasi</h2><div class="grid g-4 mt-2">' + (d.guru.slice(0, 4).map(kartuGuru).join('') || kosong('Belum ada data guru.')) +
    '</div><a class="btn btn-lembut mt-3" href="#/guru">Lihat direktori lengkap ' + ik('people') + '</a></section>' +
    '<section class="ajakan"><div class="wadah"><div class="kotak-ajakan"><div><span class="eyebrow terang">Tahun ajaran ' + esc(c.tahun_ajaran) + '</span><h2>Mari bergabung bersama keluarga besar ' + esc(c.nama_sekolah) + '</h2><p class="mb-0">' + esc(c.ppdb_info) + '</p></div>' +
    '<div class="flex wrap gap-1"><a class="btn btn-emas" href="#/ppdb">' + ik('pencil-square') + ' Daftar sekarang</a>' + (hp08(c.wa_kontak) ? '<a class="btn btn-lembut" href="https://wa.me/62' + hp08(c.wa_kontak).slice(1) + '" target="_blank" rel="noopener">' + ik('whatsapp') + ' Hubungi panitia</a>' : '') + '</div></div></div></section>';
  ctx.on('submit', '#formCepat', function (ev, f) {
    ev.preventDefault();
    if (!f.reportValidity()) return;
    var v = nilaiForm(f);
    if (!hp08(v.no_wa)) return toast('Nomor WhatsApp tidak valid. Contoh: 081234567890.', true);
    var draf = SS.json('pk_draf') || {};
    draf.nama_siswa = v.nama_siswa; draf.nama_ortu = v.nama_ortu; draf.no_wa = hp08(v.no_wa);
    SS.set('pk_draf', JSON.stringify(draf));
    location.hash = '#/ppdb';
  });
});

/* ---------------- Berita ---------------- */
halPublik('berita', 'Berita & Pengumuman', function (ctx, d) {
  var s = hst('berita', { kat: 'Semua', n: 9, q: '' });
  ctx.el.innerHTML = '<div class="kepala"><div class="wadah"><span class="pil">Warta &amp; publikasi resmi</span><h1>Papan Informasi &amp; Pengumuman</h1><p>Berita terkini, surat edaran, dan prestasi peserta didik.</p></div></div>' +
    '<div class="wadah bagian"><label class="cari">' + ik('search') + '<input id="cariBerita" type="search" value="' + esc(s.q) + '" placeholder="Cari berita, pengumuman, atau prestasi" aria-label="Cari berita"></label>' +
    '<div class="chips" id="chipBerita"></div><p class="redup kecil" id="infoBerita" aria-live="polite"></p><div class="grid g-3" id="daftarBerita"></div>' +
    '<div class="teks-tengah mt-3"><button class="btn btn-lembut d-none" id="lagiBerita">Muat lebih banyak</button></div></div>';
  var gambarDaftar = function () {
    $('#chipBerita', ctx.el).innerHTML = chip(['Semua', 'Pengumuman', 'Berita', 'Prestasi'], s.kat, 'kat');
    var q = s.q.toLowerCase(), f = d.berita.filter(function (b) { return (s.kat === 'Semua' || b.kategori === s.kat) && (!q || (b.judul + ' ' + b.konten).toLowerCase().indexOf(q) > -1); });
    $('#daftarBerita', ctx.el).innerHTML = f.slice(0, s.n).map(kartuBerita).join('') || kosong('Tidak ada berita yang cocok.', 'search');
    $('#infoBerita', ctx.el).textContent = f.length + ' informasi ditemukan';
    $('#lagiBerita', ctx.el).classList.toggle('d-none', f.length <= s.n);
  };
  gambarDaftar();
  ctx.on('input', '#cariBerita', tunda(function (ev, t) { s.q = t.value; s.n = 9; gambarDaftar(); }, 200));
  ctx.on('click', '[data-chip]', function (ev, t) { s.kat = t.dataset.nilai; s.n = 9; gambarDaftar(); });
  ctx.on('click', '#lagiBerita', function () { s.n += 9; gambarDaftar(); });
  if (ctx.q.id) ctx.nanti(function () { var b = d.berita.filter(function (x) { return x.id === ctx.q.id; })[0]; if (b && !$('#modal').open) detailBerita(b); });
});

/* ---------------- Guru ---------------- */
halPublik('guru', 'Guru & Staf', function (ctx, d) {
  var s = hst('guru', { jab: 'Semua', q: '' }), jabatan = ['Semua'];
  d.guru.forEach(function (g) { if (jabatan.indexOf(g.jabatan) === -1) jabatan.push(g.jabatan); });
  ctx.el.innerHTML = '<div class="kepala"><div class="wadah"><span class="pil">Civitas akademika</span><h1>Direktori Guru &amp; Tenaga Kependidikan</h1><p>Mengenal pendidik dan tenaga kependidikan sekolah kami.</p></div></div>' +
    '<div class="wadah bagian"><div class="chips" id="chipGuru"></div><label class="cari">' + ik('search') + '<input id="cariGuru" type="search" value="' + esc(s.q) + '" placeholder="Cari nama atau NIP" aria-label="Cari guru"></label><div class="grid g-4" id="daftarGuru"></div></div>';
  var gambarDaftar = function () {
    $('#chipGuru', ctx.el).innerHTML = chip(jabatan, s.jab, 'jab');
    var q = s.q.toLowerCase(), f = d.guru.filter(function (g) { return (s.jab === 'Semua' || g.jabatan === s.jab) && (!q || (g.nama_lengkap + ' ' + g.nip).toLowerCase().indexOf(q) > -1); });
    $('#daftarGuru', ctx.el).innerHTML = f.map(kartuGuru).join('') || kosong('Data guru tidak ditemukan.', 'search');
  };
  gambarDaftar();
  ctx.on('input', '#cariGuru', tunda(function (ev, t) { s.q = t.value; gambarDaftar(); }, 200));
  ctx.on('click', '[data-chip]', function (ev, t) { s.jab = t.dataset.nilai; gambarDaftar(); });
});

/* ---------------- Galeri ---------------- */
halPublik('galeri', 'Galeri & Prestasi', function (ctx, d) {
  var s = hst('galeri', { tipe: 'Semua' });
  ctx.el.innerHTML = '<div class="kepala"><div class="wadah"><span class="pil">Dokumentasi resmi</span><h1>Galeri Kegiatan &amp; Prestasi</h1><p>Momen belajar, ekstrakurikuler, dan capaian siswa.</p></div></div>' +
    '<div class="wadah bagian"><div class="chips" id="chipGaleri"></div><div class="galeri" id="daftarGaleri"></div></div>';
  var gambarDaftar = function () {
    $('#chipGaleri', ctx.el).innerHTML = chip(['Semua', 'Foto', 'Dokumen'], s.tipe, 'tipe');
    var f = d.galeri.filter(function (g) { return s.tipe === 'Semua' || g.tipe_media === s.tipe.toLowerCase(); });
    $('#daftarGaleri', ctx.el).innerHTML = f.map(function (g) {
      return '<button type="button" class="ubin" data-galeri="' + esc(g.id) + '">' + (g.tipe_media === 'dokumen' ? ik('file-earmark-pdf') : img(g.file_url, g.judul_kegiatan, 640)) +
        '<span><small>' + tgl(g.tanggal) + '</small><b class="serif">' + esc(g.judul_kegiatan) + '</b></span></button>';
    }).join('') || kosong('Belum ada dokumentasi.', 'images');
  };
  gambarDaftar();
  ctx.on('click', '[data-chip]', function (ev, t) { s.tipe = t.dataset.nilai; gambarDaftar(); });
});

/* ---------------- PPDB ---------------- */
var BERKAS_PPDB = [['kk', 'Kartu Keluarga', 'file-earmark-text'], ['akta', 'Akta Kelahiran', 'shield-check'], ['foto', 'Pas Foto', 'person-square']];
halPublik('ppdb', 'PPDB Online', function (ctx, d) {
  var c = d.config, s = hst('ppdb', { sesi: uuid(), berkas: {}, nama: {}, sukses: null });
  var kepala = '<div class="kepala"><div class="wadah"><span class="pil">' + (c.ppdb_status === 'Buka' ? 'Pendaftaran dibuka' : 'Pendaftaran ditutup') + '</span><h1>Pendaftaran Peserta Didik Baru</h1><p>Tahun ajaran ' + esc(c.tahun_ajaran) + '. Isi data dengan benar sesuai dokumen resmi.</p></div></div>';
  if (s.sukses) {
    var r = s.sukses;
    ctx.el.innerHTML = kepala + '<div class="wadah bagian sempit"><div class="kartu teks-tengah" role="status">' + ik('check-circle-fill', 'ikon-besar') + '<h2 class="h4 mt-1">Pendaftaran ' + esc(r.nama_siswa) + ' berhasil</h2>' +
      '<p class="redup mb-0">Nomor pendaftaran Anda</p><div class="nomor-daftar">' + esc(r.no_pendaftaran) + '</div><p class="redup">' + (r.notif ? 'Notifikasi WhatsApp sedang dikirim.' : 'Simpan atau catat nomor ini.') + '</p>' +
      '<div class="flex wrap gap-1" style="justify-content:center"><button class="btn btn-marun" id="unduhBukti">' + ik('download') + ' Unduh bukti (PDF)</button><a class="btn btn-lembut" href="#/cek">Cek status</a>' +
      '<button class="btn btn-teks" id="daftarLagi">Daftarkan anak lain</button></div></div></div>';
    ctx.on('click', '#unduhBukti', function (ev, t) { buktiPDF(r, c, t); });
    ctx.on('click', '#daftarLagi', function () { s.sukses = null; Router.tampilkan({ diam: true }); });
    return;
  }
  if (c.ppdb_status !== 'Buka') {
    ctx.el.innerHTML = kepala + '<div class="wadah bagian sempit"><div class="kartu teks-tengah">' + ik('calendar-x', 'ikon-besar') + '<h2 class="h4 mt-1">Pendaftaran sedang ditutup</h2><p class="redup">Pantau jadwal pembukaan di menu Berita &amp; Pengumuman.</p><a class="btn btn-marun" href="#/berita">Lihat pengumuman</a></div></div>';
    return;
  }
  var f = function (id, label, attr, bantu, galat) {
    return '<div class="field"><label class="label" for="' + id + '">' + label + '</label><input class="input" id="' + id + '" name="' + id + '" ' + attr + '>' + (bantu ? '<div class="bantu" id="b_' + id + '">' + bantu + '</div>' : '') + '<div class="galat">' + (galat || 'Wajib diisi.') + '</div></div>';
  };
  ctx.el.innerHTML = kepala + '<div class="wadah bagian"><div class="dua-kolom"><form class="kartu" id="formPPDB" novalidate>' +
    '<h2 class="subjudul">' + ik('person-vcard') + ' 1. Identitas calon siswa</h2>' +
    f('nama_siswa', 'Nama lengkap siswa *', 'required maxlength="100"', '', 'Isi nama sesuai akta kelahiran.') +
    f('nik', 'NIK siswa (16 digit) *', 'required inputmode="numeric" maxlength="16" pattern="\\d{16}"', '0 / 16 digit', 'NIK harus 16 digit angka.') +
    '<div class="grid g-2">' + f('tempat_lahir', 'Tempat lahir *', 'required maxlength="60"') + f('tanggal_lahir', 'Tanggal lahir *', 'type="date" required max="' + hariIni() + '"') + '</div>' +
    '<fieldset><legend class="label">Jenis kelamin *</legend><div class="flex wrap gap-1"><label class="pilihan"><input type="radio" name="jenis_kelamin" value="Laki-laki" required> Laki-laki</label><label class="pilihan"><input type="radio" name="jenis_kelamin" value="Perempuan"> Perempuan</label></div></fieldset>' +
    '<h2 class="subjudul mt-3">' + ik('people') + ' 2. Orang tua / wali</h2>' +
    '<div class="grid g-2">' + f('nama_ortu', 'Nama orang tua / wali *', 'required maxlength="100" autocomplete="name"') + f('no_wa', 'Nomor WhatsApp *', 'required inputmode="tel" maxlength="18" autocomplete="tel"', 'Contoh: 081234567890', 'Nomor WhatsApp tidak valid.') + '</div>' +
    f('email', 'Email (opsional)', 'type="email" maxlength="120" autocomplete="email"', 'Salinan notifikasi juga dikirim ke email ini bila diaktifkan sekolah.', 'Format email tidak valid.') +
    '<div class="field"><label class="label" for="alamat">Alamat lengkap (RT/RW/Desa) *</label><textarea class="input" id="alamat" name="alamat" rows="3" required maxlength="300"></textarea><div class="galat">Wajib diisi.</div></div>' +
    '<label class="cek mb-2"><input type="checkbox" name="opt_out_wa"><span>Jangan kirim notifikasi WhatsApp ke nomor saya</span></label>' +
    '<h2 class="subjudul mt-3">' + ik('cloud-arrow-up') + ' 3. Unggah dokumen</h2><p class="redup kecil">JPG, PNG, atau PDF, maksimal 2 MB. Foto berukuran besar diperkecil otomatis.</p>' +
    '<div class="grid g-3">' + BERKAS_PPDB.map(function (b) {
      return '<label class="unggah' + (s.berkas[b[0]] ? ' terisi' : '') + '" id="u-' + b[0] + '">' + ik(b[2]) + '<b class="kecil">' + b[1] + ' *</b><span class="nama">' + (s.nama[b[0]] ? '✓ ' + esc(s.nama[b[0]]) : 'Ketuk untuk memilih berkas') + '</span>' +
        '<input type="file" accept=".jpg,.jpeg,.png,.pdf" data-berkas="' + b[0] + '" aria-label="Unggah ' + b[1] + '"></label>';
    }).join('') + '</div>' +
    '<div class="d-none" id="progresWadah" role="status" aria-live="polite"><div class="progres"><i id="progresBar"></i></div><div class="kecil mt-1" id="progresTeks"></div></div>' +
    '<p class="redup mini mt-2">Isian tersimpan otomatis di tab ini sampai pendaftaran terkirim.</p>' +
    '<div class="flex akhir mt-2"><button class="btn btn-marun" id="tombolKirim">Kirim pendaftaran ' + ik('arrow-right') + '</button></div></form>' +
    '<aside><div class="kartu mb-2"><h2 class="h5">' + ik('list-check') + ' Informasi PPDB</h2><p class="redup praformat mb-0">' + esc(c.ppdb_info) + '</p></div>' +
    '<div class="kartu bantuan"><h2 class="h5">' + ik('headset') + ' Bantuan PPDB</h2><p class="kecil">' + esc(c.jam_layanan) + '</p>' +
    (hp08(c.wa_kontak) ? '<a class="btn btn-emas" href="https://wa.me/62' + hp08(c.wa_kontak).slice(1) + '" target="_blank" rel="noopener">' + ik('whatsapp') + ' Chat panitia</a>' : '') + '</div></aside></div></div>';

  var form = $('#formPPDB', ctx.el), draf = SS.json('pk_draf') || {};
  Object.keys(draf).forEach(function (k) {
    var el = form.elements[k];
    if (!el) return;
    if (el.length && el[0] && el[0].type === 'radio') $$('input[name="' + k + '"]', form).forEach(function (r) { r.checked = r.value === draf[k]; });
    else if (el.type === 'checkbox') el.checked = !!draf[k];
    else el.value = draf[k];
  });
  var hitung = function () { var n = form.elements.nik; $('#b_nik', ctx.el).textContent = n.value.length + ' / 16 digit'; };
  var cekWa = function () { var w = form.elements.no_wa, n = hp08(w.value); w.setCustomValidity(w.value && !n ? 'tidak valid' : ''); $('#b_no_wa', ctx.el).textContent = n ? 'Tersimpan sebagai ' + n : 'Contoh: 081234567890'; };
  hitung(); cekWa();
  ctx.on('input', '#formPPDB', tunda(simpanDrafPPDB, 300));
  ctx.on('change', '#formPPDB', simpanDrafPPDB);
  ctx.on('input', '#nik', function (ev, t) { t.value = t.value.replace(/\D/g, '').slice(0, 16); hitung(); });
  ctx.on('input', '#no_wa', cekWa);
  ctx.on('change', '[data-berkas]', function (ev, i) {
    var k = i.dataset.berkas, kotak = $('#u-' + k, ctx.el), nama = $('.nama', kotak), file = i.files[0];
    if (!file) return;
    delete s.berkas[k]; delete s.nama[k];
    kotak.classList.remove('terisi'); nama.textContent = 'Menyiapkan…';
    siapkanBerkas(file).then(function (b) { s.berkas[k] = b; s.nama[k] = file.name; kotak.classList.add('terisi'); nama.textContent = '✓ ' + file.name; },
      function (e) { i.value = ''; nama.textContent = 'Ketuk untuk memilih berkas'; galat(e); });
  });
  ctx.on('submit', '#formPPDB', function (ev) {
    ev.preventDefault();
    var tombol = $('#tombolKirim', ctx.el), data = nilaiForm(form);
    if (tombol.disabled) return;
    cekWa();
    form.classList.add('terlihat-valid');
    if (!form.checkValidity()) { var x = form.querySelector(':invalid'); if (x) x.focus(); return toast('Lengkapi isian yang bertanda merah.', true); }
    var kurang = BERKAS_PPDB.filter(function (b) { return !s.berkas[b[0]]; })[0];
    if (kurang) return toast('Berkas ' + kurang[1] + ' belum dipilih.', true);
    data.no_wa = hp08(data.no_wa);
    var progres = function (p, t) { $('#progresWadah', ctx.el).classList.remove('d-none'); $('#progresBar', ctx.el).style.width = p + '%'; $('#progresTeks', ctx.el).textContent = t; };
    sibuk(tombol, true, 'Mengirim…');
    var langkah = Promise.resolve();
    BERKAS_PPDB.forEach(function (b, i) {
      langkah = langkah.then(function () { progres(5 + i * 28, 'Mengunggah ' + b[1] + ' (' + (i + 1) + '/3)…'); return T('ppdb.unggah', { sesi: s.sesi, jenis: b[0], berkas: s.berkas[b[0]] }, { diam: true, bolehUlang: true }); });
    });
    langkah.then(function () { progres(90, 'Menyimpan pendaftaran…'); return T('ppdb.daftar', { sesi: s.sesi, form: data }, { bolehUlang: true }); })
      .then(function (r) {
        SS.del('pk_draf');
        HST.ppdb = { sesi: uuid(), berkas: {}, nama: {}, sukses: r };
        Router.tampilkan({ diam: true });
        window.scrollTo(0, 0);
      }, function (e) { galat(e); sibuk(tombol, false); $('#progresWadah', ctx.el).classList.add('d-none'); });
  });
});

/** Draf PPDB disimpan per tab (sessionStorage), juga tepat sebelum halaman ditutup/dimuat ulang. */
function simpanDrafPPDB() { var f = $('#formPPDB'); if (f) SS.set('pk_draf', JSON.stringify(nilaiForm(f))); }
window.addEventListener('pagehide', simpanDrafPPDB);
document.addEventListener('visibilitychange', function () { if (document.hidden) simpanDrafPPDB(); });

function buktiPDF(r, c, t) {
  sibuk(t, true);
  muatSkrip('jspdf').then(function () {
    var d = new window.jspdf.jsPDF({ format: 'a5' });
    d.setFillColor(122, 31, 43).rect(0, 0, 148, 22, 'F');
    d.setTextColor(255).setFontSize(14).text('Bukti Pendaftaran PPDB', 74, 10, { align: 'center' });
    d.setFontSize(10).text(c.nama_sekolah + ' · T.A. ' + c.tahun_ajaran, 74, 17, { align: 'center' });
    d.setTextColor(30);
    [['Nomor pendaftaran', r.no_pendaftaran], ['Nama calon siswa', r.nama_siswa], ['Waktu daftar', r.waktu + ' WIB'], ['Status awal', 'Menunggu verifikasi']].forEach(function (x, i) {
      d.setFontSize(9).setTextColor(110).text(x[0], 14, 36 + i * 14);
      d.setFontSize(12).setTextColor(30).text(d.splitTextToSize(String(x[1]), 120), 14, 42 + i * 14);
    });
    d.setFontSize(8).setTextColor(110).text(d.splitTextToSize('Simpan bukti ini. Status seleksi dapat dicek di menu Cek Status PPDB dengan nomor pendaftaran atau NIK.', 120), 14, 106);
    d.save('Bukti_' + r.no_pendaftaran + '.pdf');
  }).catch(galat).then(function () { sibuk(t, false); });
}

/* ---------------- Cek status ---------------- */
halPublik('cek', 'Cek Status PPDB', function (ctx, d) {
  var s = hst('cek', { q: '' });
  ctx.el.innerHTML = '<div class="kepala teks-tengah"><div class="wadah"><span class="pil">PPDB Online ' + esc(d.config.tahun_ajaran) + '</span><h1>Cek Status PPDB</h1><p>Pantau hasil verifikasi dan seleksi calon peserta didik.</p></div></div>' +
    '<div class="wadah bagian sempit"><form class="kartu" id="formCek"><label class="label" for="qCek">Nomor pendaftaran atau NIK siswa</label>' +
    '<input class="input mb-2" id="qCek" required value="' + esc(s.q) + '" placeholder="PPDB-2027-0001" autocomplete="off" style="font-size:1.1rem">' +
    '<button class="btn btn-marun w-100" id="tombolCek">' + ik('search') + ' Cek status</button></form><div id="hasilCek" class="mt-3" aria-live="polite"></div></div>';
  ctx.on('submit', '#formCek', function (ev) {
    ev.preventDefault();
    var t = $('#tombolCek', ctx.el), h = $('#hasilCek', ctx.el);
    s.q = $('#qCek', ctx.el).value.trim();
    sibuk(t, true);
    h.innerHTML = '<div class="kerangka"></div>';
    Q('ppdb.cek', { q: s.q.toUpperCase() }, { paksa: true }).then(function (x) {
      var pesan = { Menunggu: 'Berkas sedang ditinjau panitia.', Diterima: 'Selamat, calon siswa dinyatakan diterima. Tunggu informasi daftar ulang.', Cadangan: 'Calon siswa masuk daftar cadangan dan akan dihubungi bila ada kuota.' }[x.status];
      var akhir = x.status !== 'Menunggu';
      h.innerHTML = '<div class="kartu"><div class="flex antara wrap gap-1 mb-2"><h2 class="h5 mb-0">Hasil verifikasi</h2>' + lencana(x.status) + '</div>' +
        '<div class="rinci"><div><small>Nomor</small><b>' + esc(x.no_pendaftaran) + '</b></div><div><small>Nama (disamarkan)</small><b>' + esc(x.nama) + '</b></div><div><small>Tanggal daftar</small><b>' + tgl(x.tanggal) + '</b></div></div>' +
        '<ol class="tahap"><li class="selesai">' + ik('check-lg') + 'Terkirim</li><li class="' + (akhir ? 'selesai' : '') + '">' + ik(akhir ? 'check-lg' : 'hourglass-split') + 'Verifikasi</li><li class="' + (akhir ? 'selesai' : '') + '">' + ik('mortarboard') + 'Hasil</li></ol>' +
        '<p class="mt-2 mb-0">' + (pesan || '') + '</p></div>';
    }, function (e) { h.innerHTML = '<div class="kartu teks-tengah">' + ik('search', 'ikon-besar') + '<p class="mb-0 mt-1">' + esc(e.message) + '</p></div>'; })
      .then(function () { sibuk(t, false); });
  });
});

/* ---------------- Masuk (portal admin) ---------------- */
halPublik('masuk', 'Portal Admin', function (ctx, d) {
  var s = hst('masuk', { email: '', tahap: 'email' });
  API.hangatkan('admin');                                         // bangunkan server selagi pengguna mengetik
  ctx.el.innerHTML = '<div class="wadah bagian"><div class="kartu login teks-tengah"><span class="logo besar" style="margin:0 auto" data-logo>' + (idDrive(d.config.logo_url) ? img(d.config.logo_url, 'Logo', 200) : ik('mortarboard-fill')) + '</span>' +
    '<h1 class="h4 mt-2">Portal Sistem Informasi</h1><p class="redup">' + esc(d.config.nama_sekolah) + '</p>' +
    '<div id="tombolGoogle" class="flex mb-2" style="justify-content:center"></div>' +
    '<form id="formEmail" class="' + (s.tahap === 'email' ? '' : 'd-none') + '" style="text-align:left"><label class="label" for="email">Email terdaftar</label><input class="input mb-2" id="email" type="email" required autocomplete="email" value="' + esc(s.email) + '">' +
    '<button class="btn btn-marun w-100">Kirim kode masuk ' + ik('envelope') + '</button></form>' +
    '<form id="formKode" class="' + (s.tahap === 'kode' ? '' : 'd-none') + '" style="text-align:left"><p class="kecil redup">Kode dikirim ke <b id="emailTujuan">' + esc(s.email) + '</b>. Berlaku 10 menit.</p>' +
    '<label class="label" for="kode">Kode 6 digit</label><input class="input kode mb-2" id="kode" required inputmode="numeric" maxlength="6" pattern="\\d{6}" autocomplete="one-time-code">' +
    '<label class="cek mb-2"><input type="checkbox" id="ingat"><span class="kecil">Ingat perangkat ini (30 hari). Jangan dicentang di komputer umum.</span></label>' +
    '<button class="btn btn-marun w-100">Masuk ' + ik('box-arrow-in-right') + '</button><button type="button" class="btn btn-teks w-100 mt-1" id="gantiEmail">Ganti email</button></form>' +
    '<details class="mt-2" style="text-align:left"><summary class="kecil redup" style="cursor:pointer">Akses darurat (bila email bermasalah)</summary>' +
    '<form id="formDarurat" class="mt-1"><input class="input mb-1" name="user" placeholder="Username" autocomplete="username" required aria-label="Username darurat"><input class="input mb-1" name="pass" type="password" placeholder="Sandi" autocomplete="current-password" required aria-label="Sandi darurat">' +
    '<button class="btn btn-garis w-100">Masuk darurat</button></form></details>' +
    '<p class="redup kecil mt-2">' + ik('shield-lock') + ' Hanya akun yang didaftarkan Super Admin yang dapat masuk.</p><a class="btn btn-teks" href="#/">' + ik('arrow-left') + ' Kembali ke website</a></div></div>';

  var selesaiMasuk = function (res, ingat) {
    var minta = res._minta;
    Sesi.simpan(res.data.token, res.data.me, ingat);
    (res.sesudah || []).forEach(function (x, i) { if (x && x.ok) Data.isi(minta[i][0], minta[i][1], x.data); });
    if (res.sesudah && res.sesudah[0] && res.sesudah[0].ok) Sesi.terapkanBoot(res.sesudah[0].data);
    HST.masuk = { email: '', tahap: 'email' };
    toast('Selamat datang, ' + res.data.me.nama + '.');
    location.hash = '#/admin/dashboard';
  };
  /** Login → boot → data dashboard dalam SATU panggilan (_sesudah). */
  var masuk = function (aksi, payload, ingat, tombol) {
    var minta = Router.muatHalaman(Halaman['admin/dashboard'], {}).concat([]);
    sibuk(tombol, true);
    return T(aksi, payload, { lengkap: true, sesudah: minta }).then(function (res) { res._minta = minta; selesaiMasuk(res, ingat); }, galat).then(function () { sibuk(tombol, false); });
  };
  ctx.on('submit', '#formEmail', function (ev) {
    ev.preventDefault();
    var t = ev.submitter || $('#formEmail button', ctx.el), email = $('#email', ctx.el).value.trim().toLowerCase();
    if (!ev.target.reportValidity()) return;
    sibuk(t, true);
    var lanjut = function () { s.email = email; s.tahap = 'kode'; $('#emailTujuan', ctx.el).textContent = email; $('#formEmail', ctx.el).classList.add('d-none'); $('#formKode', ctx.el).classList.remove('d-none'); $('#kode', ctx.el).focus(); };
    T('auth.minta_kode', { email: email }, { lengkap: true }).then(function (r) { toast(r.message); lanjut(); },
      function (e) { galat(e); if (e.code === 'RATE_LIMIT') lanjut(); }).then(function () { sibuk(t, false); });
  });
  ctx.on('submit', '#formKode', function (ev) {
    ev.preventDefault();
    var ingat = $('#ingat', ctx.el).checked;
    masuk('auth.masuk', { email: s.email, kode: $('#kode', ctx.el).value.trim(), ingat: ingat }, ingat, ev.submitter || $('#formKode .btn-marun', ctx.el));
  });
  ctx.on('click', '#gantiEmail', function () { s.tahap = 'email'; $('#formKode', ctx.el).classList.add('d-none'); $('#formEmail', ctx.el).classList.remove('d-none'); });
  ctx.on('submit', '#formDarurat', function (ev) {
    ev.preventDefault();
    var v = nilaiForm(ev.target);
    masuk('auth.darurat', { user: v.user, pass: v.pass }, false, ev.submitter || $('#formDarurat button', ctx.el));
  });
  if (d.googleClientId) ctx.nanti(function () {
    muatSkrip('gsi', 'https://accounts.google.com/gsi/client').then(function () {
      var w = $('#tombolGoogle');
      if (!w || !window.google) return;
      google.accounts.id.initialize({ client_id: d.googleClientId, callback: function (r) { var cb = $('#ingat'); masuk('auth.google', { credential: r.credential, ingat: cb && cb.checked }, cb && cb.checked, null); } });
      google.accounts.id.renderButton(w, { theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill', locale: 'id' });
      w.insertAdjacentHTML('afterend', '<p class="redup mini">atau masuk dengan kode email</p>');
    }).catch(function () { });
  });
});
