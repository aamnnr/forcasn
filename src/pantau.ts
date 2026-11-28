// Logika pemantauan file pengumuman, murni tanpa jaringan.

export type StatusBerkas = "sama" | "berubah" | "gagal" | "tanpa-pembanding";

export type Pemantauan = {
  dicekPada: string;
  instansi: Record<string, { status: StatusBerkas; berkas: { judul: string; url: string; status: StatusBerkas; alasan?: string }[] }>;
};

/** `sidikDibaca` adalah sidik file saat ringkasan syarat dibuat; `sidikKini` kosong bila file gagal diambil. */
export function statusBerkas(sidikDibaca: string | undefined, sidikKini: string | undefined): StatusBerkas {
  if (!sidikKini) return "gagal";
  if (!sidikDibaca) return "tanpa-pembanding";
  return sidikDibaca === sidikKini ? "sama" : "berubah";
}

/** Status instansi mengikuti file yang paling perlu perhatian. */
export function gabungStatus(daftar: StatusBerkas[]): StatusBerkas {
  for (const s of ["berubah", "gagal", "tanpa-pembanding"] as const) if (daftar.includes(s)) return s;
  return daftar.length ? "sama" : "tanpa-pembanding";
}

export const TEKS_PANTAU: Record<StatusBerkas, string> = {
  sama: "File pengumuman belum berubah",
  berubah: "Pengumuman berubah, ringkasan syarat perlu dicek ulang",
  gagal: "Tidak bisa dicek otomatis",
  "tanpa-pembanding": "Belum ada file pembanding",
};
