# Formasi CPNS 2026 untuk S-1 Teknik Komputer

Dashboard statis (Vite, React, TypeScript, Tailwind, TanStack Table). Bukan situs resmi.

## Menjalankan di laptop

```powershell
npm install
```

```powershell
npm run dev
```

Perintah lain: `npm run data` (ambil data terbaru), `npm test`, `npm run build`.

## Update otomatis

`.github/workflows/update-data.yml` berjalan tiap pukul 06.00 WIB (jadwal GitHub bisa terlambat):
mengambil data, lalu menyimpannya ke repo bila lolos validasi.
Bila pengambilan gagal, job `update` merah dan data terakhir dipertahankan.

## Hosting

GitHub Pages. Job `deploy` menerbitkan situs setiap kali workflow berjalan.
Sekali saja di GitHub: **Settings → Pages → Source: GitHub Actions** (repo publik).

## Isi data

| File | Asal | Diperbarui |
|---|---|---|
| `public/data/formasi.json` | Sumber data halaman daftar formasi SSCASN | Otomatis |
| `public/data/riwayat.json` | Selisih antar-pengambilan | Otomatis |
| `public/data/syarat.json` | Ringkasan pengumuman instansi, termasuk jenis SKB | **Manual** |
| `public/data/pengumuman.json` | Apakah file pengumuman berubah sejak diringkas | Otomatis |
| `public/data/timeline.json` | Jadwal di halaman utama SSCASN | Manual, otomatis bila data tahapan SSCASN memuatnya |

Bila ada instansi baru atau pengumuman direvisi, perbarui `syarat.json`, termasuk `pantau[].sidik` (SHA-256 file yang dibaca). Pakai `"belumLengkap": true` bila pengumumannya belum bisa dibaca; instansi itu tetap ditandai di halaman dan tidak pernah dinyatakan memenuhi.
Profil pengunjung hanya disimpan di `localStorage` browser masing-masing.
