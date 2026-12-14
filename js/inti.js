/* inti.js — utilitas, klien API, lapisan data SWR, sesi, router instan, UI dasar, PWA.
 * Aturan: halaman tidak pernah memanggil fetch langsung; baca lewat Q(), tulis lewat T(). */
'use strict';
var VERSI = '2.0.0';
var CFG = window.CONFIG || {};

/* ===================== UTILITAS ===================== */
function $(s, el) { return (el || document).querySelector(s); }
function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function ik(n, kelas) { return '<svg class="ik' + (kelas ? ' ' + kelas : '') + '" aria-hidden="true"><use href="#i-' + n + '"></use></svg>'; }
function tunda(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms || 250); }; }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function uuid() { return window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2); }
var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
function tgl(s) { var m = String(s || '').match(/^(\d{4})-(\d\d)-(\d\d)/); return m ? +m[3] + ' ' + BLN[m[2] - 1] + ' ' + m[1] : (s || '-'); }
function tglJam(s) { var m = String(s || '').match(/^(\d{4}-\d\d-\d\d)[ T](\d\d:\d\d)/); return m ? tgl(m[1]) + ', ' + m[2] : tgl(s); }
function hariIni(geser) { return new Date(Date.now() + 7 * 3600e3 - (geser || 0) * 864e5).toISOString().slice(0, 10); }
function idDrive(u) { return (String(u || '').match(/\/d\/([\w-]{10,})/) || [])[1] || ''; }
var DRIVE = 'https://drive.google.com';
function gambar(u, w) { return idDrive(u) ? DRIVE + '/thumbnail?id=' + idDrive(u) + '&sz=w' + (w || 800) : ''; }
function img(url, alt, w) { return '<img src="' + esc(gambar(url, w)) + '" alt="' + esc(alt) + '" loading="lazy" decoding="async" referrerpolicy="no-referrer">'; }
function inisial(n) { return String(n).replace(/\[.*?\]/g, '').split(/[\s,.]+/).filter(Boolean).slice(0, 2).map(function (k) { return k[0]; }).join('').toUpperCase() || '?'; }
var WARNA_STATUS = { Diterima: 'hijau', Cadangan: 'biru', Menunggu: 'kuning', Terbit: 'hijau', Draf: 'kuning', Terkirim: 'hijau', Gagal: 'merah', Antri: 'kuning', Proses: 'biru',
  Batal: '', Aktif: 'hijau', Nonaktif: 'merah', Berjalan: 'biru', Selesai: 'hijau', Dihentikan: 'merah', Terdaftar: 'hijau', 'Tidak Terdaftar': 'merah', YA: 'merah' };
function lencana(s, label) { return '<span class="lencana ' + (WARNA_STATUS[s] || '') + '">' + esc(label || s) + '</span>'; }
function kosong(t, ikon) { return '<div class="kosong">' + ik(ikon || 'inbox') + esc(t) + '</div>'; }
function hp08(v) { var n = String(v || '').replace(/\D/g, ''); if (n.indexOf('620') === 0) n = '0' + n.slice(3); else if (n.indexOf('62') === 0) n = '0' + n.slice(2); else if (n[0] === '8') n = '0' + n; return /^08\d{7,12}$/.test(n) ? n : ''; }
function hashData(d) { var s = JSON.stringify(d) || '', h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
function penyimpan(jenis) {
  return {
    get: function (k) { try { return window[jenis].getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { window[jenis].setItem(k, v); } catch (e) { /* penuh / mode privat */ } },
    del: function (k) { try { window[jenis].removeItem(k); } catch (e) { /* abaikan */ } },
    json: function (k) { try { return JSON.parse(window[jenis].getItem(k) || 'null'); } catch (e) { return null; } }
  };
}
var LS = penyimpan('localStorage'), SS = penyimpan('sessionStorage');

/* ===================== BILAH MUAT ===================== */
var Muat = {
  n: 0, t: null,
  mulai: function () { var b = $('#muatBilah'); if (this.n++ === 0) { clearTimeout(this.t); this.t = setTimeout(function () { b.className = 'muat-bilah jalan'; }, 150); } },
  selesai: function () {
    var b = $('#muatBilah');
    if (--this.n > 0) return;
    this.n = 0; clearTimeout(this.t);
    if (b.classList.contains('jalan')) { b.className = 'muat-bilah selesai'; setTimeout(function () { b.className = 'muat-bilah'; }, 400); }
  }
};

/* ===================== KLIEN API ===================== */
var BACA = {};
function aksiBaca(daftar) { daftar.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; }); }
aksiBaca('pub.boot ppdb.cek auth.boot dash.data konten.list ppdb.list ppdb.berkas notif.log blast.list blast.hitung crm.list crm.riwayat crm.duplikat akun.list audit.list atur.get migrasi.pindai');
/** Tulis kecil yang tidak mengubah data yang ditampilkan: tidak membuat cache basi. */
var TANPA_EPOCH = { 'pub.dilihat': 1, 'notif.kuras': 1, 'auth.minta_kode': 1, 'ppdb.unggah': 1, 'atur.ujiwa': 1, 'auth.keluar_semua': 1 };
function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
ApiError.prototype = Object.create(Error.prototype);
function apiSiap() { return /^https:\/\/script\.google\.com\/macros\/s\/[\w-]{20,}\/exec$/.test(CFG.GAS_API_URL || '') || /^http:\/\/localhost/.test(CFG.GAS_API_URL || ''); }

