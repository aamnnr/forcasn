// Penilaian kecocokan profil terhadap satu formasi. Murni, tanpa akses DOM.
import { syaratDariDokumen } from "./dokumen.ts";
import type { StatusBerkas } from "./pantau.ts";

export type Formasi = {
  kunci: string;
  instansi: string;
  jabatan: string;
  /** kode SSCASN: JF = jabatan fungsional, JP = jabatan pelaksana */
  kodeJabatan?: string;
  jenis: string;
  penempatan: string;
  jumlah: number;
  gajiMin: number | null;
  gajiMax: number | null;
  usiaMin: number | null;
  usiaMax: number | null;
  uraian: string;
  dokumen: string[];
  pendidikan?: string[];
};

export type Syarat = {
  singkatan: string;
  /** terbaik: batas untuk jalur cum laude; bila kosong memakai batas umum */
  ipkMin: { umum: number; khusus: number; terbaik?: number };
  akreditasiMin: number;
  toeflPbtMin?: number;
  tinggiMin?: { L: number; P: number };
  cekManual: string[];
  ringkasan: Record<string, string>;
  skb?: Skb;
  /** varian SKB yang hanya berlaku untuk sebagian formasi, mis. penempatan tertentu */
  skbFormasi?: SkbKhusus[];
  /** pengumumannya belum bisa dibaca; isinya baru sebagian */
  belumLengkap?: boolean;
  /** diisi dari pengumuman.json saat halaman dimuat */
  statusBerkas?: StatusBerkas;
  tautan: { judul: string; url: string }[];
};

/** Isian disimpan sebagai teks seperti di formulir; kosong berarti belum diisi. */
export type Profil = {
  ipk: string;
  akreditasiPT: string; // "" | "1" (C/Baik) | "2" (B/Baik Sekali) | "3" (A/Unggul)
  akreditasiProdi: string;
  tanggalLahir: string; // YYYY-MM-DD
  toefl: string;
  jenisKelamin: string; // "" | "L" | "P"
  tinggi: string;
  cumlaude: boolean;
  papua: boolean;
  disabilitas: boolean;
};

export const PROFIL_KOSONG: Profil = {
  ipk: "",
  akreditasiPT: "",
  akreditasiProdi: "",
  tanggalLahir: "",
  toefl: "",
  jenisKelamin: "",
  tinggi: "",
  cumlaude: false,
  papua: false,
  disabilitas: false,
};

export type Status = "memenuhi" | "cek" | "tidak" | "belum";
export type Hasil = { status: Status; alasan: string[] };

const angka = (s: string) => {
  const n = Number(s.replace(",", "."));
  return s.trim() !== "" && Number.isFinite(n) ? n : null;
};

/** Tanggal (YYYY-MM-DD) ditambah sekian tahun, tetap sebagai teks yang bisa dibandingkan. */
const tambahTahun = (tgl: string, tahun: number) => `${Number(tgl.slice(0, 4)) + tahun}${tgl.slice(4)}`;

