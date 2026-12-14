/* admin.js — panel admin: dashboard, CMS, verifikasi PPDB, pusat WhatsApp, CRM, blast, laporan, pengaturan. */
'use strict';
var SA = 'Super Admin', PP = 'Panitia PPDB', OB = 'Operator Berita';

function halAdmin(id, def) { def.area = 'admin'; Router.daftar('admin/' + id, def); }

/* ---------------- komponen kecil ---------------- */
function stat(label, angka, ket, ikon) { return '<div class="kartu stat"><span>' + (ikon ? ik(ikon) + ' ' : '') + esc(label) + '</span><b>' + esc(angka) + '</b><small class="redup">' + esc(ket || '') + '</small></div>'; }
function tombolIkon(ikon, label, data) { return '<button type="button" class="ikonbtn kecil" ' + data + ' title="' + esc(label) + '" aria-label="' + esc(label) + '">' + ik(ikon) + '</button>'; }
/** kolom: [[judul, fn(baris)]]; opsi: { aksi(baris), pilih:kunciId, dipilih:{} } */
function tabel(kolom, baris, opsi) {
  opsi = opsi || {};
  if (!baris.length) return kosong(opsi.kosong || 'Belum ada data.');
  return '<div class="tabel-wadah"><table class="tabel responsif"><thead><tr>' + (opsi.pilih ? '<th><input type="checkbox" data-pilih-semua aria-label="Pilih semua"></th>' : '') +
    kolom.map(function (k) { return '<th>' + esc(k[0]) + '</th>'; }).join('') + (opsi.aksi ? '<th class="aksi">Aksi</th>' : '') + '</tr></thead><tbody>' +
    baris.map(function (b) {
      return '<tr>' + (opsi.pilih ? '<td data-label="Pilih"><input type="checkbox" data-pilih="' + esc(b[opsi.pilih]) + '"' + (opsi.dipilih && opsi.dipilih[b[opsi.pilih]] ? ' checked' : '') + ' aria-label="Pilih"></td>' : '') +
        kolom.map(function (k) { return '<td data-label="' + esc(k[0]) + '"><span>' + k[1](b) + '</span></td>'; }).join('') +
        (opsi.aksi ? '<td class="aksi" data-label="Aksi"><span>' + opsi.aksi(b) + '</span></td>' : '') + '</tr>';
    }).join('') + '</tbody></table></div>';
}
/** [nama, label, jenis|daftarPilihan, atribut, bantu] */
function field(d, v) {
  var id = 'f_' + d[0], el, jenis = d[2];
  v = v == null ? '' : v;
  if (Array.isArray(jenis)) el = '<select class="input" id="' + id + '" name="' + d[0] + '" ' + (d[3] || '') + '>' + jenis.map(function (o) { var val = Array.isArray(o) ? o[0] : o, lab = Array.isArray(o) ? o[1] : o; return '<option value="' + esc(val) + '"' + (String(val) === String(v) ? ' selected' : '') + '>' + esc(lab) + '</option>'; }).join('') + '</select>';
  else if (jenis === 'textarea') el = '<textarea class="input" id="' + id + '" name="' + d[0] + '" ' + (d[3] || '') + '>' + esc(v) + '</textarea>';
  else if (jenis === 'checkbox') return '<label class="cek field"><input type="checkbox" id="' + id + '" name="' + d[0] + '"' + (v ? ' checked' : '') + '><span>' + esc(d[1]) + '</span></label>';
  else el = '<input class="input" id="' + id + '" name="' + d[0] + '" type="' + jenis + '" value="' + esc(v) + '" ' + (d[3] || '') + '>';
  return '<div class="field' + (jenis === 'textarea' ? ' span-2' : '') + '"><label class="label" for="' + id + '">' + esc(d[1]) + '</label>' + el + (d[4] ? '<div class="bantu">' + esc(d[4]) + '</div>' : '') + '</div>';
}
function fieldBerkas(d, ada) { return '<div class="field"><label class="label" for="b_' + d[0] + '">' + esc(d[1]) + '</label><input class="input" type="file" id="b_' + d[0] + '" data-nama="' + d[0] + '" accept="' + d[2] + '">' + (ada ? '<div class="bantu">Sudah ada. Pilih berkas baru untuk mengganti.</div>' : '') + '</div>'; }
function berkasForm(f) {
  var o = {}, jalan = Promise.resolve();
  $$('input[type=file][data-nama]', f).forEach(function (i) { if (i.files[0]) jalan = jalan.then(function () { return siapkanBerkas(i.files[0]).then(function (b) { o[i.dataset.nama] = b; }); }); });
  return jalan.then(function () { return o; });
}
function thumb(u, ikon) { return idDrive(u) ? '<img class="thumb" src="' + gambar(u, 120) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '<span class="thumb">' + ik(ikon) + '</span>'; }
function pilihan(id, kosong_, opsi, v, label) { return '<select class="input" id="' + id + '" aria-label="' + esc(label || kosong_) + '"><option value="">' + esc(kosong_) + '</option>' + opsi.map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>'; }
function cari(id, v, ph) { return '<label class="cari">' + ik('search') + '<input id="' + id + '" type="search" value="' + esc(v) + '" placeholder="' + esc(ph) + '" aria-label="' + esc(ph) + '"></label>'; }
function paging(n, hal, per) {
  var maks = Math.max(1, Math.ceil(n / per));
  return '<div class="flex antara tengah-v wrap gap-1 mt-2"><span class="redup kecil">' + n + ' data · halaman ' + hal + ' dari ' + maks + '</span><div class="flex gap-1">' +
    tombolIkon('chevron-left', 'Sebelumnya', 'data-hal="-1"' + (hal <= 1 ? ' disabled' : '')) + tombolIkon('chevron-right', 'Berikutnya', 'data-hal="1"' + (hal >= maks ? ' disabled' : '')) + '</div></div>';
}
/** Simpan dengan pembaruan daftar dalam panggilan yang sama, lalu gambar ulang diam-diam. */
function simpanLalu(aksi, payload, sesudah, tombol, sukses) {
  sibuk(tombol, true);
  return T(aksi, payload, { lengkap: true, sesudah: sesudah }).then(function (res) {
    if (res.message) toast(res.message);
    if (sukses) sukses(res);
    Router.tampilkan({ diam: true });
    return res;
  }, function (e) { galat(e); throw e; }).then(function (r) { sibuk(tombol, false); return r; }, function () { sibuk(tombol, false); });
}

/* ================= DASHBOARD ================= */
halAdmin('dashboard', {
  judul: 'Dashboard',
  muat: function () { return [['dash.data', {}]]; },
  render: function (ctx) {
    return ctx.data().then(function (h) {
      var d = h[0], b = Sesi.boot, isi = '', saran = [];
      if (d.ppdb) {
        var p = d.ppdb, st = ['Menunggu', 'Diterima', 'Cadangan'].map(function (k) { return p.status[k] || 0; }), n = d.notif || {};
        isi += '<div class="grid g-4 mb-2">' + stat('Total pendaftar', p.total, p.hariIni + ' hari ini', 'people') + stat('Menunggu', st[0], 'perlu diverifikasi', 'hourglass-split') +
          stat('Diterima', st[1], st[2] + ' cadangan', 'check2-circle') + stat('WA terkirim', n['WA:Terkirim'] || 0, (n['WA:Gagal'] || 0) + ' gagal · ' + (n['WA:Antri'] || 0) + ' antre', 'whatsapp') + '</div>' +
          '<div class="grid g-3 mb-2">' + Grafik.kotak('Pendaftar per status', Grafik.batang(['Menunggu', 'Diterima', 'Cadangan'], st, { warnaPer: true, aria: 'Menunggu ' + st[0] + ', Diterima ' + st[1] + ', Cadangan ' + st[2] })) +
          Grafik.kotak('Jenis kelamin', Grafik.donat(['Laki-laki', 'Perempuan'], [p.jk['Laki-laki'] || 0, p.jk.Perempuan || 0])) +
          Grafik.kotak('Pesan WhatsApp', Grafik.donat(['Terkirim', 'Gagal', 'Antre'], [n['WA:Terkirim'] || 0, n['WA:Gagal'] || 0, n['WA:Antri'] || 0])) + '</div>';
        saran.push(p.total ? st[0] + ' dari ' + p.total + ' pendaftar (' + Math.round(st[0] / p.total * 100) + '%) masih menunggu verifikasi.' : 'Belum ada pendaftar PPDB.');
        saran.push(p.minggu + ' pendaftaran masuk dalam 7 hari terakhir.');
        if (n['WA:Gagal']) saran.push(n['WA:Gagal'] + ' pesan WhatsApp gagal. Periksa Pusat WhatsApp.');
        if (!d.waSiap) saran.push('Notifikasi WhatsApp belum aktif atau token Fonnte belum disimpan.');
        if (p.optout) saran.push(p.optout + ' orang tua memilih tidak menerima WhatsApp.');
      }
      if (d.konten) {
        var k = d.konten;
        isi += '<div class="grid g-4 mb-2">' + stat('Berita terbit', k.terbit, k.draf + ' draf', 'newspaper') + stat('Guru & tendik', k.guru, 'profil', 'person-badge') + stat('Galeri', k.galeri, 'dokumentasi', 'images') + stat('Total pembaca', k.dibaca, 'semua konten', 'eye') + '</div>' +
          '<div class="mb-2">' + Grafik.kotak('Konten paling banyak dibaca', Grafik.batang(k.top.map(function (x) { return x[0]; }), k.top.map(function (x) { return x[1]; }), { horizontal: true, aria: 'Jumlah pembaca per konten' })) + '</div>';
        saran.push(k.terbaru ? 'Publikasi terbaru: "' + k.terbaru + '".' : 'Belum ada berita terbit.');
        if (k.contoh) saran.push(k.contoh + ' data contoh masih tampil. Ganti dengan data asli.');
      }
      ctx.el.innerHTML = '<div class="flex antara wrap gap-1 mb-2"><div><h1 class="h4 mb-0">Halo, ' + esc(b.me.nama) + '</h1><p class="redup kecil mb-0">' + esc(b.me.role) + ' · ' + esc(b.branding.nama_sekolah) + '</p></div>' +
        (Sesi.punya([SA, PP]) ? '<a class="btn btn-marun" href="#/admin/ppdb?status=Menunggu">' + ik('person-check') + ' Verifikasi pendaftar</a>' : '<a class="btn btn-marun" href="#/admin/berita">' + ik('plus-lg') + ' Tulis berita</a>') + '</div>' +
        isi + '<div class="kartu"><h2 class="h5">' + ik('lightbulb') + ' Ringkasan otomatis</h2><ul class="mb-0">' + saran.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
        (b.me.darurat ? '<div class="alert bahaya mt-2">' + ik('exclamation-triangle') + '<span>Anda masuk dengan akses darurat. Segera daftarkan akun Super Admin lewat Pengaturan, lalu jalankan resetAksesDarurat() di editor.</span></div>' : '');
    });
  }
});

/* ================= KONTEN (berita, guru, galeri) ================= */
var KONTEN = {
  berita: { nama: 'berita', judulKolom: 'judul', ikon: 'newspaper',
    kolom: [['Gambar', function (b) { return thumb(b.gambar_url, 'newspaper'); }], ['Judul', function (b) { return '<b>' + esc(b.judul) + '</b>' + (b.lampiran_url ? ' <span class="lencana">PDF</span>' : ''); }], ['Kategori', function (b) { return esc(b.kategori); }], ['Tanggal', function (b) { return tgl(b.tanggal); }], ['Status', function (b) { return lencana(b.status); }], ['Dibaca', function (b) { return +b.dilihat || 0; }]],
    isian: [['judul', 'Judul', 'text', 'required maxlength="150"'], ['kategori', 'Kategori', ['Pengumuman', 'Berita', 'Prestasi']], ['tanggal', 'Tanggal', 'date'], ['status', 'Status', ['Terbit', 'Draf']], ['konten', 'Isi', 'textarea', 'required rows="8"']],
    berkas: [['gambar', 'Gambar (JPG/PNG)', '.jpg,.jpeg,.png', 'gambar_url'], ['lampiran', 'Surat edaran (PDF)', '.pdf', 'lampiran_url']] },
  guru: { nama: 'guru/staf', judulKolom: 'nama_lengkap', ikon: 'person',
    kolom: [['Foto', function (g) { return thumb(g.foto_url, 'person'); }], ['Nama', function (g) { return '<b>' + esc(g.nama_lengkap) + '</b>'; }], ['NIP', function (g) { return esc(g.nip || '-'); }], ['Jabatan', function (g) { return esc(g.jabatan); }], ['WA', function (g) { return esc(g.no_wa || '-'); }], ['Urutan', function (g) { return esc(g.urutan); }]],
    isian: [['nama_lengkap', 'Nama lengkap', 'text', 'required'], ['nip', 'NIP', 'text'], ['jabatan', 'Jabatan', 'text', 'required'], ['urutan', 'Urutan tampil', 'number', 'min="1"'],
      ['no_wa', 'No. WA (tidak tampil di website)', 'tel', '', 'Untuk kontak CRM & blast internal.'], ['email', 'Email (tidak tampil di website)', 'email']],
    berkas: [['foto', 'Foto (JPG/PNG)', '.jpg,.jpeg,.png', 'foto_url']] },
  galeri: { nama: 'galeri', judulKolom: 'judul_kegiatan', ikon: 'images',
    kolom: [['Media', function (g) { return thumb(g.tipe_media === 'foto' ? g.file_url : '', 'file-earmark-pdf'); }], ['Judul', function (g) { return '<b>' + esc(g.judul_kegiatan) + '</b>'; }], ['Tipe', function (g) { return esc(g.tipe_media); }], ['Tanggal', function (g) { return tgl(g.tanggal); }]],
    isian: [['judul_kegiatan', 'Judul kegiatan', 'text', 'required'], ['tanggal', 'Tanggal', 'date'], ['deskripsi', 'Deskripsi', 'textarea', 'rows="3"']],
    berkas: [['file', 'Foto atau PDF', '.jpg,.jpeg,.png,.pdf', 'file_url']] }
};
Object.keys(KONTEN).forEach(function (jenis) {
  var K = KONTEN[jenis];
  halAdmin(jenis, {
    judul: { berita: 'Berita & Pengumuman', guru: 'Guru & Tendik', galeri: 'Galeri & Prestasi' }[jenis], peran: [SA, OB], kerangka: 'tabel',
    muat: function () { return [['konten.list', { jenis: jenis }]]; },
    render: function (ctx) {
      var s = hst('admin/' + jenis, { q: '' });
      return ctx.data().then(function (h) {
        var data = h[0];
        ctx.el.innerHTML = '<div class="kartu"><div class="alat">' + cari('cariKonten', s.q, 'Cari ' + K.nama) + '<button class="btn btn-marun" data-ubah="">' + ik('plus-lg') + ' Tambah ' + K.nama + '</button></div><div id="tabelKonten"></div></div>';
        var gambarTabel = function () {
          var q = s.q.toLowerCase(), f = data.filter(function (x) { return !q || (x[K.judulKolom] + ' ' + (x.jabatan || x.kategori || '')).toLowerCase().indexOf(q) > -1; });
          $('#tabelKonten', ctx.el).innerHTML = tabel(K.kolom, f, { aksi: function (x) { return tombolIkon('pencil', 'Ubah', 'data-ubah="' + esc(x.id) + '"') + tombolIkon('trash', 'Hapus', 'data-hapus="' + esc(x.id) + '"'); } });
        };
        gambarTabel();
        ctx.on('input', '#cariKonten', tunda(function (ev, t) { s.q = t.value; gambarTabel(); }, 200));
        ctx.on('click', '[data-ubah]', function (ev, t) { formKonten(jenis, data.filter(function (x) { return x.id === t.dataset.ubah; })[0]); });
        ctx.on('click', '[data-hapus]', function (ev, t) {
          var x = data.filter(function (y) { return y.id === t.dataset.hapus; })[0];
          yakin('Hapus ' + K.nama, '"' + x[K.judulKolom] + '" akan dihapus. Berkasnya dipindahkan ke Sampah Drive.', 'Hapus', function () {
            var i = data.indexOf(x);
            data.splice(i, 1); gambarTabel();                                     // optimistis: langsung hilang
            T('konten.hapus', { jenis: jenis, id: x.id }, { sesudah: [['konten.list', { jenis: jenis }]] }).then(function () { toast('Terhapus.'); Router.tampilkan({ diam: true }); },
              function (e) { data.splice(i, 0, x); gambarTabel(); galat(e); });
          }, true);
        });
      });
    }
  });
});
function formKonten(jenis, lama, isiUlang) {
  var K = KONTEN[jenis], d = isiUlang || lama || { tanggal: hariIni(), status: 'Terbit', urutan: 99 };
  buka((lama ? 'Ubah ' : 'Tambah ') + K.nama, '<form id="formKonten"><div class="grid g-2">' + K.isian.map(function (i) { return field(i, d[i[0]]); }).join('') +
    K.berkas.map(function (b) { return fieldBerkas(b, lama && lama[b[3]]); }).join('') +
    (jenis === 'berita' && lama && lama.lampiran_url ? '<label class="cek span-2"><input type="checkbox" name="hapus_lampiran"><span>Hapus surat edaran yang ada</span></label>' : '') + '</div></form>',
    '<button class="btn btn-lembut" data-aksi="tutup-modal">Batal</button><button class="btn btn-marun" form="formKonten" type="submit">' + ik('save') + ' Simpan</button>');
  $('#formKonten').onsubmit = function (ev) {
    ev.preventDefault();
    var f = ev.target, tombol = $('#modalKaki .btn-marun');
    if (!f.reportValidity()) return;
    var data = nilaiForm(f);
    data.id = lama ? lama.id : '';
    sibuk(tombol, true);
    berkasForm(f).then(function (berkas) {
      if (jenis === 'galeri' && !lama && !berkas.file) throw new Error('Pilih berkas foto atau PDF.');
      return T('konten.simpan', { jenis: jenis, data: data, berkas: berkas }, { sesudah: [['konten.list', { jenis: jenis }]] });
    }).then(function () { tutupModal(); toast('Tersimpan.'); Router.tampilkan({ diam: true }); }, function (e) { galat(e); sibuk(tombol, false); });
  };
}

/* ================= VERIFIKASI PPDB ================= */
function saringPPDB(data, f) {
  var q = (f.q || '').toLowerCase();
  return data.filter(function (p) { return (!f.status || p.status_seleksi === f.status) && (!f.jk || p.jenis_kelamin === f.jk) && (!q || (p.nama_siswa + ' ' + p.no_pendaftaran + ' ' + p.nik + ' ' + p.nama_ortu).toLowerCase().indexOf(q) > -1); });
}
function alatPPDB(f) {
  return '<div class="alat">' + cari('fq', f.q, 'Cari nama, nomor, NIK, orang tua') + pilihan('fs', 'Semua status', ['Menunggu', 'Diterima', 'Cadangan'], f.status) + pilihan('fj', 'Semua jenis kelamin', ['Laki-laki', 'Perempuan'], f.jk) + '</div>';
}
var KOLOM_PPDB = [['No. pendaftaran', function (p) { return '<b>' + esc(p.no_pendaftaran) + '</b><br><small class="redup">' + tgl(p.created_at) + '</small>'; }],
  ['Calon siswa', function (p) { return '<b>' + esc(p.nama_siswa) + '</b><br><small class="redup">' + esc(p.nik) + '</small>'; }], ['L/P', function (p) { return p.jenis_kelamin === 'Laki-laki' ? 'L' : 'P'; }],
  ['Orang tua', function (p) { return esc(p.nama_ortu) + '<br><small class="redup">' + esc(p.no_wa) + (p.opt_out_wa === 'Ya' ? ' · opt-out' : '') + '</small>'; }], ['Status', function (p) { return lencana(p.status_seleksi); }]];
function pasangFilterPPDB(ctx, s, data, gambar_) {
  var ubah = function () { s.q = $('#fq', ctx.el).value; s.status = $('#fs', ctx.el).value; s.jk = $('#fj', ctx.el).value; s.hal = 1; gambar_(); };
  ctx.on('input', '#fq', tunda(ubah, 200)); ctx.on('change', '#fs', ubah); ctx.on('change', '#fj', ubah);
  ctx.on('click', '[data-hal]', function (ev, t) { s.hal += +t.dataset.hal; gambar_(); });
}
halAdmin('ppdb', {
  judul: 'Verifikasi PPDB', peran: [SA, PP], kerangka: 'tabel',
  muat: function () { return [['ppdb.list', {}]]; },
  render: function (ctx) {
    var s = hst('admin/ppdb', { q: '', status: '', jk: '', hal: 1 });
    if (ctx.q.status !== undefined && s._dariUrl !== ctx.q.status) { s.status = ctx.q.status; s._dariUrl = ctx.q.status; s.hal = 1; }
    return ctx.data().then(function (h) {
      var data = h[0], per = 20;
      ctx.el.innerHTML = '<div class="kartu">' + alatPPDB(s) + '<div id="tabelPPDB"></div></div>';
      var gambarTabel = function () {
        var f = saringPPDB(data, s);
        s.hal = Math.min(s.hal, Math.max(1, Math.ceil(f.length / per)));
        $('#tabelPPDB', ctx.el).innerHTML = tabel(KOLOM_PPDB, f.slice((s.hal - 1) * per, s.hal * per), { kosong: 'Tidak ada pendaftar yang cocok.', aksi: function (p) { return '<button class="btn btn-garis btn-kecil" data-detail="' + esc(p.id) + '">' + ik('eye') + ' Periksa</button>'; } }) + paging(f.length, s.hal, per);
      };
      gambarTabel();
      pasangFilterPPDB(ctx, s, data, gambarTabel);
      ctx.on('click', '[data-detail]', function (ev, t) { detailPendaftar(data.filter(function (x) { return x.id === t.dataset.detail; })[0]); });
    });
  }
});
var BERKAS_NAMA = { kk: 'Kartu Keluarga', akta: 'Akta Kelahiran', foto: 'Pas Foto' }, cacheBerkas = {};
function detailPendaftar(p) {
  if (!p) return;
  var waSiap = Sesi.boot && Sesi.boot.waSiap;
  var info = [['Nomor', p.no_pendaftaran], ['Nama siswa', p.nama_siswa], ['NIK', p.nik], ['Tempat, tgl lahir', p.tempat_tgl_lahir], ['Jenis kelamin', p.jenis_kelamin], ['Orang tua', p.nama_ortu], ['WhatsApp', p.no_wa], ['Email', p.email || '-'], ['Alamat', p.alamat], ['Didaftarkan', tglJam(p.created_at)]];
  buka(p.nama_siswa, '<div class="flex wrap gap-1 mb-2">' + lencana(p.status_seleksi) + (p.opt_out_wa === 'Ya' ? lencana('Gagal', 'Opt-out WhatsApp') : '') + '</div>' +
    '<div class="rinci">' + info.map(function (i) { return '<div><small>' + i[0] + '</small>' + esc(i[1]) + '</div>'; }).join('') + '</div>' +
    '<div class="chips" role="tablist">' + p.berkas.map(function (j) { return '<button type="button" data-lihat="' + j + '">' + (BERKAS_NAMA[j] || j) + '</button>'; }).join('') + '</div>' +
    '<div id="wadahBerkas">' + kosong('Pilih dokumen untuk melihat pratinjau.', 'file-earmark') + '</div>' +
    '<div class="field mt-2"><label class="label" for="catatanPPDB">Catatan verifikator (internal)</label><textarea class="input" id="catatanPPDB" rows="2" maxlength="500">' + esc(p.catatan || '') + '</textarea></div>' +
    '<label class="cek"><input type="checkbox" id="kirimWA"' + (waSiap && p.opt_out_wa !== 'Ya' ? ' checked' : ' disabled') + '><span>Kirim notifikasi saat status berubah ke Diterima atau Cadangan' + (waSiap ? '' : ' (WhatsApp belum aktif)') + '</span></label>',
    (Sesi.punya([SA]) ? '<button class="btn btn-teks" data-hapus-ppdb style="margin-right:auto;color:#BA1A1A">' + ik('trash') + ' Hapus</button>' : '') +
    ['Menunggu', 'Cadangan', 'Diterima'].map(function (st) { return '<button class="btn ' + (st === 'Diterima' ? 'btn-marun' : st === 'Cadangan' ? 'btn-garis' : 'btn-lembut') + '" data-status="' + st + '">' + (st === 'Diterima' ? ik('check2-circle') + ' Terima' : st) + '</button>'; }).join(''));
  var m = $('#modal');
  m.onclick = function (ev) {
    var t = ev.target.closest('[data-lihat],[data-status],[data-hapus-ppdb]');
    if (ev.target === m) return tutupModal();
    if (!t) return;
    if (t.dataset.lihat) lihatBerkas(p.id, t.dataset.lihat);
    else if (t.dataset.status) ubahStatus(p, t.dataset.status, $('#kirimWA').checked, $('#catatanPPDB').value);
    else yakin('Hapus pendaftar', 'Data ' + p.nama_siswa + ' (' + p.no_pendaftaran + ') dan berkasnya akan dihapus permanen dari sheet. Lanjutkan?', 'Hapus', function () {
      T('ppdb.hapus', { id: p.id }, { sesudah: [['ppdb.list', {}], ['auth.boot', {}]] }).then(function () { toast('Data pendaftar dihapus.'); Router.tampilkan({ diam: true }); }, galat);
    }, true);
  };
  if (p.berkas[0]) lihatBerkas(p.id, p.berkas[0]);
}
function lihatBerkas(id, jenis) {
  $$('#modalIsi [data-lihat]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.lihat === jenis); });
  var w = $('#wadahBerkas'), kunci = id + jenis;
  w.dataset.kunci = kunci;
  w.innerHTML = '<div class="kerangka" style="height:240px"></div>';
  var masih = function () { return w.isConnected && w.dataset.kunci === kunci; };
  (cacheBerkas[kunci] ? Promise.resolve(cacheBerkas[kunci]) : T('ppdb.berkas', { id: id, jenis: jenis }, { diam: true })).then(function (d) {
    cacheBerkas[kunci] = d;
    if (!masih()) return;
    w.innerHTML = '';
    var tombol = function () {
      var t = document.createElement('button');
      t.className = 'btn btn-lembut mt-1'; t.innerHTML = ik('download') + ' Unduh dokumen';
      t.onclick = function () { unduhBlob(keBlob(d.data, d.mime), d.nama); };
      if (masih()) w.append(t);
    };
    if (d.mime !== 'application/pdf') { w.innerHTML = '<img class="pratinjau-img" src="data:' + esc(d.mime) + ';base64,' + d.data + '" alt="Dokumen ' + esc(BERKAS_NAMA[jenis]) + '">'; return tombol(); }
    return muatSkrip('pdfjs').then(function () {
      pdfjsLib.GlobalWorkerOptions.workerSrc = './js/vendor/pdf.worker.min.js';
      var raw = atob(d.data), u = new Uint8Array(raw.length);
      for (var i = 0; i < raw.length; i++) u[i] = raw.charCodeAt(i);
      return pdfjsLib.getDocument({ data: u, isEvalSupported: false }).promise;
    }).then(function (pdf) {
      var jalan = Promise.resolve();
      for (var n = 1; n <= Math.min(pdf.numPages, 5); n++) (function (n) {
        jalan = jalan.then(function () {
          if (!masih()) return;
          return pdf.getPage(n).then(function (hal) {
            var vp = hal.getViewport({ scale: 1.5 }), c = document.createElement('canvas');
            c.width = vp.width; c.height = vp.height; c.className = 'pratinjau-img';
            c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Halaman ' + n);
            w.append(c);
            return hal.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
          });
        });
      })(n);
      return jalan.then(tombol);
    });
  }).catch(function (e) { if (masih()) w.innerHTML = kosong(e.message, 'exclamation-triangle'); });
}
function ubahStatus(p, status, kirim, catatan) {
  var lama = { s: p.status_seleksi, c: p.catatan };
  tutupModal();
  p.status_seleksi = status; p.catatan = catatan;                         // optimistis
  Router.tampilkan({ diam: true });
  T('ppdb.status', { id: p.id, status: status, kirim: kirim, catatan: catatan }, { lengkap: true, sesudah: [['ppdb.list', {}], ['auth.boot', {}]] })
    .then(function (r) { toast(p.nama_siswa + ': ' + r.message); Router.tampilkan({ diam: true }); },
      function (e) { p.status_seleksi = lama.s; p.catatan = lama.c; Router.tampilkan({ diam: true }); galat(e); });
}

/* ================= PUSAT WHATSAPP ================= */
halAdmin('wa', {
  judul: 'Pusat WhatsApp', peran: [SA, PP], kerangka: 'tabel',
  muat: function () { return [['notif.log', {}]]; },
  render: function (ctx) {
    var s = hst('admin/wa', { status: '', kanal: '', q: '', nomor: '', pesan: '' });
    return ctx.data().then(function (h) {
      var d = h[0], r = d.ringkas;
      ctx.el.innerHTML = (!d.waSiap ? '<div class="alert">' + ik('exclamation-triangle') + '<span>WhatsApp belum siap. ' + (Sesi.punya([SA]) ? 'Simpan token Fonnte dan aktifkan WA di <a href="#/admin/pengaturan">Pengaturan</a>.' : 'Hubungi Super Admin.') + '</span></div>' : '') +
        '<div class="grid g-4 mb-2">' + stat('Terkirim', r.Terkirim || 0, 'total', 'check2-all') + stat('Antre', (r.Antri || 0) + (r.Proses || 0), 'dikirim bertahap tiap menit', 'hourglass-split') +
        stat('Gagal', r.Gagal || 0, 'bisa dikirim ulang', 'x-octagon') + stat('Hari ini', d.hariIni + ' / ' + d.batasHarian, 'batas harian · jeda ' + d.jeda + ' dtk', 'speedometer2') + '</div>' +
        '<div class="dua-kolom lebar-kiri"><div class="kartu"><div class="alat"><h2 class="h5 mb-0" style="margin-right:auto">Riwayat & antrean</h2>' + pilihan('fl', 'Semua status', ['Antri', 'Proses', 'Terkirim', 'Gagal', 'Batal'], s.status) +
        pilihan('fk', 'Semua kanal', ['WA', 'EMAIL'], s.kanal) + '</div><div class="alat">' + cari('fqLog', s.q, 'Cari nomor, nama, isi') +
        '<button class="btn btn-lembut btn-kecil" id="ulangSemua">' + ik('arrow-repeat') + ' Ulang yang gagal</button><button class="btn btn-lembut btn-kecil" id="batalSemua">' + ik('x-circle') + ' Batalkan antrean</button></div><div id="tabelLog" style="max-height:620px;overflow:auto"></div></div>' +
        '<form class="kartu" id="formWA"><h2 class="h5">Kirim pesan ke satu nomor</h2>' + field(['nomor', 'Nomor WhatsApp', 'tel', 'required placeholder="081234567890"'], s.nomor) +
        field(['pesan', 'Isi pesan', 'textarea', 'required rows="6" maxlength="2000"', 'Format WA: *tebal*, _miring_. Variabel: {nama}, {nama_sekolah}.'], s.pesan) +
        '<button class="btn btn-marun w-100">' + ik('send') + ' Masukkan ke antrean</button><p class="redup mini mt-1">Untuk banyak penerima, gunakan menu Blast Pesan. Kontak opt-out otomatis dilewati.</p></form></div>';
      var gambarLog = function () {
        var q = s.q.toLowerCase(), f = d.rows.filter(function (l) { return (!s.status || l.Status === s.status) && (!s.kanal || l.Kanal === s.kanal) && (!q || (l.Tujuan + ' ' + l.NamaPenerima + ' ' + l.Pesan).toLowerCase().indexOf(q) > -1); });
        $('#tabelLog', ctx.el).innerHTML = tabel([['Waktu', function (l) { return '<span class="kecil">' + tglJam(l.DikirimPada || l.DibuatPada) + '</span>'; }], ['Tujuan', function (l) { return esc(l.NamaPenerima || '-') + '<br><small class="redup">' + esc(l.Kanal) + ' · ' + esc(l.Tujuan) + '</small>'; }],
          ['Pesan', function (l) { return '<span title="' + esc(l.Pesan) + '">' + esc(String(l.Pesan).slice(0, 70)) + (String(l.Pesan).length > 70 ? '…' : '') + '</span><br><small class="redup">' + esc(l.Event) + (l.Respon ? ' · ' + esc(l.Respon) : '') + '</small>'; }],
          ['Status', function (l) { return lencana(l.Status); }]], f.slice(0, 150), { kosong: 'Belum ada pesan.', aksi: function (l) { return l.Status === 'Gagal' ? tombolIkon('arrow-repeat', 'Kirim ulang', 'data-ulang="' + esc(l.AntrianID) + '"') : l.Status === 'Antri' ? tombolIkon('x-circle', 'Batalkan', 'data-batal="' + esc(l.AntrianID) + '"') : ''; } });
      };
      gambarLog();
      ctx.on('change', '#fl', function (ev, t) { s.status = t.value; gambarLog(); });
      ctx.on('change', '#fk', function (ev, t) { s.kanal = t.value; gambarLog(); });
      ctx.on('input', '#fqLog', tunda(function (ev, t) { s.q = t.value; gambarLog(); }, 200));
      ctx.on('input', '#formWA', function () { var v = nilaiForm($('#formWA', ctx.el)); s.nomor = v.nomor; s.pesan = v.pesan; });
      var aksiId = function (aksi, ids, label) { if (!ids.length) return toast('Tidak ada pesan yang cocok.'); T(aksi, { ids: ids }, { lengkap: true, sesudah: [['notif.log', {}], ['auth.boot', {}]] }).then(function (r) { toast(r.message); Router.tampilkan({ diam: true }); }, galat); };
      ctx.on('click', '[data-ulang]', function (ev, t) { aksiId('notif.ulang', [t.dataset.ulang]); });
      ctx.on('click', '[data-batal]', function (ev, t) { aksiId('notif.batal', [t.dataset.batal]); });
      ctx.on('click', '#ulangSemua', function () { aksiId('notif.ulang', d.rows.filter(function (l) { return l.Status === 'Gagal'; }).map(function (l) { return l.AntrianID; })); });
      ctx.on('click', '#batalSemua', function () { var ids = d.rows.filter(function (l) { return l.Status === 'Antri'; }).map(function (l) { return l.AntrianID; }); if (ids.length) yakin('Batalkan antrean', ids.length + ' pesan yang belum terkirim akan dibatalkan.', 'Batalkan', function () { aksiId('notif.batal', ids); }, true); else toast('Antrean kosong.'); });
      ctx.on('submit', '#formWA', function (ev) {
        ev.preventDefault();
        var v = nilaiForm(ev.target);
        if (!hp08(v.nomor)) return toast('Nomor tidak valid.', true);
        simpanLalu('notif.kirim', { nomor: v.nomor, pesan: v.pesan }, [['notif.log', {}]], ev.submitter, function () { s.nomor = ''; s.pesan = ''; });
      });
    });
  }
});

/* ================= KONTAK CRM ================= */
function bagiTag(t) { return String(t || '').split(/\s*,\s*/).filter(Boolean); }
halAdmin('crm', {
  judul: 'Kontak CRM', peran: [SA, PP], kerangka: 'tabel',
  muat: function () { return [['crm.list', {}]]; },
  render: function (ctx) {
    var s = hst('admin/crm', { q: '', segmen: '', tag: '', wa: '', opt: '', hal: 1, pilih: {} });
    return ctx.data().then(function (h) {
      var d = h[0], data = d.rows, per = 25, tags = [];
      data.forEach(function (k) { bagiTag(k.Tag).forEach(function (t) { if (tags.indexOf(t) === -1) tags.push(t); }); });
      ctx.el.innerHTML = '<div class="kartu"><div class="alat">' + cari('cq', s.q, 'Cari nama, nomor, email, info') +
        '<button class="btn btn-lembut" id="sinkron">' + ik('arrow-repeat') + ' Sinkron sumber</button><button class="btn btn-lembut" id="cekWA">' + ik('whatsapp') + ' Cek nomor WA</button>' +
        '<button class="btn btn-lembut" id="duplikat">' + ik('people') + ' Kontak ganda</button><button class="btn btn-marun" id="tambahKontak">' + ik('person-plus') + ' Tambah</button></div>' +
        '<div class="alat">' + pilihan('cs', 'Semua segmen', d.segmen, s.segmen) + pilihan('ct', 'Semua tag', tags, s.tag) + pilihan('cw', 'Status WA', ['Terdaftar', 'Tidak Terdaftar', 'Belum dicek'], s.wa) + pilihan('co', 'Opt-out', ['YA', 'TIDAK'], s.opt) + '</div>' +
        '<div class="alat d-none" id="massal"><b id="jmlPilih"></b><button class="btn btn-lembut btn-kecil" data-massal="tag">' + ik('tag') + ' Tambah tag</button><button class="btn btn-lembut btn-kecil" data-massal="untag">Lepas tag</button>' +
        '<button class="btn btn-lembut btn-kecil" data-massal="optout">Opt-out</button><button class="btn btn-lembut btn-kecil" data-massal="optin">Batalkan opt-out</button><button class="btn btn-garis btn-kecil" id="kirimPilih">' + ik('send') + ' Kirim pesan</button>' +
        '<button class="btn btn-teks btn-kecil" id="hapusPilih" style="color:#BA1A1A">' + ik('trash') + ' Hapus (manual)</button></div><div id="tabelCRM"></div></div>';
      var saring = function () {
        var q = s.q.toLowerCase();
        return data.filter(function (k) {
          return (!s.segmen || k.Segmen === s.segmen) && (!s.tag || bagiTag(k.Tag).indexOf(s.tag) > -1) && (!s.opt || k.OptOut === s.opt) &&
            (!s.wa || (s.wa === 'Belum dicek' ? !k.StatusWA : k.StatusWA === s.wa)) && (!q || (k.Nama + ' ' + k.NoWA + ' ' + k.Email + ' ' + k.Info + ' ' + k.Tag).toLowerCase().indexOf(q) > -1);
        });
      };
      var gambarTabel = function () {
        var f = saring();
        s.hal = Math.min(s.hal, Math.max(1, Math.ceil(f.length / per)));
        $('#tabelCRM', ctx.el).innerHTML = tabel([['Nama', function (k) { return '<b>' + esc(k.Nama) + '</b><br><small class="redup">' + esc(k.Info || k.Segmen) + '</small>'; }],
          ['Kontak', function (k) { return esc(k.NoWA || '-') + (k.Email ? '<br><small class="redup">' + esc(k.Email) + '</small>' : ''); }], ['Segmen', function (k) { return esc(k.Segmen) + '<br><small class="redup">' + esc(k.Sumber) + '</small>'; }],
          ['Tag', function (k) { return bagiTag(k.Tag).map(function (t) { return '<span class="lencana">' + esc(t) + '</span>'; }).join(' ') || '-'; }],
          ['WA', function (k) { return k.StatusWA ? lencana(k.StatusWA) : '<span class="redup kecil">belum dicek</span>'; }], ['Opt-out', function (k) { return k.OptOut === 'YA' ? lencana('YA', 'Opt-out') : '-'; }],
          ['Pesan', function (k) { return (+k.JumlahPesan || 0) + (k.TerakhirDihubungi ? '<br><small class="redup">' + tgl(k.TerakhirDihubungi) + '</small>' : ''); }]],
          f.slice((s.hal - 1) * per, s.hal * per), { pilih: 'KontakID', dipilih: s.pilih, kosong: 'Belum ada kontak. Klik "Sinkron sumber" untuk mengisi dari data pendaftar & guru.', aksi: function (k) { return tombolIkon('eye', 'Detail & riwayat', 'data-kontak="' + esc(k.KontakID) + '"'); } }) + paging(f.length, s.hal, per);
        var n = Object.keys(s.pilih).length;
        $('#massal', ctx.el).classList.toggle('d-none', !n);
        $('#jmlPilih', ctx.el).textContent = n + ' dipilih';
      };
      gambarTabel();
      var ubah = function () { s.q = $('#cq', ctx.el).value; s.segmen = $('#cs', ctx.el).value; s.tag = $('#ct', ctx.el).value; s.wa = $('#cw', ctx.el).value; s.opt = $('#co', ctx.el).value; s.hal = 1; gambarTabel(); };
      ctx.on('input', '#cq', tunda(ubah, 200)); ['#cs', '#ct', '#cw', '#co'].forEach(function (x) { ctx.on('change', x, ubah); });
      ctx.on('click', '[data-hal]', function (ev, t) { s.hal += +t.dataset.hal; gambarTabel(); });
      ctx.on('change', '[data-pilih]', function (ev, t) { if (t.checked) s.pilih[t.dataset.pilih] = 1; else delete s.pilih[t.dataset.pilih]; gambarTabel(); });
      ctx.on('change', '[data-pilih-semua]', function (ev, t) { $$('[data-pilih]', ctx.el).forEach(function (c) { if (t.checked) s.pilih[c.dataset.pilih] = 1; else delete s.pilih[c.dataset.pilih]; }); gambarTabel(); });
      var refresh = [['crm.list', {}]];
      ctx.on('click', '#sinkron', function (ev, t) { simpanLalu('crm.sync', {}, refresh, t); });
      ctx.on('click', '#cekWA', function (ev, t) { var ids = Object.keys(s.pilih); simpanLalu('crm.cekwa', { ids: ids.length ? ids : null }, refresh, t); });
      ctx.on('click', '#tambahKontak', function () { formKontak(null, d.segmen); });
      ctx.on('click', '[data-kontak]', function (ev, t) { detailKontak(data.filter(function (k) { return k.KontakID === t.dataset.kontak; })[0], d.segmen); });
      ctx.on('click', '[data-massal]', function (ev, t) {
        var aksi = t.dataset.massal, jalan = function (tag) { simpanLalu('crm.massal', { aksi: aksi, ids: Object.keys(s.pilih), tag: tag || '' }, refresh, t, function () { s.pilih = {}; }); };
        if (aksi === 'tag' || aksi === 'untag') {
          buka(aksi === 'tag' ? 'Tambah tag' : 'Lepas tag', '<form id="formTag">' + field(['tag', 'Nama tag', 'text', 'required maxlength="30" list="daftarTag"']) + '<datalist id="daftarTag">' + tags.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist></form>',
            '<button class="btn btn-marun" form="formTag">Terapkan</button>');
          $('#formTag').onsubmit = function (e) { e.preventDefault(); tutupModal(); jalan(nilaiForm(e.target).tag); };
        } else jalan();
      });
      ctx.on('click', '#kirimPilih', function () { formPesanKontak(Object.keys(s.pilih)); });
      ctx.on('click', '#hapusPilih', function (ev, t) { yakin('Hapus kontak', 'Hanya kontak manual yang bisa dihapus. Lanjutkan?', 'Hapus', function () { simpanLalu('crm.hapus', { ids: Object.keys(s.pilih) }, refresh, t, function () { s.pilih = {}; }); }, true); });
      ctx.on('click', '#duplikat', function () {
        Q('crm.duplikat', {}, { paksa: true }).then(function (g) {
          buka('Kontak ganda', g.length ? '<p class="redup kecil">Pilih kontak utama di tiap kelompok. Tag, catatan, dan riwayat digabung ke kontak utama.</p>' + g.map(function (x, i) {
            return '<div class="kartu mb-1"><b>' + esc(x.kunci) + '</b>' + x.kontak.map(function (k, j) { return '<label class="cek mt-1"><input type="radio" name="g' + i + '" value="' + esc(k.KontakID) + '"' + (j ? '' : ' checked') + '><span>' + esc(k.Nama) + ' <small class="redup">(' + esc(k.Sumber) + ', ' + esc(k.Segmen) + ')</small></span></label>'; }).join('') +
              '<button class="btn btn-garis btn-kecil mt-1" data-gabung="' + i + '">Gabungkan</button></div>';
          }).join('') : kosong('Tidak ada kontak ganda.', 'check2-circle'));
          $('#modalIsi').onclick = function (ev) {
            var b = ev.target.closest('[data-gabung]');
            if (!b) return;
            var x = g[+b.dataset.gabung], utama = ($('input[name="g' + b.dataset.gabung + '"]:checked') || {}).value;
            tutupModal();
            simpanLalu('crm.gabung', { utama: utama, lain: x.kontak.map(function (k) { return k.KontakID; }).filter(function (id) { return id !== utama; }) }, refresh, null);
          };
        }, galat);
      });
    });
  }
});
function formKontak(k, segmen) {
  var manual = !k || k.Sumber === 'manual';
  buka(k ? 'Ubah kontak' : 'Tambah kontak', '<form id="formKontak"><div class="grid g-2">' +
    (manual ? field(['Nama', 'Nama', 'text', 'required maxlength="100"'], k && k.Nama) + field(['NoWA', 'Nomor WA', 'tel'], k && k.NoWA) + field(['Email', 'Email', 'email'], k && k.Email) + field(['Segmen', 'Segmen', segmen], k && k.Segmen)
      : '<div class="span-2 alert info">' + ik('info-circle') + '<span>Nama, nomor, dan email kontak ini mengikuti data ' + esc(k.Sumber) + '. Ubah di sumbernya.</span></div>') +
    field(['Tag', 'Tag (pisahkan dengan koma)', 'text'], k && k.Tag) + field(['OptOut', 'Opt-out (tidak menerima blast)', [['TIDAK', 'Tidak'], ['YA', 'Ya']]], k ? k.OptOut : 'TIDAK') + field(['Catatan', 'Catatan', 'textarea', 'rows="3" maxlength="1000"'], k && k.Catatan) + '</div></form>',
    '<button class="btn btn-marun" form="formKontak">' + ik('save') + ' Simpan</button>');
  $('#formKontak').onsubmit = function (ev) {
    ev.preventDefault();
    if (!ev.target.reportValidity()) return;
    var v = nilaiForm(ev.target);
    v.KontakID = k ? k.KontakID : '';
    simpanLalu('crm.simpan', { data: v }, [['crm.list', {}]], $('#modalKaki .btn-marun'), tutupModal);
  };
}
function formPesanKontak(ids) {
  buka('Kirim pesan ke ' + ids.length + ' kontak', '<form id="formPesan">' + field(['pesan', 'Isi pesan', 'textarea', 'required rows="6" maxlength="2000"', 'Variabel: {nama}, {info}, {segmen}, {nama_sekolah}. Maksimal 50 kontak; untuk lebih banyak pakai Blast.']) + '</form>',
    '<button class="btn btn-marun" form="formPesan">' + ik('send') + ' Antrekan</button>');
  $('#formPesan').onsubmit = function (ev) { ev.preventDefault(); simpanLalu('notif.kirim', { kontakIds: ids.slice(0, 50), pesan: nilaiForm(ev.target).pesan }, [['crm.list', {}]], $('#modalKaki .btn-marun'), tutupModal); };
}
function detailKontak(k, segmen) {
  if (!k) return;
  buka(k.Nama, '<div class="rinci"><div><small>Nomor WA</small>' + esc(k.NoWA || '-') + '</div><div><small>Email</small>' + esc(k.Email || '-') + '</div><div><small>Segmen</small>' + esc(k.Segmen) + '</div><div><small>Info</small>' + esc(k.Info || '-') + '</div>' +
    '<div><small>Status WA</small>' + esc(k.StatusWA || 'belum dicek') + '</div><div><small>Opt-out</small>' + esc(k.OptOut) + '</div></div>' + (k.Catatan ? '<p class="selip">' + esc(k.Catatan) + '</p>' : '') +
    '<form id="formCatat" class="kartu mb-2"><b>Catat interaksi</b><div class="grid g-2 mt-1">' + field(['kanal', 'Kanal', ['Telepon', 'Kunjungan', 'WA', 'Email', 'Lainnya']]) + field(['arah', 'Arah', ['Keluar', 'Masuk']]) + '</div>' +
    field(['ringkasan', 'Ringkasan', 'textarea', 'required rows="2" maxlength="1000"']) + '<button class="btn btn-garis btn-kecil">' + ik('plus-lg') + ' Catat</button></form><h3 class="h5">Riwayat</h3><div id="riwayat"><div class="kerangka"></div></div>',
    '<button class="btn btn-lembut" id="ubahKontak">' + ik('pencil') + ' Ubah</button>' + (k.NoWA && k.OptOut !== 'YA' ? '<button class="btn btn-marun" id="pesanKontak">' + ik('send') + ' Kirim pesan</button>' : ''));
  var muatRiwayat = function () {
    Q('crm.riwayat', { id: k.KontakID }, { paksa: true }).then(function (r) {
      var w = $('#riwayat');
      if (!w) return;
      w.innerHTML = r.riwayat.length ? '<ul class="garis-waktu">' + r.riwayat.map(function (x) { return '<li><small class="redup">' + tglJam(x.waktu) + ' · ' + esc(x.kanal) + ' · ' + esc(x.arah) + ' · ' + esc(x.oleh) + '</small>' + (x.status ? ' ' + lencana(x.status) : '') + '<div class="kecil praformat">' + esc(String(x.ringkasan).slice(0, 300)) + '</div></li>'; }).join('') + '</ul>' : kosong('Belum ada riwayat.', 'clock-history');
    }, function (e) { var w = $('#riwayat'); if (w) w.innerHTML = kosong(e.message); });
  };
  muatRiwayat();
  $('#formCatat').onsubmit = function (ev) {
    ev.preventDefault();
    var t = $('button', ev.target);
    sibuk(t, true);
    T('crm.catat', Object.assign({ id: k.KontakID }, nilaiForm(ev.target))).then(function () { ev.target.reset(); toast('Interaksi dicatat.'); muatRiwayat(); }, galat).then(function () { sibuk(t, false); });
  };
  $('#ubahKontak').onclick = function () { formKontak(k, segmen); };
  if ($('#pesanKontak')) $('#pesanKontak').onclick = function () { formPesanKontak([k.KontakID]); };
}

/* ================= BLAST ================= */
halAdmin('blast', {
  judul: 'Blast Pesan', peran: [SA, PP], kerangka: 'tabel',
  muat: function () { return [['blast.list', {}], ['crm.list', {}]]; },
  render: function (ctx) {
    var s = hst('admin/blast', { judul: '', pesan: '', segmen: '', tag: '', statusSeleksi: '', terdaftarSaja: false, batch: '10', jeda: '5', hitung: null });
    return ctx.data().then(function (h) {
      var blast = h[0], crm = h[1], tags = [];
      crm.rows.forEach(function (k) { bagiTag(k.Tag).forEach(function (t) { if (tags.indexOf(t) === -1) tags.push(t); }); });
      ctx.el.innerHTML = (!(Sesi.boot && Sesi.boot.waSiap) ? '<div class="alert">' + ik('exclamation-triangle') + '<span>WhatsApp belum siap, blast belum dapat dikirim.</span></div>' : '') +
        '<div class="dua-kolom rata"><form class="kartu" id="formBlast"><h2 class="h5">Buat blast baru</h2>' + field(['judul', 'Judul (untuk arsip)', 'text', 'required maxlength="100"'], s.judul) +
        '<div class="grid g-2">' + field(['segmen', 'Segmen', [['', 'Semua segmen']].concat(crm.segmen.map(function (x) { return [x, x]; }))], s.segmen) + field(['tag', 'Tag', [['', 'Semua tag']].concat(tags.map(function (x) { return [x, x]; }))], s.tag) +
        field(['statusSeleksi', 'Status seleksi (orang tua PPDB)', [['', 'Semua'], ['Menunggu', 'Menunggu'], ['Diterima', 'Diterima'], ['Cadangan', 'Cadangan']]], s.statusSeleksi) +
        field(['batch', 'Ukuran batch per menit', [['10', '10 pesan'], ['20', '20 pesan'], ['50', '50 pesan']]], s.batch) + field(['jeda', 'Jeda antarpesan (detik)', 'number', 'min="3" max="30"', 'Diacak antara jeda dan jeda+3 detik.'], s.jeda) + '</div>' +
        field(['terdaftarSaja', 'Hanya nomor yang sudah dicek terdaftar WhatsApp', 'checkbox'], s.terdaftarSaja) +
        field(['pesan', 'Isi pesan', 'textarea', 'required rows="7" maxlength="2000"'], s.pesan) +
        '<div class="chips">' + ['nama', 'nama_siswa', 'no_pendaftaran', 'status_seleksi', 'info', 'nama_sekolah', 'tahun_ajaran'].map(function (v) { return '<button type="button" data-sisip="{' + v + '}">{' + v + '}</button>'; }).join('') + '</div>' +
        '<div class="flex antara tengah-v wrap gap-1"><span class="kecil" id="hasilHitung">' + (s.hitung ? '<b>' + s.hitung.total + '</b> penerima (opt-out & nomor tak terdaftar dikeluarkan)' : 'Hitung penerima sebelum mengirim.') + '</span>' +
        '<div class="flex gap-1"><button type="button" class="btn btn-lembut" id="hitung">' + ik('people') + ' Hitung</button><button class="btn btn-marun">' + ik('megaphone') + ' Kirim blast</button></div></div></form>' +
        '<div class="kartu"><h2 class="h5">Riwayat blast</h2><div id="daftarBlast"></div></div></div>';
      $('#daftarBlast', ctx.el).innerHTML = blast.length ? blast.map(function (b) {
        var total = +b.Total || 0, selesai = (+b.Terkirim || 0) + (+b.Gagal || 0), persen = total ? Math.round(selesai / total * 100) : 0;
        return '<div class="kartu mb-1"><div class="flex antara gap-1"><b>' + esc(b.Judul) + '</b>' + lencana(b.Status) + '</div><small class="redup">' + tglJam(b.Tanggal) + ' · ' + esc(b.DibuatOleh) + ' · batch ' + esc(b.UkuranBatch) + ', jeda ' + esc(b.JedaDetik) + ' dtk</small>' +
          '<div class="progres"><i style="width:' + persen + '%"></i></div><div class="flex antara kecil mt-1"><span>' + (+b.Terkirim || 0) + ' terkirim · ' + (+b.Gagal || 0) + ' gagal · ' + (b.Antri || 0) + ' antre / ' + total + '</span>' +
          (b.Status === 'Berjalan' ? '<button class="btn btn-teks btn-kecil" data-henti="' + esc(b.BlastID) + '">Hentikan</button>' : '') + '</div></div>';
      }).join('') : kosong('Belum ada blast.', 'megaphone');
      var form = $('#formBlast', ctx.el);
      var sasaran = function () { var v = nilaiForm(form); return { segmen: v.segmen, tag: v.tag, statusSeleksi: v.statusSeleksi, terdaftarSaja: v.terdaftarSaja }; };
      ctx.on('input', '#formBlast', function () { var v = nilaiForm(form); Object.keys(v).forEach(function (k) { s[k] = v[k]; }); });
      ctx.on('change', '#formBlast select, #formBlast input[type=checkbox]', function () { s.hitung = null; $('#hasilHitung', ctx.el).textContent = 'Sasaran berubah. Hitung ulang penerima.'; });
      ctx.on('click', '[data-sisip]', function (ev, t) { var a = form.elements.pesan; a.setRangeText(t.dataset.sisip, a.selectionStart, a.selectionEnd, 'end'); a.focus(); s.pesan = a.value; });
      ctx.on('click', '#hitung', function (ev, t) {
        sibuk(t, true);
        Q('blast.hitung', { sasaran: sasaran() }, { paksa: true }).then(function (r) { s.hitung = r; $('#hasilHitung', ctx.el).innerHTML = '<b>' + r.total + '</b> penerima' + (r.contoh.length ? ': ' + esc(r.contoh.join(', ')) + (r.total > 5 ? ', …' : '') : ''); }, galat).then(function () { sibuk(t, false); });
      });
      ctx.on('click', '[data-henti]', function (ev, t) { yakin('Hentikan blast', 'Pesan yang belum terkirim akan dibatalkan.', 'Hentikan', function () { simpanLalu('blast.hentikan', { id: t.dataset.henti }, [['blast.list', {}]], t); }, true); });
      ctx.on('submit', '#formBlast', function (ev) {
        ev.preventDefault();
        if (!form.reportValidity()) return;
        var v = nilaiForm(form), tombol = ev.submitter;
        Q('blast.hitung', { sasaran: sasaran() }, { paksa: true }).then(function (r) {
          if (!r.total) return toast('Tidak ada penerima yang cocok.', true);
          var menit = Math.ceil(r.total / Math.max(1, Math.min(+v.batch, Math.floor(60 / (+v.jeda + 1.5)))) );
          yakin('Kirim blast', r.total + ' pesan akan diantrekan, dikirim bertahap (batch ' + v.batch + ', jeda ' + v.jeda + '–' + (+v.jeda + 3) + ' detik). Perkiraan selesai ±' + menit + ' menit. Lanjutkan?', 'Kirim', function () {
            simpanLalu('blast.buat', { judul: v.judul, pesan: v.pesan, sasaran: sasaran(), batch: +v.batch, jeda: +v.jeda }, [['blast.list', {}]], tombol, function () { s.judul = ''; s.pesan = ''; s.hitung = null; });
          });
        }, galat);
      });
    });
  }
});

/* ================= LAPORAN ================= */
halAdmin('laporan', {
  judul: 'Laporan & Ekspor', peran: [SA, PP], kerangka: 'tabel',
  muat: function () { return [['ppdb.list', {}], ['dash.data', {}]]; },
  render: function (ctx) {
    var s = hst('admin/laporan', { q: '', status: '', jk: '', hal: 1 });
    return ctx.data().then(function (h) {
      var data = h[0], d = h[1], p = d.ppdb, st = ['Menunggu', 'Diterima', 'Cadangan'].map(function (k) { return p.status[k] || 0; }), per = 20;
      ctx.el.innerHTML = '<div class="grid g-3 mb-2"><div class="span-2">' + Grafik.kotak('Tren pendaftar harian (30 hari)', Grafik.garis(p.harian.map(function (x) { return tgl(x[0]).replace(/ \d{4}$/, ''); }), p.harian.map(function (x) { return x[1]; }), { aria: 'Tren pendaftar harian' })) + '</div>' +
        Grafik.kotak('Komposisi status', Grafik.donat(['Menunggu', 'Diterima', 'Cadangan'], st)) + '</div>' +
        (d.konten ? '<div class="mb-2">' + Grafik.kotak('Pengunjung konten (jumlah dibaca)', Grafik.batang(d.konten.top.map(function (x) { return x[0]; }), d.konten.top.map(function (x) { return x[1]; }), { horizontal: true })) + '</div>' : '') +
        '<div class="kartu">' + alatPPDB(s) + '<div class="alat"><span class="redup kecil" style="margin-right:auto">Ekspor mengikuti filter di atas.</span><button class="btn btn-lembut" id="xlsx">' + ik('file-earmark-spreadsheet') + ' Unduh Excel</button>' +
        '<button class="btn btn-marun" id="pdf">' + ik('file-earmark-pdf') + ' Unduh PDF</button></div><div id="tabelLap"></div></div>';
      var gambarTabel = function () {
        var f = saringPPDB(data, s);
        s.hal = Math.min(s.hal, Math.max(1, Math.ceil(f.length / per)));
        $('#tabelLap', ctx.el).innerHTML = tabel(KOLOM_PPDB, f.slice((s.hal - 1) * per, s.hal * per), { kosong: 'Tidak ada data.' }) + paging(f.length, s.hal, per);
      };
      gambarTabel();
      pasangFilterPPDB(ctx, s, data, gambarTabel);
      var KOL = [['No. Pendaftaran', 'no_pendaftaran'], ['Nama Siswa', 'nama_siswa'], ['NIK', 'nik'], ['Tempat, Tgl Lahir', 'tempat_tgl_lahir'], ['Jenis Kelamin', 'jenis_kelamin'], ['Orang Tua', 'nama_ortu'], ['No. WA', 'no_wa'], ['Email', 'email'], ['Alamat', 'alamat'], ['Status', 'status_seleksi'], ['Catatan', 'catatan'], ['Tanggal Daftar', 'created_at']];
      var siap = function () { var f = saringPPDB(data, s); if (!f.length) { toast('Tidak ada data untuk diunduh.', true); return null; } return f; };
      var nama = 'Laporan_PPDB_' + hariIni();
      ctx.on('click', '#xlsx', function () { var f = siap(); if (f) Ekspor.xlsx(nama + '.xlsx', 'Pendaftar', KOL.map(function (k) { return k[0]; }), f.map(function (r) { return KOL.map(function (k) { return String(r[k[1]] || ''); }); }), [18, 26, 20, 26, 14, 24, 16, 24, 40, 12, 30, 20]); });
      ctx.on('click', '#pdf', function (ev, t) {
        var f = siap(), sk = (Sesi.boot && Sesi.boot.branding) || {};
        if (f) Ekspor.pdf(nama + '.pdf', 'Laporan Pendaftar PPDB · ' + (sk.nama_sekolah || ''), 'T.A. ' + (sk.tahun_ajaran || '') + ' · dicetak ' + tgl(hariIni()) + ' · ' + f.length + ' pendaftar · status: ' + (s.status || 'semua'),
          KOL.filter(function (k) { return ['email', 'catatan'].indexOf(k[1]) === -1; }).map(function (k) { return k[0]; }), f.map(function (r) { return KOL.filter(function (k) { return ['email', 'catatan'].indexOf(k[1]) === -1; }).map(function (k) { return r[k[1]]; }); }), t);
      });
    });
  }
});

/* ================= PENGATURAN ================= */
var ATUR_TAB = [['identitas', 'Identitas & Beranda'], ['ppdb', 'PPDB'], ['notif', 'Notifikasi & WhatsApp'], ['akun', 'Akun Admin'], ['masuk', 'Masuk Google'], ['migrasi', 'Migrasi v1'], ['audit', 'Audit'], ['sistem', 'Sistem']];
var ISIAN_ATUR = {
  identitas: [['nama_sekolah', 'Nama sekolah', 'text', 'required'], ['npsn', 'NPSN', 'text'], ['alamat', 'Alamat', 'text'], ['telepon', 'Telepon', 'text'], ['email', 'Email', 'email'], ['jam_layanan', 'Jam layanan', 'text'],
    ['tagline', 'Slogan', 'text'], ['hero_judul', 'Judul beranda', 'text'], ['hero_deskripsi', 'Deskripsi beranda', 'textarea', 'rows="2"'], ['kepala_sekolah', 'Nama kepala sekolah', 'text'], ['sambutan', 'Sambutan kepala sekolah', 'textarea', 'rows="4"'],
    ['jumlah_siswa', 'Jumlah siswa', 'text'], ['jumlah_guru', 'Jumlah guru', 'text'], ['jumlah_rombel', 'Jumlah rombel', 'text'], ['akreditasi', 'Akreditasi', 'text'], ['link_situs', 'Alamat website (GitHub Pages)', 'url', '', 'Dipakai untuk tautan {link} di pesan WhatsApp.']],
  ppdb: [['ppdb_status', 'Status pendaftaran', ['Buka', 'Tutup']], ['tahun_ajaran', 'Tahun ajaran', 'text', 'required pattern="\\d{4}/\\d{4}"'], ['wa_kontak', 'WhatsApp panitia (tampil di website)', 'tel'], ['ppdb_info', 'Informasi & persyaratan', 'textarea', 'rows="4"']],
  notif: [['wa_aktif', 'Saklar utama WhatsApp', ['Tidak', 'Ya']], ['email_aktif', 'Saklar utama Email', ['Tidak', 'Ya']], ['wa_jeda_detik', 'Jeda minimum antarpesan (3–30 detik)', 'number', 'min="3" max="30"'], ['wa_batas_harian', 'Batas pesan WA per hari', 'number', 'min="1"']]
};
halAdmin('pengaturan', {
  judul: 'Pengaturan', peran: [SA], kerangka: 'tabel',
  muat: function () { return [['atur.get', {}], ['akun.list', {}]]; },
  render: function (ctx) {
    var s = hst('admin/pengaturan', { tab: 'identitas', sumber: '', pindai: null });
    return ctx.data().then(function (h) {
      var d = h[0], akun = h[1], c = d.config, isi = '', t = s.tab;
      if (ISIAN_ATUR[t]) {
        isi = '<form class="kartu" id="formAtur"><div class="grid g-2">' + ISIAN_ATUR[t].map(function (i) { return field(i, c[i[0]]); }).join('') +
          (t === 'identitas' ? [['logo', 'Logo sekolah', '.jpg,.jpeg,.png', 'logo_url'], ['banner', 'Banner beranda', '.jpg,.jpeg,.png', 'banner_url'], ['foto_kepsek', 'Foto kepala sekolah', '.jpg,.jpeg,.png', 'foto_kepsek_url']].map(function (b) { return fieldBerkas(b, c[b[3]]); }).join('') : '') + '</div>';
        if (t === 'notif') {
          isi += '<h3 class="h5 mt-2">Matriks notifikasi per kejadian</h3><p class="redup kecil">Lapis kedua setelah saklar utama. Variabel: {nama_ortu}, {nama_siswa}, {no_pendaftaran}, {status_seleksi}, {tahun_ajaran}, {nama_sekolah}, {link}.</p>' +
            d.events.map(function (e) {
              return '<div class="kartu mb-1" data-event="' + e.id + '"><div class="flex antara wrap gap-1"><b>' + esc(e.label) + '</b><div class="flex gap-2"><label class="cek"><input type="checkbox" data-ev="wa"' + (e.wa ? ' checked' : '') + '><span>WA</span></label><label class="cek"><input type="checkbox" data-ev="email"' + (e.email ? ' checked' : '') + '><span>Email</span></label></div></div>' +
                '<input class="input mt-1" data-ev="subjek" value="' + esc(e.subjek) + '" aria-label="Subjek email ' + esc(e.label) + '"><textarea class="input mt-1" data-ev="pesan" rows="3" aria-label="Templat pesan ' + esc(e.label) + '">' + esc(e.pesan) + '</textarea>' +
                '<button type="button" class="btn btn-teks btn-kecil" data-bawaan="' + e.id + '">Kembalikan bawaan</button></div>';
            }).join('');
        }
        isi += '<button class="btn btn-marun mt-2">' + ik('save') + ' Simpan pengaturan</button></form>';
        if (t === 'notif') {
          var tok = d.rahasia.FONNTE_TOKEN;
          isi += '<form class="kartu mt-2" id="formToken"><h3 class="h5">Token Fonnte</h3><p class="kecil redup">Disimpan di Script Properties (bukan di Sheets atau kode). ' + (tok.ada ? 'Tersimpan: <code>' + esc(tok.tampil) + '</code>' : 'Belum tersimpan.') + '</p>' +
            '<div class="grid g-2"><div class="field"><label class="label" for="tokenBaru">Token baru</label><input class="input" id="tokenBaru" type="password" autocomplete="off" placeholder="Kosongkan bila tidak diganti"></div>' +
            '<div class="field"><label class="label" for="nomorUji">Uji kirim ke nomor</label><div class="flex gap-1"><input class="input" id="nomorUji" inputmode="tel" placeholder="0812…"><button type="button" class="btn btn-garis" id="ujiWA">Uji</button></div></div></div>' +
            '<div class="flex gap-1 wrap"><button class="btn btn-marun">' + ik('key') + ' Simpan token</button>' + (tok.ada ? '<button type="button" class="btn btn-teks" id="hapusToken" style="color:#BA1A1A">Hapus token</button>' : '') + '</div></form>' +
            '<div class="kartu mt-2 kecil">Kuota email tersisa hari ini: <b>' + (d.kuotaEmail < 0 ? '-' : d.kuotaEmail) + '</b>. Pesan dikirim oleh pemicu tiap menit; pesan transaksi (pendaftaran, status) didahulukan sebelum blast.</div>';
        }
      } else if (t === 'akun') {
        isi = '<div class="kartu"><div class="alat"><h2 class="h5 mb-0" style="margin-right:auto">Akun admin</h2><button class="btn btn-marun" data-akun="">' + ik('person-plus') + ' Tambah akun</button></div>' +
          tabel([['Nama', function (u) { return esc(u.nama); }], ['Email', function (u) { return esc(u.email); }], ['Peran', function (u) { return esc(u.role); }], ['Status', function (u) { return lencana(u.status); }]], akun,
            { aksi: function (u) { return tombolIkon('pencil', 'Ubah', 'data-akun="' + esc(u.id) + '"') + tombolIkon('box-arrow-right', 'Akhiri semua sesi', 'data-cabut="' + esc(u.email) + '"') + (u.email !== Sesi.me.email ? tombolIkon('trash', 'Hapus', 'data-hapus-akun="' + esc(u.id) + '"') : ''); } }) +
          '<p class="redup kecil mt-2">Super Admin: semua menu. Panitia PPDB: verifikasi, WhatsApp, CRM orang tua, blast, laporan. Operator Berita: berita, guru, galeri.</p></div>';
      } else if (t === 'masuk') {
        var g = d.rahasia.GOOGLE_CLIENT_ID;
        isi = '<form class="kartu" id="formGoogle"><h2 class="h5">Masuk dengan Google (opsional)</h2><p class="kecil">Tanpa ini, admin tetap bisa masuk dengan kode email. Untuk mengaktifkan, buat <b>OAuth Client ID</b> (jenis Web application) di Google Cloud Console dengan <i>Authorized JavaScript origins</i> = alamat GitHub Pages Anda, lalu tempel di sini.</p>' +
          field(['GOOGLE_CLIENT_ID', 'Client ID', 'text', 'placeholder="xxxx.apps.googleusercontent.com"'], g.tampil) + '<div class="flex gap-1"><button class="btn btn-marun">' + ik('save') + ' Simpan</button>' + (g.ada ? '<button type="button" class="btn btn-teks" id="hapusGoogle">Nonaktifkan</button>' : '') + '</div></form>';
      } else if (t === 'migrasi') {
        var p = s.pindai;
        isi = '<div class="kartu"><h2 class="h5">Impor data dari aplikasi v1</h2><ol class="kecil"><li>Tutup PPDB di v2 sampai pindah selesai, agar nomor pendaftaran tidak bentrok.</li><li><b>Pindai</b> dulu (tidak menulis apa pun), periksa angkanya.</li><li><b>Impor</b>. Spreadsheet v1 hanya dibaca. Aman diulang: data yang sudah ada tidak digandakan.</li><li>Tepat sebelum pindah resmi, jalankan Impor sekali lagi untuk menyusul data baru (delta-sync).</li></ol>' +
          '<form id="formMigrasi" class="flex gap-1 wrap"><input class="input flex-1" id="sumberMigrasi" required value="' + esc(s.sumber) + '" placeholder="URL atau ID spreadsheet aplikasi LAMA" aria-label="Spreadsheet sumber"><button class="btn btn-lembut">' + ik('search') + ' Pindai</button></form>' +
          (p ? '<h3 class="h5 mt-2">Hasil pindai: ' + esc(p.nama) + '</h3>' + tabel([['', function (b) { return '<input type="checkbox" data-bagian="' + b.bagian + '"' + (b.ada && (b.tambah || b.ubah) ? ' checked' : '') + (b.ada ? '' : ' disabled') + ' aria-label="Pilih ' + esc(b.label) + '">'; }], ['Bagian', function (b) { return '<b>' + esc(b.label) + '</b><br><small class="redup">sheet ' + esc(b.sheet) + '</small>'; }],
            ['Sumber', function (b) { return b.ada ? b.sumber : '<span class="redup">tidak ada</span>'; }], ['Tambah', function (b) { return b.tambah; }], ['Perbarui', function (b) { return b.ubah; }], ['Lewati', function (b) { return b.lewati; }], ['Konflik', function (b) { return b.konflik ? '<b style="color:#BA1A1A">' + b.konflik + '</b>' : 0; }]], p.bagian) +
            (p.template ? '<p class="kecil">+ ' + p.template + ' templat WhatsApp v1 akan dipindah ke matriks notifikasi.</p>' : '') +
            (p.bagian.some(function (b) { return b.konflik; }) ? '<div class="alert bahaya">' + ik('exclamation-triangle') + '<span>Ada nomor pendaftaran yang sama dengan anak berbeda. Baris konflik dilewati; periksa manual.</span></div>' : '') +
            '<p class="kecil redup">Riwayat WhatsApp v1 yang belum terkirim ditandai Batal dan tidak dikirim ulang. Token Fonnte perlu disimpan ulang di tab Notifikasi.</p><button class="btn btn-marun" id="impor">' + ik('cloud-download') + ' Impor bagian terpilih</button>' : '') + '</div>';
      } else if (t === 'audit') {
        isi = '<div class="kartu"><h2 class="h5">Log audit (300 terakhir)</h2><div id="audit"><div class="kerangka"></div></div></div>';
        ctx.nanti(function () {
          Q('audit.list', {}).then(function (a) { var w = $('#audit'); if (w) w.innerHTML = tabel([['Waktu', function (x) { return '<span class="kecil">' + tglJam(x.waktu) + '</span>'; }], ['Oleh', function (x) { return esc(x.email); }], ['Aksi', function (x) { return '<code>' + esc(x.aksi) + '</code>'; }], ['Ringkasan', function (x) { return esc(x.ringkasan); }]], a); }, galat);
        });
      } else {
        isi = '<div class="kartu"><div class="rinci"><div><small>Versi backend</small>' + esc(d.versi) + '</div><div><small>Versi frontend</small>' + VERSI + '</div><div><small>Waktu proses terakhir</small>' + API.lastMs + ' ms</div></div>' +
          '<p><a class="btn btn-lembut" href="' + esc(d.sheetUrl) + '" target="_blank" rel="noopener">' + ik('table') + ' Buka spreadsheet database</a></p>' +
          '<label class="cek"><input type="checkbox" id="keepWarm"' + (d.keepWarm !== 'off' ? ' checked' : '') + '><span>Hangatkan cache tiap menit (respons lebih cepat; memakai kuota pemicu harian)</span></label>' +
          '<hr style="border:0;border-top:1px solid var(--garis);margin:1rem 0"><button class="btn btn-garis" id="keluarSemua">' + ik('box-arrow-right') + ' Keluarkan akun saya dari semua perangkat lain</button>' +
          '<p class="redup kecil mt-2">Mengedit data langsung di spreadsheet otomatis membersihkan cache. Bila perubahan belum tampil, tekan tombol muat ulang ' + ik('arrow-clockwise') + ' di atas.</p></div>';
      }
      ctx.el.innerHTML = '<div class="chips mb-2">' + ATUR_TAB.map(function (x) { return '<button type="button" data-tab="' + x[0] + '" aria-pressed="' + (x[0] === t) + '">' + x[1] + '</button>'; }).join('') + '</div>' + isi;

      var segar = [['atur.get', {}], ['akun.list', {}]];
      ctx.on('click', '[data-tab]', function (ev, b) { s.tab = b.dataset.tab; Router.tampilkan({ diam: true }); });
      ctx.on('submit', '#formAtur', function (ev) {
        ev.preventDefault();
        var f = ev.target, tombol = ev.submitter, data = nilaiForm(f);
        if (!f.reportValidity()) return;
        if (t === 'notif') {
          var m = {};
          $$('[data-event]', f).forEach(function (k) { var o = {}; $$('[data-ev]', k).forEach(function (i) { o[i.dataset.ev] = i.type === 'checkbox' ? i.checked : i.value; }); m[k.dataset.event] = o; });
          data.notif_matriks = JSON.stringify(m);
        }
        sibuk(tombol, true);
        berkasForm(f).then(function (berkas) { return T('atur.simpan', { data: data, berkas: berkas }, { lengkap: true, sesudah: [['auth.boot', {}], ['akun.list', {}]] }); })
          .then(function (r) { Data.isi('atur.get', {}, r.data); toast(r.message); Router.tampilkan({ diam: true }); }, function (e) { galat(e); sibuk(tombol, false); });
      });
      ctx.on('click', '[data-bawaan]', function (ev, b) { var e = d.events.filter(function (x) { return x.id === b.dataset.bawaan; })[0], k = b.closest('[data-event]'); $('[data-ev=pesan]', k).value = e.bawaan.pesan; $('[data-ev=subjek]', k).value = e.bawaan.subjek; });
      var simpanRahasia = function (data, tombol) { simpanLalu('rahasia.simpan', { data: data }, segar, tombol); };
      ctx.on('submit', '#formToken', function (ev) { ev.preventDefault(); var v = $('#tokenBaru', ctx.el).value.trim(); if (!v) return toast('Isi token baru.', true); simpanRahasia({ FONNTE_TOKEN: v }, ev.submitter); });
      ctx.on('click', '#hapusToken', function (ev, b) { yakin('Hapus token Fonnte', 'WhatsApp tidak akan terkirim sampai token baru disimpan.', 'Hapus', function () { simpanRahasia({ FONNTE_TOKEN: '__HAPUS__' }, b); }, true); });
      ctx.on('click', '#ujiWA', function (ev, b) { sibuk(b, true); T('atur.ujiwa', { nomor: $('#nomorUji', ctx.el).value }, { lengkap: true }).then(function (r) { toast(r.message); }, galat).then(function () { sibuk(b, false); }); });
      ctx.on('submit', '#formGoogle', function (ev) { ev.preventDefault(); simpanRahasia({ GOOGLE_CLIENT_ID: nilaiForm(ev.target).GOOGLE_CLIENT_ID }, ev.submitter); });
      ctx.on('click', '#hapusGoogle', function (ev, b) { simpanRahasia({ GOOGLE_CLIENT_ID: '__HAPUS__' }, b); });
      ctx.on('click', '[data-akun]', function (ev, b) { formAkun(akun.filter(function (u) { return u.id === b.dataset.akun; })[0]); });
      ctx.on('click', '[data-cabut]', function (ev, b) { yakin('Akhiri sesi', 'Semua sesi ' + b.dataset.cabut + ' di semua perangkat akan diakhiri.', 'Akhiri', function () { T('akun.cabut', { email: b.dataset.cabut }, { lengkap: true }).then(function (r) { toast(r.message); }, galat); }); });
      ctx.on('click', '[data-hapus-akun]', function (ev, b) { yakin('Hapus akun', 'Akun ini tidak akan bisa masuk lagi.', 'Hapus', function () { simpanLalu('akun.hapus', { id: b.dataset.hapusAkun }, segar, null); }, true); });
      ctx.on('submit', '#formMigrasi', function (ev) {
        ev.preventDefault();
        var b = ev.submitter;
        s.sumber = $('#sumberMigrasi', ctx.el).value.trim();
        sibuk(b, true, 'Memindai…');
        T('migrasi.pindai', { sumber: s.sumber }, { batasMs: 120000 }).then(function (r) { s.pindai = r; Router.tampilkan({ diam: true }); }, galat).then(function () { sibuk(b, false); });
      });
      ctx.on('click', '#impor', function (ev, b) {
        var bagian = $$('[data-bagian]:checked', ctx.el).map(function (x) { return x.dataset.bagian; });
        if (!bagian.length) return toast('Pilih minimal satu bagian.', true);
        yakin('Impor data v1', 'Impor ' + bagian.length + ' bagian dari "' + s.pindai.nama + '". Spreadsheet v1 tidak diubah. Lanjutkan?', 'Impor', function () {
          sibuk(b, true, 'Mengimpor…');
          T('migrasi.impor', { sumber: s.sumber, bagian: bagian }, { lengkap: true, batasMs: 300000 }).then(function (r) {
            buka('Impor selesai', tabel([['Bagian', function (x) { return esc(x.label); }], ['Ditambah', function (x) { return x.tambah; }], ['Diperbarui', function (x) { return x.ubah; }], ['Dilewati', function (x) { return x.lewati; }], ['Konflik', function (x) { return x.konflik; }]], r.data.bagian) +
              (r.data.crm ? '<p class="kecil mt-2">CRM: ' + r.data.crm.baru + ' kontak baru.</p>' : '') + '<p class="kecil">' + esc(r.message) + '</p>');
            s.pindai = null;
            Router.tampilkan({ diam: true });
          }, galat).then(function () { sibuk(b, false); });
        });
      });
      ctx.on('change', '#keepWarm', function (ev, b) { T('atur.keepwarm', { on: b.checked }).then(function () { toast('Disimpan.'); }, galat); });
      ctx.on('click', '#keluarSemua', function (ev, b) { yakin('Keluar dari semua perangkat', 'Sesi akun Anda di perangkat lain (dan perangkat ini) akan berakhir.', 'Lanjutkan', function () { T('auth.keluar_semua', {}, { lengkap: true }).then(function (r) { toast(r.message); Sesi.berakhir('Silakan masuk kembali.'); }, galat); }); });
    });
  }
});
function formAkun(u) {
  u = u || { role: PP, status: 'Aktif' };
  buka(u.id ? 'Ubah akun' : 'Tambah akun', '<form id="formAkun"><div class="grid g-2">' + [['nama', 'Nama', 'text', 'required'], ['email', 'Email Google', 'email', 'required'], ['role', 'Peran', [SA, PP, OB]], ['status', 'Status', ['Aktif', 'Nonaktif']]].map(function (i) { return field(i, u[i[0]]); }).join('') + '</div></form>',
    '<button class="btn btn-marun" form="formAkun">' + ik('save') + ' Simpan</button>');
  $('#formAkun').onsubmit = function (ev) {
    ev.preventDefault();
    if (!ev.target.reportValidity()) return;
    var v = nilaiForm(ev.target);
    v.id = u.id || '';
    simpanLalu('akun.simpan', { data: v }, [['atur.get', {}], ['akun.list', {}]], $('#modalKaki .btn-marun'), tutupModal);
  };
}