var API = {
  token: '', putus: false, lastMs: 0, versiServer: '',
  panggil: function (action, payload, o) {
    o = o || {};
    var self = this, req = { action: action, token: this.token, payload: payload || {} };
    if (!apiSiap()) return Promise.reject(new ApiError('SETUP', 'Alamat API belum diisi di js/config.js.'));
    // Tulis dari panel admin: kerangka (auth.boot) ikut diperbarui dalam eksekusi yang sama.
    if (o.sesudah && Sesi.token && !/^auth\./.test(action) && !o.sesudah.some(function (x) { return x[0] === 'auth.boot'; })) o.sesudah = o.sesudah.concat([['auth.boot', {}]]);
    if (o.sesudah) req.payload._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();
    return this._kirim(req, o, 0).then(function (res) {
      if (!o.diam) Muat.selesai();
      if (res.tokenBaru) Sesi.simpanToken(res.tokenBaru);
      if (res.ms != null) self.lastMs = res.ms;
      if (res.v) self.versiServer = res.v;
      if (res.nq > 0) kurasNotif();
      if (!res.ok) {
        var er = res.error || {};
        if (er.code === 'AUTH_REQUIRED' && !/^auth\./.test(action)) Sesi.berakhir(er.message);
        throw new ApiError(er.code, er.message, er.fields);
      }
      if (!BACA[action] && !TANPA_EPOCH[action] && action !== 'batch') Data.setelahTulis(o.sesudah, res.sesudah);
      return o.lengkap ? res : res.data;
    }, function (err) {
      if (!o.diam) Muat.selesai();
      throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
    });
  },
  _kirim: function (req, o, coba) {
    var self = this, ctrl = window.AbortController ? new AbortController() : null;
    var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
    var bolehUlang = BACA[req.action] || req.action === 'batch' || o.bolehUlang;     // TULIS biasa tidak pernah diulang otomatis
    return fetch(CFG.GAS_API_URL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },        // simple request: TANPA preflight CORS
      body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Respons bukan JSON. Periksa URL /exec dan akses "Anyone".'); } })
      .then(function (res) {
        self.putus = false;
        if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        return res;
      }, function (err) {
        clearTimeout(batas);
        if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        self.putus = true;
        throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : 'Tidak dapat terhubung ke server. Periksa koneksi internet.');
      });
  },
  hangatkan: function (lingkup) {                                  // ping no-cors, maks. 1×/4 menit per lingkup
    if (!apiSiap()) return;
    var k = 'warm_' + lingkup, t = +SS.get(k) || 0;
    if (Date.now() - t < 240000) return;
    SS.set(k, String(Date.now()));
    fetch(CFG.GAS_API_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(function () { });
  }
};
var kurasNotif = tunda(function () { API.panggil('notif.kuras', {}, { diam: true }).catch(function () { }); }, 600);

