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

Hubungkan repo ini ke hosting statis, mis. Cloudflare Pages:
perintah build `npm run build`, folder keluaran `dist`, variabel `NODE_VERSION=24`.
Setiap commit data baru akan menerbitkan ulang situs.

## Isi data

| File | Asal | Diperbarui |
|---|---|---|
| `public/data/formasi.json` | Sumber data halaman daftar formasi SSCASN | Otomatis |
| `public/data/riwayat.json` | Selisih antar-pengambilan | Otomatis |
| `public/data/syarat.json` | Ringkasan pengumuman instansi | **Manual** |

Bila ada instansi baru atau pengumuman direvisi, perbarui `syarat.json`.
Profil pengunjung hanya disimpan di `localStorage` browser masing-masing.
