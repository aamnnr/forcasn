// Mengurai catatan perubahan yang ditulis scripts/ambil-data.ts. Murni, tanpa DOM.

export type Riwayat = { waktu: string; perubahan: string[] }[];

export type JenisPerubahan = "baru" | "dihapus" | "kursi" | "gaji" | "syarat" | "pendidikan" | "lain";

export const NAMA_PERUBAHAN: Record<JenisPerubahan, string> = {
  baru: "formasi baru",
  dihapus: "dihapus",
  kursi: "kursi",
  gaji: "gaji",
  syarat: "syarat",
  pendidikan: "pendidikan",
  lain: "lainnya",
};

const POLA: [JenisPerubahan, RegExp, (m: RegExpMatchArray) => { aksi: string; kunci: string }][] = [
  ["baru", /^Baru: (.+) \((\d+) kursi\)$/, (m) => ({ aksi: `Formasi baru, ${m[2]} kursi`, kunci: m[1] })],
  ["dihapus", /^Dihapus: (.+) \((\d+) kursi\)$/, (m) => ({ aksi: `Dihapus, sebelumnya ${m[2]} kursi`, kunci: m[1] })],
  ["kursi", /^Kursi (\d+) menjadi (\d+): (.+)$/, (m) => ({ aksi: `Kursi ${m[1]} menjadi ${m[2]}`, kunci: m[3] })],
  ["gaji", /^Penghasilan berubah: (.+)$/, (m) => ({ aksi: "Penghasilan berubah", kunci: m[1] })],
  ["syarat", /^Dokumen syarat berubah: (.+)$/, (m) => ({ aksi: "Dokumen syarat berubah", kunci: m[1] })],
  ["pendidikan", /^Pendidikan yang diterima berubah: (.+)$/, (m) => ({ aksi: "Pendidikan yang diterima berubah", kunci: m[1] })],
];

export type Perubahan = { jenis: JenisPerubahan; aksi: string; kunci: string | null };

export function urai(teks: string): Perubahan {
  for (const [jenis, pola, ambil] of POLA) {
    const m = teks.match(pola);
    if (m) return { jenis, ...ambil(m) };
  }
  return { jenis: "lain", aksi: teks, kunci: null };
}

const judul = (s: string) => s.toLowerCase().replace(/(^|[\s/])\w/g, (c) => c.toUpperCase());

/**
 * Sebagian instansi (mis. Polri) menulis penempatan bertingkat, "INSTANSI | SATKER | BAGIAN".
 * Tingkat pertama hanya mengulang nama instansi, jadi dibuang.
 */
export function rapikanLokasi(lokasi: string): string {
  const bagian = lokasi.split(" | ");
  return (bagian.length > 1 ? bagian.slice(1) : bagian).join(" › ");
}

/** "instansi | jabatan | jenis | lokasi" menjadi nama pendek tanpa pengulangan nama instansi. */
export function namaPendek(kunci: string, singkatan: (instansi: string) => string): string {
  const [instansi, jabatan, jenis, ...sisa] = kunci.split(" | ");
  const lokasi = sisa.join(" | "); // lokasi boleh memuat pemisah yang sama
  if (!lokasi) return kunci;
  const tempat = lokasi === instansi ? "" : rapikanLokasi(lokasi).replace(`${instansi} - `, "");
  return [singkatan(instansi), jabatan, jenis === "UMUM" ? "" : judul(jenis), tempat].filter(Boolean).join(" · ");
}

/** "2 kursi · 1 syarat" */
export function ringkasan(perubahan: Perubahan[]): string {
  const hitung = new Map<JenisPerubahan, number>();
  for (const p of perubahan) hitung.set(p.jenis, (hitung.get(p.jenis) ?? 0) + 1);
  return (Object.keys(NAMA_PERUBAHAN) as JenisPerubahan[])
    .filter((j) => hitung.has(j))
    .map((j) => `${hitung.get(j)} ${NAMA_PERUBAHAN[j]}`)
    .join(" · ");
}

/** Formasi yang ditambahkan atau berubah dalam sekian hari terakhir (yang dihapus tidak ikut). */
export function kunciBaruBerubah(riwayat: Riwayat, kini: number, hari = 7): Map<string, "baru" | "berubah"> {
  const batas = kini - hari * 86_400_000;
  const hasil = new Map<string, "baru" | "berubah">();
  for (const r of riwayat) {
    if (Date.parse(r.waktu) < batas) continue;
    for (const p of r.perubahan.map(urai)) {
      if (!p.kunci || p.jenis === "dihapus") continue;
      // formasi yang baru ditambahkan tetap disebut baru walau sesudahnya direvisi
      if (p.jenis === "baru") hasil.set(p.kunci, "baru");
      else if (!hasil.has(p.kunci)) hasil.set(p.kunci, "berubah");
    }
  }
  return hasil;
}
