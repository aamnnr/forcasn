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
mengambil data dan memantau berkas pengumuman, lalu menyimpannya ke repo bila lolos validasi.
Bila pengambilan gagal, job `update` merah dan data terakhir dipertahankan.

Pada `push` biasa (perubahan kode atau data manual), job `update` tidak mengambil data maupun
memantau pengumuman — hanya job `deploy` yang berjalan. Ini mencegah runner GitHub yang diblokir
situs instansi menimpa hasil pemantauan yang sudah diperiksa dari mesin lokal. Pengambilan data
tetap berjalan pada jadwal harian dan saat workflow dijalankan manual.

## Hosting

GitHub Pages. Job `deploy` menerbitkan situs setiap kali workflow berjalan.
Sekali saja di GitHub: **Settings → Pages → Source: GitHub Actions** (repo publik).

## Isi data

| File | Asal | Diperbarui |
|---|---|---|
| `public/data/formasi.json` | Sumber data halaman daftar formasi SSCASN | Otomatis |
| `public/data/riwayat.json` | Selisih antar-pengambilan | Otomatis |
| `public/data/syarat.json` | Ringkasan pengumuman instansi, termasuk jenis SKB | **Manual** |
| `public/data/tukin.json` | Perpres tukin dan kelas jabatan tiap instansi | **Manual** |
| `public/data/pelamar.json` | Rekap pelamar per instansi dari publikasi BKN | **Manual** (snapshot) |
| `public/data/pengumuman.json` | Apakah file pengumuman berubah sejak diringkas | Otomatis |
| `public/data/timeline.json` | Jadwal di halaman utama SSCASN | Manual, otomatis bila data tahapan SSCASN memuatnya |

Bila ada instansi baru atau pengumuman direvisi, perbarui `syarat.json`, termasuk `pantau[].sidik` (SHA-256 file yang dibaca). Pakai `"belumLengkap": true` bila pengumumannya belum bisa dibaca; instansi itu tetap ditandai di halaman dan tidak pernah dinyatakan memenuhi. `skb` berlaku untuk seluruh formasi instansi; bila pengumuman membedakan sebagian formasi (misalnya hanya penempatan tertentu), tambahkan `skbFormasi` berisi `cocok` (`penempatan`, `jabatan`, atau `jenis` dicocokkan sebagai potongan teks tanpa membedakan huruf besar-kecil), `label`, lalu `jenis`, `komponen`, dan `catatan` seperti `skb`. Halaman memakai varian itu untuk formasi yang cocok.

`tukin.json` diisi hanya dari Perpres/Peraturan tukin atau dokumen kelas jabatan resmi. Simpan nominal PNS 100%; halaman menghitung CPNS 80%. Nama jabatan tidak perlu persis sama dengan SSCASN — pencocokan mengabaikan huruf besar dan spasi. Pakai `status: "terverifikasi"` bila kelas jabatan disebut dokumen instansi itu sendiri, dan `"perkiraan"` bila kelas diambil dari dokumen resmi instansi lain. Jangan menambahkan tukin ke `gajiMin`/`gajiMax`: keduanya adalah penghasilan SSCASN yang sudah mencakup tunjangan. Formasi yang kelas jabatannya belum dipetakan menampilkan `—`; tidak ada angka yang ditebak. `status` tingkat instansi (`lengkap`/`sebagian`) hanya menandai cakupan: `lengkap` berarti semua formasi instansi itu sudah dipetakan dan kelas jabatannya terverifikasi.

`pelamar.json` hanya memuat angka pelamar dan submit **per instansi** dari publikasi BKN (infografis `@bkngoidofficial`). BKN belum merilis angka per jabatan/formasi, jadi jangan mengarang angka per formasi dan jangan memakai rekap ini untuk mengisi `rasio` per formasi. `periode` adalah waktu rilis BKN, `dibacaPada` waktu penyalinan. Kursi pembagi diambil dari total `formasi.json` semua jurusan, sehingga rasio yang ditampilkan hanya menggambarkan tingkat instansi. Instansi yang sudah membuka formasi tetapi belum masuk rilis BKN dicatat di `belumDirilis` tanpa angka; instansi itu tidak dihitung dalam total maupun rasio. Perbarui snapshot saat BKN merilis rekap baru; angka lama tetap disimpan beserta tanggalnya.

Profil pengunjung hanya disimpan di `localStorage` browser masing-masing. Begitu juga jumlah pelamar dan formasi yang diberi bintang
(`bintang-cpns`): tidak ikut ke server dan tidak berpindah antar browser atau perangkat.