/* ===================== LAPISAN DATA (SWR) ===================== */
var Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000, PERSIST: { 'pub.boot': 1 },
  kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  /** BACA: kembalikan cache seketika, segarkan di latar bila basi. Setelah TULIS: wajib ambil baru. */
  ambil: function (a, p, o) {
    o = o || {};
    var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
    this.dipakai[k] = 1;
    if (e && !o.paksa && !e.tulis) {
      if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
      return Promise.resolve(e.d);
    }
    return this._jaringan(a, p, k, false);
  },
  _jaringan: function (a, p, k, latar) {
    var self = this, ep = this.epoch;
    if (this.inflight[k]) return this.inflight[k];                  // dedupe
    var pr = this._antre(a, p, latar).then(function (d) {
      delete self.inflight[k];
      if (ep !== self.epoch && latar) return d;                      // hasil latar dari sebelum TULIS: buang
      var lama = self.c[k], h = hashData(d);
      self.c[k] = { d: d, t: Date.now(), h: h };
      if (self.PERSIST[a]) LS.set('pk_' + a, JSON.stringify({ d: d, t: Date.now() }));
      self.simpanSesi();
      if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
      return d;
    }, function (er) { delete self.inflight[k]; if (latar) return self.c[k] ? self.c[k].d : null; throw er; });
    this.inflight[k] = pr;
    return pr;
  },
  /** Penggabung: semua baca pada tik yang sama → 1 'batch' (maks. 10). */
  _antre: function (a, p, diam) {
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
      self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
    });
  },
  _kirimAntre: function () {
    var q = this.antre;
    this.antre = null;
    while (q && q.length) {
      var paket = q.splice(0, 10);
      if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
      (function (paket) {
        API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) })
          .then(function (hasil) {
            paket.forEach(function (j, i) {
              var r = hasil[i] || {};
              if (r.tokenBaru) Sesi.simpanToken(r.tokenBaru);
              if (r.ok) j.ok(r.data);
              else {
                var er = r.error || {};
                if (er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message);
                j.gagal(new ApiError(er.code, er.message));
              }
            });
          }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
      })(paket);
    }
  },
  /** TULIS: semua cache wajib-ambil-baru; hasil _sesudah langsung mengisi cache (0 panggilan tambahan). */
  setelahTulis: function (minta, hasil) {
    this.epoch++;
    var c = this.c, self = this;
    Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
    (hasil || []).forEach(function (r, i) {
      var q = minta && minta[i];
      if (!r || !r.ok || !q) return;
      self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) };
      if (q[0] === 'auth.boot') Sesi.terapkanBoot(r.data);
    });
    this.simpanSesi();
  },
  isi: function (a, p, d) { this.c[this.kunci(a, p)] = { d: d, t: Date.now(), h: hashData(d) }; },
  hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; SS.del('swr_' + Sesi.uid); },
  prefetch: function (daftar, segera) {
    var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if ((!self.c[k] || self.c[k].tulis) && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
    if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
  },
  /** F5 tidak mulai dari nol: 30 entri terbaru per pengguna di sessionStorage (ditandai basi saat dipulihkan). */
  simpanSesi: tunda(function () {
    var o = {};
    Object.keys(Data.c).filter(function (k) { return !Data.c[k].tulis; }).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30)
      .forEach(function (k) { o[k] = Data.c[k]; });
    var s = JSON.stringify(o);
    if (s.length < 2e6) SS.set('swr_' + Sesi.uid, s);
  }, 1200),
  pulihkan: function () {
    var o = SS.json('swr_' + Sesi.uid) || {}, self = this;
    Object.keys(o).forEach(function (k) { o[k].basi = true; self.c[k] = o[k]; });
    Object.keys(this.PERSIST).forEach(function (a) {                // data publik: tampil seketika walau tab baru
      var k = self.kunci(a, {}), x = LS.json('pk_' + a);
      if (x && !self.c[k]) self.c[k] = { d: x.d, t: x.t, h: hashData(x.d), basi: true };
    });
  }
};
function Q(a, p, o) { return Data.ambil(a, p || {}, o); }        // baca
function T(a, p, o) { return API.panggil(a, p || {}, o); }       // tulis

/* ===================== SESI ===================== */
var Sesi = {
  token: '', me: null, uid: 'anon', ingat: false, boot: null,
  muat: function () {
    this.ingat = !!LS.get('pk_token');
    var st = this.ingat ? LS : SS;
    this.token = st.get('pk_token') || '';
    this.me = st.json('pk_me');
    if (!this.token || !this.me) { this.token = ''; this.me = null; }
    this.uid = this.me ? this.me.email : 'anon';
    API.token = this.token;
  },
  simpan: function (token, me, ingat) {
    this.hapus(true);
    this.token = token; this.me = me; this.ingat = !!ingat; this.uid = me.email;
    var st = ingat ? LS : SS;
    st.set('pk_token', token); st.set('pk_me', JSON.stringify(me));
    API.token = token;
  },
  simpanToken: function (t) { if (!this.token) return; this.token = t; API.token = t; (this.ingat ? LS : SS).set('pk_token', t); },
  hapus: function (diam) {
    SS.del('boot_' + this.uid);
    Data.hapusSemua();
    ['pk_token', 'pk_me'].forEach(function (k) { LS.del(k); SS.del(k); });
    this.token = ''; this.me = null; this.boot = null; this.uid = 'anon'; API.token = '';
    Object.keys(HST).forEach(function (k) { if (k.indexOf('admin/') === 0) delete HST[k]; });
    if (!diam) $('#isiAdmin').innerHTML = '';
  },
  berakhir: function (msg) {
    if (!this.token) return;
    this.hapus();
    tutupModal();
    toast(msg || 'Sesi berakhir. Silakan masuk kembali.', true);
    location.hash = '#/masuk';
  },
  bootTersimpan: function () { return SS.json('boot_' + this.uid); },
  terapkanBoot: function (b) {
    if (!b) return;
    var berubah = !this.boot || hashData(b) !== hashData(this.boot);
    this.boot = b;
    if (b.me) { this.me = b.me; }
    SS.set('boot_' + this.uid, JSON.stringify(b));
    if (berubah) Shell.gambarAdmin();
  },
  punya: function (peran) { return this.me && peran.indexOf(this.me.role) > -1; }
};

/* ===================== ROUTER INSTAN ===================== */
var Halaman = {}, HST = {};          // HST: state filter per halaman (bertahan saat pindah menu)
function hst(id, awal) { if (!HST[id]) HST[id] = awal || {}; return HST[id]; }

