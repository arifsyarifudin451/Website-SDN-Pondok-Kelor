# Website SD Negeri Pondok Kelor (frontend)

Frontend statis untuk GitHub Pages. Backend: Google Apps Script (REST API).

- Satu-satunya pengaturan: `js/config.js` → `GAS_API_URL` (URL `/exec`).
- Tanpa framework & tanpa CDN. Font (Inter, Playfair Display — OFL), ikon (Bootstrap Icons — MIT), jsPDF & pdf.js (lisensi masing-masing) disertakan lokal.
- PWA: `manifest.json` + `sw.js` (API Apps Script tidak pernah di-cache).
- Rilis baru: naikkan `?v=` di `index.html` dan `VERSI` di `sw.js`.
