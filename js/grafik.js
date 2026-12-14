/* grafik.js — grafik SVG buatan sendiri (tanpa pustaka). Setiap nilai juga tertulis sebagai angka. */
'use strict';
var WARNA = ['#7A1F2B', '#C9A227', '#E58A93', '#8C7B7D', '#0E8A55', '#3B6EA8'];
var Grafik = {
  /** Batang vertikal (atau horizontal bila o.horizontal). */
  batang: function (label, nilai, o) {
    o = o || {};
    var maks = Math.max.apply(null, nilai.concat([1])), n = label.length;
    if (!n) return kosong('Belum ada data.', 'bar-chart');
    if (o.horizontal) {
      var tinggiBaris = 34, W = 560, kiri = 170, H = n * tinggiBaris + 8;
      return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.aria || '') + '">' + label.map(function (l, i) {
        var w = Math.max(2, (W - kiri - 50) * nilai[i] / maks), y = i * tinggiBaris + 6;
        var lp = l.length > 26 ? l.slice(0, 25) + '…' : l;
        return '<text x="' + (kiri - 8) + '" y="' + (y + 17) + '" text-anchor="end"><title>' + esc(l) + '</title>' + esc(lp) + '</text>' +
          '<rect x="' + kiri + '" y="' + (y + 4) + '" width="' + w + '" height="20" rx="5" fill="' + (o.warna || WARNA[0]) + '"></rect>' +
          '<text x="' + (kiri + w + 6) + '" y="' + (y + 18) + '" style="fill:var(--teks);font-weight:700">' + nilai[i] + '</text>';
      }).join('') + '</svg>';
    }
    var W2 = 420, H2 = 220, bawah = 30, atas = 22, lebar = (W2 - 20) / n, bw = Math.min(56, lebar * 0.6);
    return '<svg viewBox="0 0 ' + W2 + ' ' + H2 + '" role="img" aria-label="' + esc(o.aria || '') + '">' +
      '<line x1="10" x2="' + (W2 - 10) + '" y1="' + (H2 - bawah) + '" y2="' + (H2 - bawah) + '" stroke="var(--garis)"></line>' +
      label.map(function (l, i) {
        var h = (H2 - bawah - atas) * nilai[i] / maks, x = 10 + i * lebar + (lebar - bw) / 2, y = H2 - bawah - h;
        return '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + Math.max(h, 1) + '" rx="6" fill="' + (o.warnaPer ? WARNA[i % WARNA.length] : (o.warna || WARNA[0])) + '"></rect>' +
          '<text x="' + (x + bw / 2) + '" y="' + (y - 6) + '" text-anchor="middle" style="fill:var(--teks);font-weight:700">' + nilai[i] + '</text>' +
          '<text x="' + (x + bw / 2) + '" y="' + (H2 - 10) + '" text-anchor="middle">' + esc(l) + '</text>';
      }).join('') + '</svg>';
  },
  donat: function (label, nilai, o) {
    o = o || {};
    var total = nilai.reduce(function (a, b) { return a + b; }, 0);
    if (!total) return kosong('Belum ada data.', 'pie-chart');
    var R = 70, r = 44, cx = 90, cy = 90, sudut = -Math.PI / 2, jalur = '';
    nilai.forEach(function (v, i) {
      if (!v) return;
      var a = v / total * Math.PI * 2, a2 = sudut + a, besar = a > Math.PI ? 1 : 0;
      if (v === total) {
        jalur += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (R + r) / 2 + '" fill="none" stroke="' + WARNA[i % WARNA.length] + '" stroke-width="' + (R - r) + '"></circle>';
      } else {
        var p = function (rad, s) { return [cx + rad * Math.cos(s), cy + rad * Math.sin(s)].map(function (x) { return x.toFixed(2); }).join(' '); };
        jalur += '<path d="M' + p(R, sudut) + ' A' + R + ' ' + R + ' 0 ' + besar + ' 1 ' + p(R, a2) + ' L' + p(r, a2) + ' A' + r + ' ' + r + ' 0 ' + besar + ' 0 ' + p(r, sudut) + 'Z" fill="' + WARNA[i % WARNA.length] + '"></path>';
      }
      sudut = a2;
    });
    return '<div class="flex tengah-v gap-3 wrap"><svg viewBox="0 0 180 180" style="max-width:180px" role="img" aria-label="' + esc(o.aria || label.map(function (l, i) { return l + ' ' + nilai[i]; }).join(', ')) + '">' + jalur +
      '<text x="90" y="88" text-anchor="middle" style="fill:var(--aksen);font:700 26px \'Playfair Display\',serif">' + total + '</text><text x="90" y="106" text-anchor="middle">TOTAL</text></svg>' +
      '<div class="legenda kolom" style="flex-direction:column">' + label.map(function (l, i) {
        return '<span><i style="background:' + WARNA[i % WARNA.length] + '"></i>' + esc(l) + ': <b>' + nilai[i] + '</b> (' + Math.round(nilai[i] / total * 100) + '%)</span>';
      }).join('') + '</div></div>';
  },
  garis: function (label, nilai, o) {
    o = o || {};
    if (!label.length) return kosong('Belum ada data.', 'graph-up');
    var W = 560, H = 220, kiri = 28, bawah = 30, atas = 20, maks = Math.max.apply(null, nilai.concat([1])), n = label.length;
    var x = function (i) { return kiri + (n === 1 ? (W - kiri) / 2 : i * (W - kiri - 16) / (n - 1)); }, y = function (v) { return H - bawah - (H - bawah - atas) * v / maks; };
    var titik = nilai.map(function (v, i) { return x(i).toFixed(1) + ',' + y(v).toFixed(1); }).join(' ');
    var setiap = Math.ceil(n / 7);
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.aria || '') + '">' +
      (maks <= 2 ? [0, 1] : [0, .5, 1]).map(function (f) { var yy = y(maks * f); return '<line x1="' + kiri + '" x2="' + W + '" y1="' + yy + '" y2="' + yy + '" stroke="var(--garis)" stroke-dasharray="3 4"></line><text x="' + (kiri - 6) + '" y="' + (yy + 4) + '" text-anchor="end">' + Math.round(maks * f) + '</text>'; }).join('') +
      '<polygon points="' + x(0) + ',' + (H - bawah) + ' ' + titik + ' ' + x(n - 1) + ',' + (H - bawah) + '" fill="rgba(122,31,43,.14)"></polygon>' +
      '<polyline points="' + titik + '" fill="none" stroke="' + WARNA[0] + '" stroke-width="2.5" stroke-linejoin="round"></polyline>' +
      nilai.map(function (v, i) { return '<circle cx="' + x(i) + '" cy="' + y(v) + '" r="3.5" fill="' + WARNA[1] + '"><title>' + esc(label[i]) + ': ' + v + '</title></circle>' + (i % setiap === 0 || i === n - 1 ? '<text x="' + x(i) + '" y="' + (H - 10) + '" text-anchor="middle">' + esc(label[i]) + '</text>' : ''); }).join('') +
      '</svg>';
  },
  kotak: function (judul, svg, kanan) {
    return '<div class="kartu h-100"><div class="flex antara tengah-v mb-1"><h2 class="h5 mb-0">' + esc(judul) + '</h2>' + (kanan || '') + '</div><div class="grafik">' + svg + '</div></div>';
  }
};
