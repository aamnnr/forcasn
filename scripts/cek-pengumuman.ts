// Membandingkan file pengumuman instansi dengan sidik saat ringkasan syarat dibuat, lalu menulis
// public/data/pengumuman.json. Tidak mengubah ringkasan: itu dibaca ulang oleh orang.
// Setelah ringkasan diperbarui, ganti "sidik" file terkait di syarat.json.
// Sertifikat TLS tetap diperiksa; situs yang sertifikatnya bermasalah dicatat sebagai gagal.
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { rootCertificates, setDefaultCACertificates } from "node:tls";
import { gabungStatus, statusBerkas, type Pemantauan } from "../src/pantau.ts";

const DIR = new URL("../public/data/", import.meta.url);
type Berkas = { judul: string; url: string; sidik?: string };

// Sebagian situs instansi memblokir permintaan tanpa User-Agent peramban.
const PERAMBAN = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "application/pdf,*/*",
};

// casn.kemendikdasmen.go.id tidak mengirim sertifikat antara DigiCert, sehingga rantai TLS
// gagal diverifikasi. Sertifikat antara publik itu ditambahkan sebagai CA tambahan; sertifikat
// situs tetap diverifikasi terhadap rantai tersebut.
const antara = await readFile(new URL("./sertifikat/digicert-global-g2.pem", import.meta.url), "utf8");
if (typeof setDefaultCACertificates === "function") setDefaultCACertificates([...rootCertificates, antara]);

const syarat = JSON.parse(await readFile(new URL("syarat.json", DIR), "utf8")) as {
  instansi: Record<string, { pantau?: Berkas[] }>;
};

async function sidik(url: string): Promise<{ sidik?: string; alasan?: string }> {
  try {
    const res = await fetch(url, { headers: PERAMBAN, signal: AbortSignal.timeout(60_000) });
    if (!res.ok) return { alasan: `HTTP ${res.status}` };
    const isi = Buffer.from(await res.arrayBuffer());
    // halaman galat sering dikirim dengan status 200; hanya PDF sungguhan yang dibandingkan
    if (isi.subarray(0, 4).toString() !== "%PDF") return { alasan: "balasan bukan file PDF" };
    return { sidik: createHash("sha256").update(isi).digest("hex") };
  } catch (e) {
    const sebab = (e as Error).cause as { code?: string } | undefined;
    return { alasan: sebab?.code ?? (e as Error).message };
  }
}

const hasil: Pemantauan = { dicekPada: new Date().toISOString(), instansi: {} };
for (const [nama, s] of Object.entries(syarat.instansi)) {
  const berkas = [];
  for (const b of s.pantau ?? []) {
    const kini = await sidik(b.url);
    const status = statusBerkas(b.sidik, kini.sidik);
    berkas.push({ judul: b.judul, url: b.url, status, ...(kini.alasan ? { alasan: kini.alasan } : {}) });
    console.log(`${nama}: ${status}${kini.alasan ? ` (${kini.alasan})` : ""}`);
  }
  if (berkas.length) hasil.instansi[nama] = { status: gabungStatus(berkas.map((b) => b.status)), berkas };
}
await writeFile(new URL("pengumuman.json", DIR), JSON.stringify(hasil, null, 2) + "\n");
