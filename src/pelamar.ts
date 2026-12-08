// Rekap pelamar per instansi dari publikasi BKN. Angka ini per instansi, bukan per formasi.

export type Pelamar = {
  /** waktu rilis angka menurut BKN, ISO dengan zona waktu */
  periode: string;
  /** kapan angka ini disalin ke repo */
  dibacaPada: string;
  sumber: string;
  tautan: { judul: string; url: string }[];
  total: { pelamar: number; submit: number };
  catatan: string;
  instansi: Record<string, { pelamar: number; submit: number }>;
  /** instansi yang membuka formasi tetapi belum masuk rilis BKN; sengaja tanpa angka */
  belumDirilis?: string[];
};

/** Pelamar per kursi. undefined bila angkanya tidak masuk akal atau kursi kosong. */
export function keketatan(pelamar: number, kursi: number): number | undefined {
  return Number.isFinite(pelamar) && pelamar >= 0 && Number.isFinite(kursi) && kursi > 0 ? pelamar / kursi : undefined;
}

export type Tingkat = "sangat" | "ketat" | "sedang" | "longgar" | "lengang";

/** Batas bawah tiap tingkat, dihitung dari pelamar per kursi. */
export const BATAS_TINGKAT = { sangat: 30, ketat: 10, sedang: 3, longgar: 1 } as const;

export const TEKS_TINGKAT: Record<Tingkat, string> = {
  sangat: "Sangat ketat",
  ketat: "Ketat",
  sedang: "Sedang",
  longgar: "Longgar",
  lengang: "Pelamar < kursi",
};

/**
 * Tingkat keketatan. Ambangnya kasar dan hanya untuk membaca urutan,
 * bukan peluang lulus: pelamar bisa memilih satu formasi saja.
 */
export function tingkatKeketatan(rasio: number): Tingkat {
  if (rasio >= BATAS_TINGKAT.sangat) return "sangat";
  if (rasio >= BATAS_TINGKAT.ketat) return "ketat";
  if (rasio >= BATAS_TINGKAT.sedang) return "sedang";
  if (rasio >= BATAS_TINGKAT.longgar) return "longgar";
  return "lengang";
}

/** "1 : 81,7" untuk satu kursi yang diperebutkan banyak pelamar; di bawah 1 dibalik. */
export const teksKeketatan = (rasio: number) =>
  rasio >= 1
    ? `1 : ${rasio.toLocaleString("id-ID", { maximumFractionDigits: rasio < 10 ? 1 : 0 })}`
    : `${rasio.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} pelamar/kursi`;
