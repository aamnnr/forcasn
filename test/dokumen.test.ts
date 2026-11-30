import assert from "node:assert/strict";
import { test } from "node:test";
import { syaratDariDokumen } from "../src/dokumen.ts";

test("mengenali dokumen khusus dari teks yang dipakai SSCASN", () => {
  assert.deepEqual(
    syaratDariDokumen([
      "Sertifikat asli TOEFL iBT, TOEFL PBT (Prediction), IELTS, atau TOEIC yang masih berlaku",
      "Surat Keterangan Dokter yang memuat hasil pengukuran tinggi badan, berat badan, dan BMI",
    ]),
    ["Sertifikat bahasa Inggris", "Surat keterangan dokter", "Ukuran tinggi badan atau BMI"],
  );
  assert.deepEqual(syaratDariDokumen(["SURAT KETERANGAN CATATAN KEPOLISIAN (SKCK) YANG MENYATAKAN"]), ["SKCK"]);
  assert.deepEqual(syaratDariDokumen(["kondisi kesehatan, serta kesediaan tidak mengajukan mutasi."]), ["Pernyataan tidak mengajukan mutasi"]);
});

test("dokumen jalur khusus dan dokumen umum biasa tidak ditandai", () => {
  assert.deepEqual(
    syaratDariDokumen([
      "Surat Keterangan Dokter Rumah Sakit Pemerintah yang menerangkan jenis disabilitas",
      "Surat keterangan dari Kepala Desa bahwa Pelamar asli Papua",
      "Transkrip nilai asli yang memuat IPK",
      "Scan berwarna Surat Lamaran dan Pernyataan",
    ]),
    [],
  );
});

test("pengecualian untuk Papua tidak membuang syarat umum", () => {
  const d = "Sertifikat TOEFL paling rendah 450, dikecualikan bagi pelamar kebutuhan khusus putra/putri Papua";
  assert.deepEqual(syaratDariDokumen([d]), ["Sertifikat bahasa Inggris"]);
});