var Router = {
  seq: 0, kini: null,
  daftar: function (id, def) { Halaman[id] = def; },
  parse: function () {
    var h = location.hash.replace(/^#\/?/, ''), bag = h.split('?'), jalur = bag[0].split('/').filter(Boolean);
    var id = jalur[0] || 'beranda';
    if (id === 'admin') id = 'admin/' + (jalur[1] || 'dashboard');
    var q = {};
    new URLSearchParams(bag[1] || '').forEach(function (v, k) { q[k] = v; });
    return { id: id, q: q };
  },
  /** Daftar baca halaman. Halaman admin selalu menyertakan auth.boot (ikut dalam 1 batch). */
  muatHalaman: function (def, q) {
    var d = def.muat ? def.muat(q || {}) : [];
    return def.area === 'admin' ? [['auth.boot', {}]].concat(d) : d;
  },
  tampilkan: function (o) {
    o = o || {};
    var self = this, r = this.parse(), def = Halaman[r.id];
    if (!def) { location.replace('#/'); return; }
    if (def.area === 'admin' && !Sesi.token) { location.replace('#/masuk'); return; }
    if (r.id === 'masuk' && Sesi.token) { location.replace('#/admin/dashboard'); return; }
    Shell.pakai(def.area, r.id);
    var seq = ++this.seq, wadah = def.area === 'admin' ? $('#isiAdmin') : $('#isi');
    this.kini = { id: r.id, q: r.q, def: def, wadah: wadah };
    var el = document.createElement('div'), nanti = [];
    if (!o.diam) el.className = 'isi-hal';
    var ctx = {
      el: el, q: r.q, id: r.id, nanti: function (fn) { nanti.push(fn); },
      basi: function () { return seq !== self.seq; },
      on: function (jenis, sel, fn) { el.addEventListener(jenis, function (ev) { var t = ev.target.closest && ev.target.closest(sel); if (t && el.contains(t)) fn(ev, t); }); },
      data: function () {                                            // semua data halaman → 1 batch
        return Promise.all(self.muatHalaman(def, r.q).map(function (x) { return Q(x[0], x[1]); })).then(function (h) {
          if (def.area === 'admin') { Sesi.terapkanBoot(h[0]); return h.slice(1); }
          return h;
        });
      }
    };
    if (def.area === 'admin' && def.peran && Sesi.me && def.peran.indexOf(Sesi.me.role) === -1) {
      wadah.innerHTML = kosong('Peran Anda tidak memiliki akses ke halaman ini.', 'shield-lock');
      return;
    }
    var kerangkaT = o.diam ? null : setTimeout(function () { if (seq === self.seq) wadah.innerHTML = kerangka(def.kerangka); }, 90);
    if (o.ulang) wadah.classList.add('memuat-ulang');
    if (!o.diam && !o.ulang) window.scrollTo(0, 0);
    Promise.resolve().then(function () { return def.render(ctx); }).then(function () {
      clearTimeout(kerangkaT);
      if (ctx.basi()) return;
      var gulir = window.scrollY;
      wadah.classList.remove('memuat-ulang');
      wadah.replaceChildren(el);
      if (o.diam || o.ulang) window.scrollTo(0, gulir);
      document.title = (def.judul ? (typeof def.judul === 'function' ? def.judul() : def.judul) + ' · ' : '') + ((Shell.cfg && Shell.cfg.nama_sekolah) || 'SD Negeri Pondok Kelor');
      nanti.forEach(function (f) { try { f(); } catch (e) { console.error(e); } });
    }).catch(function (e) {
      clearTimeout(kerangkaT);
      if (ctx.basi()) return;
      wadah.classList.remove('memuat-ulang');
      if (e && e.code === 'AUTH_REQUIRED') return;
      if (o.diam) return;
      console.error(e);
      wadah.innerHTML = '<div class="wadah bagian"><div class="kartu teks-tengah">' + ik('wifi-off', 'ikon-besar') + '<p class="mt-1">' + esc(e.message || e) +
        '</p><button class="btn btn-marun" data-aksi="ulangi">Coba lagi</button></div></div>';
    });
  },
  segarkanDiam: tunda(function () {
    var k = Router.kini;
    if (!k) return;
    var aktif = document.activeElement;
    if ($('#modal').open || (aktif && /INPUT|TEXTAREA|SELECT/.test(aktif.tagName) && k.wadah.contains(aktif))) { Router.segarkanDiam(); return; }
    Router.tampilkan({ diam: true });
  }, 120),
  muatUlang: function () { this.tampilkan({ ulang: true }); }
};
function kerangka(jenis) {
  if (jenis === 'publik') return '<div class="wadah bagian"><div class="kerangka" style="height:180px"></div><div class="grid g-3 mt-2"><div class="kerangka"></div><div class="kerangka"></div><div class="kerangka"></div></div></div>';
  if (jenis === 'tabel') return '<div class="kerangka" style="height:60px"></div><div class="kerangka mt-2" style="height:340px"></div>';
  return '<div class="grid g-4"><div class="kerangka"></div><div class="kerangka"></div><div class="kerangka"></div><div class="kerangka"></div></div><div class="kerangka mt-2" style="height:260px"></div>';
}

/* Prefetch niat: kursor/jari/fokus mendekati tautan menu → ambil data segera (100–300 ms sebelum klik). */
var niatTerakhir = {};
['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
  document.addEventListener(ev, function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#/"]');
    if (!a) return;
    var h = a.getAttribute('href').slice(2).split('?')[0].split('/').filter(Boolean), id = h[0] || 'beranda';
    if (id === 'admin') { id = 'admin/' + (h[1] || 'dashboard'); if (!Sesi.token) return; }
    var d = Halaman[id];
    if (!d || Date.now() - (niatTerakhir[id] || 0) < 30000) return;
    niatTerakhir[id] = Date.now();
    var daftar = Router.muatHalaman(d, {});
    if (daftar.length) Data.prefetch(daftar, true);
  }, { passive: true });
});