export function nilai(f: Formasi, p: Profil, s: Syarat | undefined, hariIni: string): Hasil {
  const tolak: string[] = [];
  const kurang: string[] = [];
  const cek: string[] = [];
  const jenis = f.jenis.toUpperCase();
  const lulusanTerbaik = jenis.includes("LULUSAN TERBAIK") || jenis.includes("CUMLAUDE");
  const papua = jenis.includes("PAPUA");
  const disabilitas = jenis.includes("DISABILITAS");

  if (papua && !p.papua) tolak.push("Khusus putra/putri Papua");
  if (disabilitas && !p.disabilitas) tolak.push("Khusus penyandang disabilitas");
  if (lulusanTerbaik && !p.cumlaude) tolak.push("Khusus lulusan berpredikat cum laude");

  const pt = angka(p.akreditasiPT);
  const prodi = angka(p.akreditasiProdi);
  const akreditasiMin = lulusanTerbaik ? 3 : papua ? 1 : (s?.akreditasiMin ?? 1);
  if (akreditasiMin > 1) {
    if (pt === null || prodi === null) kurang.push("akreditasi PT dan prodi");
    else if (pt < akreditasiMin || prodi < akreditasiMin) {
      tolak.push(`Akreditasi PT dan prodi minimal ${akreditasiMin === 3 ? "A/Unggul" : "B/Baik Sekali"}`);
    }
  }

  if (!p.tanggalLahir) kurang.push("tanggal lahir");
  else {
    if (f.usiaMin !== null && tambahTahun(p.tanggalLahir, f.usiaMin) > hariIni) {
      tolak.push(`Usia di bawah ${f.usiaMin} tahun`);
    }
    if (f.usiaMax !== null && tambahTahun(p.tanggalLahir, f.usiaMax) < hariIni) {
      tolak.push(`Usia di atas ${f.usiaMax} tahun`);
    }
  }

  const ipk = angka(p.ipk);
  if (ipk === null) kurang.push("IPK");

  if (!s) {
    cek.push("Syarat instansi ini belum diringkas, baca pengumumannya");
    const diminta = syaratDariDokumen(f.dokumen);
    if (diminta.length) cek.push(`Dokumen khusus yang diminta: ${diminta.join(", ")}`);
  } else {
    const min = papua || disabilitas ? s.ipkMin.khusus : lulusanTerbaik ? (s.ipkMin.terbaik ?? s.ipkMin.umum) : s.ipkMin.umum;
    if (ipk !== null && ipk < min) {
      tolak.push(`IPK minimal ${min.toFixed(2).replace(".", ",")}`);
    }
    if (s.toeflPbtMin) {
      const toefl = angka(p.toefl);
      if (toefl === null) cek.push(`Perlu TOEFL PBT minimal ${s.toeflPbtMin} atau tes setara`);
      else if (toefl < s.toeflPbtMin) tolak.push(`TOEFL PBT minimal ${s.toeflPbtMin}`);
    }
    if (s.tinggiMin) {
      const tinggi = angka(p.tinggi);
      const jk = p.jenisKelamin as "L" | "P" | "";
      if (tinggi === null || jk === "") cek.push(`Tinggi minimal ${s.tinggiMin.L} cm pria / ${s.tinggiMin.P} cm wanita`);
      else if (tinggi < s.tinggiMin[jk]) tolak.push(`Tinggi minimal ${s.tinggiMin[jk]} cm`);
    }
    cek.push(...s.cekManual);
    if (s.belumLengkap) cek.push("Pengumuman resminya belum terbaca: IPK, akreditasi, dan SKB belum dipastikan");
  }

  if (tolak.length) return { status: "tidak", alasan: tolak };
  if (kurang.length) return { status: "belum", alasan: [`Isi ${kurang.join(", ")} di profil`] };
  if (cek.length) return { status: "cek", alasan: cek };
  return { status: "memenuhi", alasan: ["IPK, usia, dan akreditasi sesuai syarat yang diringkas"] };
}

/**
 * Pelamar per kursi. undefined bila jumlah pelamar belum diisi atau tidak masuk akal.
 * Ini gambaran tingkat persaingan, bukan peluang lulus seseorang.
 */
export function rasio(pelamar: string | undefined, kursi: number): number | undefined {
  const n = Number(pelamar ?? "");
  return Number.isInteger(n) && n > 0 && kursi > 0 ? n / kursi : undefined;
}

export const teksRasio = (r: number) => `1 : ${r.toLocaleString("id-ID", { maximumFractionDigits: r < 10 ? 1 : 0 })}`;

export type Cakupan = "khusus" | "sedikit" | "banyak";

export const CAKUPAN: Record<Cakupan, string> = {
  khusus: "Hanya Teknik Komputer",
  sedikit: "2–5 prodi",
  banyak: "Lebih dari 5 prodi",
};

/**
 * Seberapa luas pendidikan yang diterima formasi. Makin banyak prodi, kandidatnya cenderung
 * lebih banyak, tetapi ini bukan jumlah pelamar.
 */
