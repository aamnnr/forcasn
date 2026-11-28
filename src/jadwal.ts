// Logika jadwal, murni tanpa DOM. Tanggal berbentuk YYYY-MM-DD (WIB).
export type Tahap = { nama: string; mulai: string; akhir: string };
export type Timeline = { event: string; sumber: string; diambil: string; tahapan: Tahap[] };
export type StatusTahap = "selesai" | "berlangsung" | "nanti";

export const statusTahap = (t: Tahap, hari: string): StatusTahap =>
  hari > t.akhir ? "selesai" : hari >= t.mulai ? "berlangsung" : "nanti";

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const pecah = (s: string) => {
  const [tahun, bulan, hari] = s.split("-").map(Number);
  return { tahun, bulan: BULAN[bulan - 1], hari };
};

/** "27 Nov – 21 Des 2026", tahun ditulis dua kali hanya bila berbeda. */
export function rentang(t: Tahap): string {
  const a = pecah(t.mulai);
  const b = pecah(t.akhir);
  const akhir = `${b.hari} ${b.bulan} ${b.tahun}`;
  if (t.mulai === t.akhir) return akhir;
  if (a.tahun !== b.tahun) return `${a.hari} ${a.bulan} ${a.tahun} – ${akhir}`;
  if (a.bulan !== b.bulan) return `${a.hari} ${a.bulan} – ${akhir}`;
  return `${a.hari} – ${akhir}`;
}