/* ===================== SHELL ===================== */
var MENU_PUBLIK = [['beranda', 'Beranda', '#/'], ['berita', 'Berita', '#/berita'], ['guru', 'Guru & Staf', '#/guru'], ['galeri', 'Galeri', '#/galeri'],
  ['ppdb', 'PPDB Online', '#/ppdb'], ['cek', 'Cek Status', '#/cek'], ['masuk', 'Portal Admin', '#/masuk']];
var Shell = {
  cfg: null, hPublik: 0,
  pakai: function (area, id) {
    $('#situs').classList.toggle('d-none', area === 'admin');
    $('#panel').classList.toggle('d-none', area !== 'admin');
    $('#panel').classList.remove('sisi-buka');
    var href = area === 'admin' ? '#/admin/' + id.split('/')[1] : (id === 'beranda' ? '#/' : '#/' + id);
    $$('.menu a, #menuMobile a, #menuAdmin a, #menuBawah a').forEach(function (a) {
      if (a.getAttribute('href') === href) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if ($('#laci').open) $('#laci').close();
    if (area === 'admin') {
      var m = (Sesi.boot && Sesi.boot.menu || []).filter(function (x) { return 'admin/' + x.id === id; })[0];
      $('#judulAdmin').textContent = m ? m.label : 'Panel Admin';
    }
  },
  /** Identitas sekolah dari pub.boot (dipanggil setiap halaman publik; hanya menggambar bila berubah). */
  gambarPublik: function (d) {
    if (!d) return;
    var h = hashData(d.config);
    if (h === this.hPublik) return;
    this.hPublik = h;
    var c = this.cfg = d.config;
    $$('[data-cfg]').forEach(function (el) { el.textContent = c[el.dataset.cfg] || ''; });
    $$('[data-logo]').forEach(function (el) { el.innerHTML = idDrive(c.logo_url) ? img(c.logo_url, 'Logo ' + c.nama_sekolah, 200) : ik('mortarboard-fill'); });
    var info = [['geo-alt', c.alamat], ['envelope', c.email], ['telephone', c.telepon]].filter(function (x) { return x[1]; });
    $('#topbar').innerHTML = '<div class="flex gap-3">' + info.map(function (x) { return '<span>' + ik(x[0]) + esc(x[1]) + '</span>'; }).join('') + '</div><span>' + ik('clock') + esc(c.jam_layanan) + '</span>';
    $('#kontak').innerHTML = info.concat([['clock', c.jam_layanan], ['patch-check', c.npsn && 'NPSN ' + c.npsn]]).filter(function (x) { return x[1]; })
      .map(function (x) { return '<div class="mb-1">' + ik(x[0]) + esc(x[1]) + '</div>'; }).join('');
    var wa = hp08(c.wa_kontak);
    $$('[data-wa-panitia]').forEach(function (el) {
      var kaki = el.closest('.kaki');
      el.innerHTML = wa ? '<a class="' + (kaki ? '' : 'btn btn-emas') + '" href="https://wa.me/62' + wa.slice(1) + '" target="_blank" rel="noopener">' + ik('whatsapp') + ' Hubungi panitia</a>' : '';
    });
  },
  gambarMenuPublik: function () {
    var a = MENU_PUBLIK.map(function (m) { return '<a href="' + m[2] + '">' + m[1] + '</a>'; });
    $('#menuDesktop').innerHTML = a.slice(0, -1).join('');
    $('#menuMobile').innerHTML = a.join('');
  },
  gambarAdmin: function () {
    var b = Sesi.boot;
    if (!b) return;
    var badge = b.badge || {};
    $('#menuAdmin').innerHTML = b.menu.map(function (m) {
      var n = m.id === 'ppdb' ? badge.ppdb : m.id === 'wa' ? badge.wa : 0;
      return '<a href="#/admin/' + m.id + '">' + ik(m.ikon) + '<span>' + esc(m.label) + '</span>' + (n ? '<span class="jml" title="' + (m.id === 'wa' ? 'Pesan gagal' : 'Menunggu verifikasi') + '">' + n + '</span>' : '') + '</a>';
    }).join('');
    var cepat = { 'Super Admin': ['dashboard', 'ppdb', 'berita', 'wa', 'pengaturan'], 'Panitia PPDB': ['dashboard', 'ppdb', 'wa', 'crm', 'laporan'], 'Operator Berita': ['dashboard', 'berita', 'guru', 'galeri'] }[b.me.role] || ['dashboard'];
    var pendek = { dashboard: 'Beranda', ppdb: 'PPDB', berita: 'Berita', wa: 'Pesan', pengaturan: 'Sistem', guru: 'Guru', galeri: 'Galeri', crm: 'Kontak', laporan: 'Laporan' };
    $('#menuBawah').innerHTML = cepat.filter(function (k) { return b.menu.some(function (m) { return m.id === k; }); }).map(function (k) {
      var m = b.menu.filter(function (x) { return x.id === k; })[0];
      return '<a href="#/admin/' + k + '">' + ik(m.ikon) + pendek[k] + ((k === 'ppdb' && badge.ppdb) || (k === 'wa' && badge.wa) ? '<i class="titik"></i>' : '') + '</a>';
    }).join('');
    $('#infoUser').innerHTML = '<b class="blok potong">' + esc(b.me.nama) + '</b><small>' + esc(b.me.role) + (b.me.darurat ? ' · darurat' : '') + '</small>';
    $('#statusAdmin').textContent = 'T.A. ' + (b.branding.tahun_ajaran || '') + ' · PPDB ' + (b.ppdbStatus === 'Buka' ? 'dibuka' : 'ditutup');
    if (b.branding) $$('#panel [data-logo]').forEach(function (el) { el.innerHTML = idDrive(b.branding.logo_url) ? img(b.branding.logo_url, 'Logo', 200) : ik('mortarboard-fill'); });
    if (Router.kini) Shell.pakai(Router.kini.def.area, Router.kini.id);
  }
};

/* ===================== UI DASAR ===================== */
function toast(pesan, gagal, aksi) {
  var el = document.createElement('div');
  el.className = 'toast' + (gagal ? ' gagal' : '');
  el.setAttribute('role', gagal ? 'alert' : 'status');
  el.innerHTML = '<div class="flex-1">' + esc(pesan) + (aksi ? ' <button class="btn btn-teks btn-kecil" data-toast-aksi>' + esc(aksi.label) + '</button>' : '') + '</div><button aria-label="Tutup">' + ik('x-lg') + '</button>';
  $('#toastArea').append(el);
  var tutup = function () { el.remove(); };
  el.lastElementChild.onclick = tutup;
  if (aksi) $('[data-toast-aksi]', el).onclick = function () { tutup(); aksi.fn(); };
  setTimeout(tutup, aksi ? 15000 : gagal ? 7000 : 3500);
}
function galat(e) { if (e && e.code !== 'AUTH_REQUIRED') toast(e.message || String(e), true); }
function buka(judul, isi, kaki) {
  var m = $('#modal');
  m.onclick = null; $('#modalIsi').onclick = null;               // pengendali khusus modal sebelumnya tidak terbawa
  $('#modalJudul').textContent = judul;
  $('#modalIsi').innerHTML = isi;
  $('#modalKaki').innerHTML = kaki || '';
  if (!m.open) m.showModal();
  $('#modalIsi').scrollTop = 0;
}
function tutupModal() { var m = $('#modal'); if (m.open) m.close(); }
function yakin(judul, pesan, label, aksi, bahaya) {
  buka(judul, '<p class="mb-0">' + esc(pesan) + '</p>', '<button class="btn btn-lembut" data-aksi="tutup-modal">Batal</button><button class="btn ' + (bahaya ? 'btn-bahaya' : 'btn-marun') + '" id="tombolYa">' + esc(label) + '</button>');
  $('#tombolYa').onclick = function () { tutupModal(); aksi(); };
}
function sibuk(t, ya, teks) {
  if (!t) return;
  if (ya) { if (!t.dataset.html) t.dataset.html = t.innerHTML; t.disabled = true; t.innerHTML = ik('hourglass-split') + ' ' + (teks || 'Memproses…'); }
  else { t.disabled = false; if (t.dataset.html) t.innerHTML = t.dataset.html; delete t.dataset.html; }
}
function nilaiForm(f) {
  var o = {};
  $$('input,select,textarea', f).forEach(function (el) {
    if (!el.name || el.type === 'file') return;
    if (el.type === 'checkbox') o[el.name] = el.checked;
    else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; }
    else o[el.name] = el.value.trim();
  });
  return o;
}
function setTema(t) {
  document.documentElement.dataset.theme = t;
  LS.set('pk_tema', t);
  $$('[data-aksi="tema"]').forEach(function (b) { b.innerHTML = ik(t === 'dark' ? 'sun' : 'moon-stars'); });
  $('meta[name="theme-color"]').content = t === 'dark' ? '#1E1A1B' : '#5B0617';
}

/* ---------- Pustaka lokal dimuat hanya saat dibutuhkan (tanpa CDN) ---------- */
var VENDOR = { jspdf: './js/vendor/jspdf.umd.min.js', autotable: './js/vendor/jspdf.plugin.autotable.min.js', pdfjs: './js/vendor/pdf.min.js' };
var termuat = {};
function muatSkrip(nama, src) {
  return termuat[nama] = termuat[nama] || new Promise(function (ok, gagal) {
    var s = document.createElement('script');
    s.src = src || VENDOR[nama];
    s.onload = ok;
    s.onerror = function () { delete termuat[nama]; s.remove(); gagal(new Error('Gagal memuat ' + nama + '. Periksa koneksi.')); };
    document.head.append(s);
  });
}

/* ---------- Berkas: foto besar diperkecil di browser agar unggah cepat ---------- */
function baca64(blob) {
  return new Promise(function (ok, gagal) {
    var r = new FileReader();
    r.onload = function () { ok(String(r.result).split(',')[1]); };
    r.onerror = function () { gagal(new Error('Berkas tidak dapat dibaca.')); };
    r.readAsDataURL(blob);
  });
}
function siapkanBerkas(file, izinkan) {
  izinkan = izinkan || /\.(jpe?g|png|pdf)$/i;
  if (!file) return Promise.resolve(null);
  if (!izinkan.test(file.name)) return Promise.reject(new Error('Format "' + file.name + '" tidak didukung.'));
  var perkecil = /^image\/(jpeg|png)$/.test(file.type) && file.size > 600 * 1024;
  var langkah = perkecil ? new Promise(function (ok) {
    var url = URL.createObjectURL(file), im = new Image();
    im.onload = function () {
      var k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      var x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob(function (b) { ok(b && b.size < file.size ? { blob: b, nama: file.name.replace(/\.\w+$/, '') + '.jpg' } : { blob: file, nama: file.name }); }, 'image/jpeg', 0.82);
    };
    im.onerror = function () { URL.revokeObjectURL(url); ok({ blob: file, nama: file.name }); };
    im.src = url;
  }) : Promise.resolve({ blob: file, nama: file.name });
  return langkah.then(function (h) {
    if (h.blob.size > 2 * 1024 * 1024) throw new Error('"' + file.name + '" lebih dari 2 MB.');
    return baca64(h.blob).then(function (d) { return { nama: h.nama, data: d }; });
  });
}
function unduhBlob(blob, nama) {
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nama;
  document.body.append(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}
function keBlob(b64, mime) { var s = atob(b64), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Blob([u], { type: mime }); }

/** Pratinjau berkas publik di modal (tanpa tab baru). */
function pratinjauDrive(url, judul, pdf) {
  var id = idDrive(url);
  buka(judul, pdf ? '<iframe class="pratinjau" src="' + DRIVE + '/file/d/' + id + '/preview" title="' + esc(judul) + '"></iframe>'
    : '<img class="pratinjau-img" src="' + gambar(url, 1600) + '" alt="' + esc(judul) + '" referrerpolicy="no-referrer">',
    '<a class="btn btn-marun" href="' + DRIVE + '/uc?export=download&id=' + id + '" target="_blank" rel="noopener">' + ik('download') + ' Unduh</a>');
}

/* ===================== PWA: pasang & pembaruan ===================== */
var Pasang = {
  evt: null,
  ios: /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream,
  mandiri: function () { return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; },
  init: function () {
    var self = this;
    window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); self.evt = e; self.tampil(true); });
    window.addEventListener('appinstalled', function () { self.evt = null; self.tampil(false); toast('Aplikasi terpasang di perangkat ini.'); });
    if (this.ios && !this.mandiri()) this.tampil(true);
    $$('[data-aksi="pasang"]').forEach(function (b) { b.innerHTML = ik('download'); });
  },
  tampil: function (ya) { $$('[data-aksi="pasang"]').forEach(function (b) { b.classList.toggle('d-none', !ya); }); },
  klik: function () {
    var self = this;
    if (this.evt) {
      this.evt.prompt();
      this.evt.userChoice.then(function (r) { if (r.outcome === 'accepted') self.tampil(false); self.evt = null; });
    } else if (this.ios) {
      buka('Pasang di iPhone / iPad', '<ol class="mb-0"><li>Buka website ini di <b>Safari</b>.</li><li>Ketuk tombol <b>Bagikan</b> ' + ik('box-arrow-up') + ' di bawah layar.</li><li>Pilih <b>Tambah ke Layar Utama</b>, lalu <b>Tambah</b>.</li></ol>');
    } else {
      buka('Pasang aplikasi', '<p class="mb-0">Buka menu browser (⋮) lalu pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.</p>');
    }
  }
};
function daftarSW() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  navigator.serviceWorker.register('./sw.js').then(function (reg) {
    reg.addEventListener('updatefound', function () {
      var sw = reg.installing;
      if (!sw) return;
      sw.addEventListener('statechange', function () {
        if (sw.state === 'installed' && navigator.serviceWorker.controller) {
          toast('Versi baru website tersedia.', false, { label: 'Muat ulang', fn: function () { sw.postMessage('SKIP_WAITING'); } });
        }
      });
    });
  }).catch(function (e) { console.warn('Service worker gagal:', e); });
  var dimuat = false;
  navigator.serviceWorker.addEventListener('controllerchange', function () { if (!dimuat) { dimuat = true; location.reload(); } });
}