export function cakupan(pendidikan: string[] | undefined): { jumlah: number; kelompok: Cakupan; teks: string } | undefined {
  const jumlah = pendidikan?.length ?? 0;
  if (jumlah === 0) return undefined;
  const kelompok: Cakupan = jumlah === 1 ? "khusus" : jumlah <= 5 ? "sedikit" : "banyak";
  return { jumlah, kelompok, teks: jumlah === 1 ? "Khusus Teknik Komputer" : `${jumlah} prodi diterima` };
}

/** "D-IV TEKNIK KOMPUTER" menjadi "D-IV Teknik Komputer": jenjang tetap kapital. */
export const rapikanProdi = (s: string) =>
  s
    .split(" ")
    .map((kata, i) => (i === 0 ? kata : kata.charAt(0) + kata.slice(1).toLowerCase()))
    .join(" ")
    .replace(/ Dan /g, " dan ");

export type JenisJabatan = "fungsional" | "pelaksana" | "lainnya";

export const JENIS_JABATAN: Record<JenisJabatan, string> = {
  fungsional: "Fungsional",
  pelaksana: "Pelaksana",
  lainnya: "Jenis belum diketahui",
};

const JENJANG = /\b(Ahli Pertama|Ahli Muda|Ahli Madya|Ahli Utama|Terampil|Mahir|Penyelia)\b/i;

/**
 * Jenis jabatan dari kode SSCASN: prefix JF = fungsional, JP = pelaksana.
 * Bila kode kosong, nama dipakai sebagai cadangan. Nama yang tidak bisa dipastikan
 * dibiarkan "lainnya" daripada ditebak.
 */
export function jenisJabatan(kode: string | undefined, nama = ""): JenisJabatan {
  const k = (kode ?? "").trim().toUpperCase();
  if (k.startsWith("JF")) return "fungsional";
  if (k.startsWith("JP")) return "pelaksana";
  const n = nama.trim();
  if (JENJANG.test(n)) return "fungsional";
  // jabatan pelaksana di SSCASN ditulis seluruhnya kapital tanpa jenjang
  if (/[A-Z]/.test(n) && n === n.toUpperCase()) return "pelaksana";
  return "lainnya";
}

/** "Pranata Komputer Ahli Pertama" menjadi "Ahli Pertama"; kosong bila tidak berjenjang. */
export const jenjangJabatan = (nama: string) => nama.match(JENJANG)?.[1];

export type Skb = {
  jenis: "cat" | "campuran" | null;
  bobotAkhir?: number;
  komponen: { nama: string; bobot: number | null; gugur?: boolean; ket?: string }[];
  catatan?: string;
};

/**
 * Varian SKB untuk sebagian formasi dalam satu instansi. Contoh: instansi memakai
 * full CAT, tetapi formasi di penempatan tertentu menambah psikotes dan wawancara.
 * Kriteria dicocokkan sebagai potongan teks tanpa membedakan huruf besar-kecil.
 */
export type SkbKhusus = Skb & {
  cocok: { penempatan?: string; jabatan?: string; jenis?: string };
  /** nama singkat penempatan/jabatan untuk ditampilkan di tabel perbandingan */
  label?: string;
};

export type JenisSkb = "cat" | "campuran" | "belum";

export const SKB: Record<JenisSkb, string> = { cat: "Full CAT", campuran: "CAT + non-CAT", belum: "SKB belum diketahui" };

const memuat = (nilai: string, cari?: string) => !cari || nilai.toLowerCase().includes(cari.trim().toLowerCase());

const cocokSkb = (f: Formasi, v: SkbKhusus) =>
  memuat(f.penempatan, v.cocok.penempatan) && memuat(f.jabatan, v.cocok.jabatan) && memuat(f.jenis, v.cocok.jenis);

/** SKB yang berlaku untuk satu formasi: varian khusus lebih dulu, lalu SKB instansi. */
export function skbUntuk(s: Syarat | undefined, f?: Formasi): Skb | undefined {
  if (!f) return s?.skb;
  const varian = s?.skbFormasi?.find((v) => cocokSkb(f, v));
  return varian ? { ...s?.skb, ...varian } : s?.skb;
}

export const jenisSkb = (s: Syarat | undefined, f?: Formasi): JenisSkb => skbUntuk(s, f)?.jenis ?? "belum";
