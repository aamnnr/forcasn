// Mengambil formasi dari sumber data halaman daftar formasi SSCASN, menyaring,
// memvalidasi, lalu menulis public/data/formasi.json dan riwayat.json.
// Jalankan: node scripts/ambil-data.ts
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { gabungTahapan, type Tahap } from "../src/jadwal.ts";

const API = "https://api-rekrutmen.bkn.go.id/portal/api";
const EVENT = "Seleksi CASN Nasional 2026";
const PRODI = "S-1 TEKNIK KOMPUTER";
const DIR = new URL("../public/data/", import.meta.url);

type Mentah = {
  instansi: string;
  nama_event: string;
  nama_jabatan: string;
  // prefix JF = jabatan fungsional, JP = jabatan pelaksana
  jabatan_kode?: string | null;
  jenis_formasi: string;
  nama_pendidikan: string | null;
  lokasi_formasi: string;
  jumlah: number;
  usia_min: number | null;
  usia_max: number | null;
  jobdesc: string | null;
  penghasilan_min: number | null;
  penghasilan_max: number | null;
  persyaratan: { nama: string }[] | null;
};

const bersih = (s: string | null) =>
  (s ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

const daftarProdi = (s: string | null) =>
  (s ?? "").split("|").map((p) => p.trim().toUpperCase().replace(/\s+/g, " "));

// Daftar event menentukan id yang dipakai endpoint formasi: /spf/{event_id}.
// Endpoint lama /spf tanpa id sudah tidak tersedia (HTTP 404).
async function ambilEventId(): Promise<string> {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(`${API}/event`, { signal: AbortSignal.timeout(60_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const isi = (await res.json()) as {
        error?: boolean;
        data?: { event_id?: string; nama_event?: string }[];
      };
      if (isi?.error !== false || !Array.isArray(isi.data)) {
        throw new Error("Bentuk respons daftar event tidak dikenali");
      }
      const cocok = isi.data.find(
        (e) => e.nama_event?.trim().toLowerCase() === EVENT.toLowerCase(),
      );
      if (!cocok?.event_id) {
        const tersedia = isi.data.map((e) => e.nama_event).filter(Boolean).join("; ");
        throw new Error(`Event "${EVENT}" tidak ada. Tersedia: ${tersedia || "-"}`);
      }
      return cocok.event_id;
    } catch (e) {
      const sebab = e instanceof Error ? `${e.message} ${(e.cause as Error)?.message ?? ""}` : String(e);
      console.error(`Daftar event percobaan ${i} gagal: ${sebab.trim()}`);
      if (i >= 3) throw e;
      await new Promise((r) => setTimeout(r, i * 10_000));
    }
  }
}

async function ambil(sumber: string, percobaan = 3): Promise<Mentah[]> {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(sumber, { signal: AbortSignal.timeout(60_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const isi = await res.json();
      if (isi?.error !== false || !Array.isArray(isi.data)) {
        throw new Error("Bentuk respons tidak dikenali");
      }
      return isi.data;
    } catch (e) {
      const sebab = e instanceof Error ? `${e.message} ${(e.cause as Error)?.message ?? ""}` : String(e);
      console.error(`Percobaan ${i} gagal: ${sebab.trim()}`);
      if (i >= percobaan) throw e;
      await new Promise((r) => setTimeout(r, i * 10_000));
    }
  }
}

async function bacaJson<T>(nama: string, cadangan: T): Promise<T> {
  try {
    return JSON.parse(await readFile(new URL(nama, DIR), "utf8"));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return cadangan;
    throw e;
  }
}

const eventId = await ambilEventId();
const SUMBER = `${API}/spf/${encodeURIComponent(eventId)}`;
const semua = await ambil(SUMBER);
const nasional = semua.filter((r) => r.nama_event?.trim().toLowerCase() === EVENT.toLowerCase());
if (nasional.length === 0) throw new Error(`Tidak ada data untuk "${EVENT}"; data lama dipertahankan.`);

const instansi = new Map<string, { instansi: string; totalKursi: number }>();
for (const r of nasional) {
  const o = instansi.get(r.instansi) ?? { instansi: r.instansi, totalKursi: 0 };
  o.totalKursi += r.jumlah;
  instansi.set(r.instansi, o);
}

const formasi = nasional
  .filter((r) => daftarProdi(r.nama_pendidikan).includes(PRODI))
  .map((r) => ({
    kunci: [r.instansi, r.nama_jabatan, r.jenis_formasi, r.lokasi_formasi].join(" | "),
    instansi: r.instansi,
    jabatan: r.nama_jabatan,
    kodeJabatan: r.jabatan_kode ?? undefined,
    jenis: r.jenis_formasi,
    penempatan: r.lokasi_formasi,
    jumlah: r.jumlah,
    gajiMin: r.penghasilan_min,
    gajiMax: r.penghasilan_max,
    usiaMin: r.usia_min,
    usiaMax: r.usia_max,
    uraian: bersih(r.jobdesc),
    pendidikan: daftarProdi(r.nama_pendidikan).filter(Boolean).sort(),
    // diurutkan: server kadang menukar urutan, dan itu bukan perubahan syarat
    dokumen: (r.persyaratan ?? []).map((p) => bersih(p.nama)).sort(),
  }))
  .sort((a, b) => a.kunci.localeCompare(b.kunci, "id"));

if (formasi.length === 0) throw new Error(`Tidak ada formasi ${PRODI}; data lama dipertahankan.`);
if (formasi.some((f) => !f.instansi || !f.jabatan || !Number.isInteger(f.jumlah))) {
  throw new Error("Ada baris tanpa instansi, jabatan, atau jumlah; data lama dipertahankan.");
}

type Formasi = (typeof formasi)[number];
const lama = await bacaJson<{ formasi: Formasi[] } | null>("formasi.json", null);
if (lama && formasi.length < lama.formasi.length / 2 && !process.argv.includes("--paksa")) {
  throw new Error(
    `Jumlah baris turun dari ${lama.formasi.length} ke ${formasi.length}. Cek manual, lalu jalankan dengan --paksa.`,
  );
}

const perubahan: string[] = [];
if (lama) {
  const sebelum = new Map(lama.formasi.map((f) => [f.kunci, f]));
  for (const f of formasi) {
    const s = sebelum.get(f.kunci);
    if (!s) perubahan.push(`Baru: ${f.kunci} (${f.jumlah} kursi)`);
    else {
      if (s.jumlah !== f.jumlah) perubahan.push(`Kursi ${s.jumlah} menjadi ${f.jumlah}: ${f.kunci}`);
      if (s.gajiMin !== f.gajiMin || s.gajiMax !== f.gajiMax) perubahan.push(`Penghasilan berubah: ${f.kunci}`);
      if (JSON.stringify([...s.dokumen].sort()) !== JSON.stringify(f.dokumen)) perubahan.push(`Dokumen syarat berubah: ${f.kunci}`);
      // data lama belum menyimpan pendidikan, jadi hanya dibandingkan bila sudah ada
      if (s.pendidikan && JSON.stringify(s.pendidikan) !== JSON.stringify(f.pendidikan)) perubahan.push(`Pendidikan yang diterima berubah: ${f.kunci}`);
      sebelum.delete(f.kunci);
    }
  }
  for (const f of sebelum.values()) perubahan.push(`Dihapus: ${f.kunci} (${f.jumlah} kursi)`);
}

const sekarang = new Date().toISOString();
const riwayat = await bacaJson<{ waktu: string; perubahan: string[] }[]>("riwayat.json", []);
if (perubahan.length > 0) riwayat.unshift({ waktu: sekarang, perubahan });

await mkdir(DIR, { recursive: true });
const tulis = (nama: string, isi: unknown) =>
  writeFile(new URL(nama, DIR), JSON.stringify(isi, null, 2) + "\n");
await tulis("formasi.json", {
  dicekPada: sekarang,
  sumber: SUMBER,
  event: EVENT,
  prodi: PRODI,
  instansi: [...instansi.values()].sort((a, b) => a.instansi.localeCompare(b.instansi, "id")),
  formasi,
});
await tulis("riwayat.json", riwayat.slice(0, 60));

const kursi = formasi.reduce((n, f) => n + f.jumlah, 0);
console.log(
  `OK: ${semua.length} baris diambil, ${formasi.length} cocok (${kursi} kursi), ${instansi.size} instansi, ${perubahan.length} perubahan.`,
);

// Timeline dari data tahapan SSCASN. Sebagian tahap tidak diberi nama di sana, sedangkan halaman
// SSCASN menampilkan nama sendiri. Karena itu nama yang sudah ada dipertahankan bila tanggalnya sama,
// dan tahap tanpa nama yang tidak dikenal dilewati. Gagal di sini tidak menggagalkan update formasi.
try {
  const res = await fetch(`${API}/tahapan`, { signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const isi = (await res.json()) as {
    data?: { event_nama: string; rekrutmen_tahapan: { nama: string | null; urutan: number; tanggal_mulai: string; tanggal_akhir: string }[] }[];
  };
  const lamaTimeline = await bacaJson<{ tahapan: Tahap[] }>("timeline.json", { tahapan: [] });
  const tahapan = gabungTahapan(
    isi.data?.find((e) => e.event_nama?.trim().toLowerCase() === EVENT.toLowerCase())?.rekrutmen_tahapan ?? [],
    lamaTimeline.tahapan,
  );
  // jangan menimpa dengan daftar yang jauh lebih pendek dari yang sudah ada
  if (tahapan.length >= Math.max(5, lamaTimeline.tahapan.length - 2)) {
    await tulis("timeline.json", { event: EVENT, sumber: "data tahapan SSCASN", diambil: sekarang.slice(0, 10), tahapan });
    console.log(`Timeline diperbarui: ${tahapan.length} tahap.`);
  } else {
    console.log(`Timeline: data tahapan hanya ${tahapan.length} tahap bernama, memakai isian yang ada.`);
  }
} catch (e) {
  console.warn(`Timeline tidak diperbarui: ${(e as Error).message}`);
}