/* ===================== AKSI TERPUSAT ===================== */
var AKSI = {
  tema: function () { setTema(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); if (Router.kini && Router.kini.def.area === 'admin') Router.tampilkan({ diam: true }); },
  lewati: function (el, ev) { ev.preventDefault(); $('#utama').focus(); },
  'menu-hp': function () { $('#laci').showModal(); },
  'tutup-laci': function () { $('#laci').close(); },
  'tutup-modal': tutupModal,
  'buka-sisi': function () { $('#panel').classList.add('sisi-buka'); },
  'tutup-sisi': function () { $('#panel').classList.remove('sisi-buka'); },
  pasang: function () { Pasang.klik(); },
  ulangi: function () { Router.muatUlang(); },
  keluar: function () { Sesi.hapus(); toast('Anda telah keluar.'); location.hash = '#/masuk'; },
  segarkan: function (el) {                                        // tombol Segarkan: lewati cache server (_fresh)
    var k = Router.kini;
    if (!k) return;
    el.disabled = true;
    var daftar = Router.muatHalaman(k.def, k.q);
    Promise.all(daftar.map(function (x) { var p = Object.assign({}, x[1], { _fresh: true }); return API.panggil(x[0], p).then(function (d) { Data.isi(x[0], x[1], d); }); }))
      .then(function () { Router.tampilkan({ diam: true }); toast('Data diperbarui.'); }, galat)
      .then(function () { el.disabled = false; });
  }
};
document.addEventListener('click', function (ev) {
  var el = ev.target.closest('[data-aksi]');
  if (!el || !AKSI[el.dataset.aksi]) return;
  if (el.tagName === 'A' && el.dataset.aksi !== 'lewati') ev.preventDefault();
  AKSI[el.dataset.aksi](el, ev);
});
$('#modal') && $('#modal').addEventListener('click', function (ev) { if (ev.target === this) tutupModal(); });   // klik latar menutup
document.addEventListener('click', function (ev) { var l = $('#laci'); if (ev.target === l) l.close(); });

