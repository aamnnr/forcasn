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

const jarakHari = (dari: string, ke: string) => Math.round((Date.parse(ke) - Date.parse(dari)) / 86_400_000);

/** Keterangan sisa waktu di bawah label status. */
export function keteranganTahap(t: Tahap, hari: string): string {
  const s = statusTahap(t, hari);
  if (s === "selesai") return `berakhir ${jarakHari(t.akhir, hari)} hari lalu`;
  if (s === "nanti") return `mulai ${jarakHari(hari, t.mulai)} hari lagi`;
  const sisa = jarakHari(hari, t.akhir);
  return sisa === 0 ? "hari terakhir" : `sisa ${sisa} hari`;
}

export type TahapSumber = { nama: string | null; urutan: number; tanggal_mulai: string; tanggal_akhir: string };

/** Menggabungkan tahapan dari SSCASN dengan nama yang sudah ada, dicocokkan lewat tanggal. */
export function gabungTahapan(sumber: TahapSumber[], ada: Tahap[]): Tahap[] {
  const namaAda = new Map(ada.map((t) => [`${t.mulai}|${t.akhir}`, t.nama]));
  return [...sumber]
    .sort((a, b) => a.urutan - b.urutan)
    .flatMap((t) => {
      const mulai = t.tanggal_mulai?.slice(0, 10);
      const akhir = t.tanggal_akhir?.slice(0, 10);
      const nama = namaAda.get(`${mulai}|${akhir}`) ?? t.nama?.replace(/\s+/g, " ").trim();
      return nama && mulai && akhir ? [{ nama, mulai, akhir }] : [];
    });
}