/* ===================== POLLING ADAPTIF (admin) ===================== */
var aktifTerakhir = Date.now();
['pointerdown', 'keydown', 'scroll'].forEach(function (e) { document.addEventListener(e, function () { aktifTerakhir = Date.now(); }, { passive: true }); });
function jadwalCek() {
  var diam = Date.now() - aktifTerakhir > 120000;
  setTimeout(function () {
    if (Sesi.token && !document.hidden && Router.kini && Router.kini.def.area === 'admin') Q('auth.boot', {}, { ttl: 0 }).catch(function () { });
    jadwalCek();
  }, diam ? 180000 : 60000);
}

/* ===================== MULAI ===================== */
function mulai() {
  $$('[data-ik]').forEach(function (el) { el.insertAdjacentHTML('afterbegin', ik(el.dataset.ik) + (el.textContent.trim() ? ' ' : '')); });
  setTema(LS.get('pk_tema') === 'dark' ? 'dark' : 'light');
  Shell.gambarMenuPublik();
  Sesi.muat();
  Data.pulihkan();
  if (Sesi.token) {
    var b = Sesi.bootTersimpan();
    if (b) Sesi.terapkanBoot(b);                                   // F5: kerangka panel tampil tanpa menunggu server
  }
  var pub = Data.c[Data.kunci('pub.boot', {})];
  if (pub) Shell.gambarPublik(pub.d);
  if (!apiSiap()) toast('Alamat API belum diisi. Buka js/config.js dan isi GAS_API_URL dengan URL /exec Apps Script.', true);
  window.addEventListener('hashchange', function () { Router.tampilkan(); });
  Router.tampilkan();
  API.hangatkan(Sesi.token ? 'admin' : 'publik');
  Pasang.init();
  daftarSW();
  jadwalCek();
  // Prefetch saat idle: data publik (pengunjung) atau 4 menu teratas milik peran (admin).
  setTimeout(function () {
    if (!Sesi.token) Data.prefetch([['pub.boot', {}]]);
    else if (Sesi.boot) Data.prefetch(Sesi.boot.menu.slice(0, 4).reduce(function (a, m) { var d = Halaman['admin/' + m.id]; return d && d.muat ? a.concat(d.muat({})) : a; }, []));
  }, 1500);
}
document.addEventListener('DOMContentLoaded', mulai);
