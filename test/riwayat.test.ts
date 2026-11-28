import assert from "node:assert/strict";
import { test } from "node:test";
import { kunciBaruBerubah, namaPendek, rapikanLokasi, ringkasan, urai } from "../src/riwayat.ts";

const KUNCI = "Kementerian Hukum | Pranata Komputer Ahli Pertama | UMUM | Kementerian Hukum - Unit Utama";
const singkat = (i: string) => (i === "Kementerian Hukum" ? "Kemenkum" : i);

test("setiap bentuk catatan dari script terurai", () => {
  const contoh: [string, string][] = [
    [`Baru: ${KUNCI} (12 kursi)`, "baru"],
    [`Dihapus: ${KUNCI} (12 kursi)`, "dihapus"],
    [`Kursi 106 menjadi 120: ${KUNCI}`, "kursi"],
    [`Penghasilan berubah: ${KUNCI}`, "gaji"],
    [`Dokumen syarat berubah: ${KUNCI}`, "syarat"],
    [`Pendidikan yang diterima berubah: ${KUNCI}`, "pendidikan"],
  ];
  for (const [teks, jenis] of contoh) {
    const p = urai(teks);
    assert.equal(p.jenis, jenis, teks);
    assert.equal(p.kunci, KUNCI, teks);
  }
  assert.deepEqual(urai("teks tak dikenal"), { jenis: "lain", aksi: "teks tak dikenal", kunci: null });
});

test("nama pendek tidak mengulang nama instansi", () => {
  assert.equal(namaPendek(KUNCI, singkat), "Kemenkum · Pranata Komputer Ahli Pertama · Unit Utama");
  assert.equal(namaPendek("A | Auditor | PUTRA/PUTRI PAPUA | A", singkat), "A · Auditor · Putra/Putri Papua");
  assert.equal(namaPendek("Polri | Prakom | UMUM | KEPOLISIAN | POLDA ACEH | BIDTIK", singkat), "Polri · Prakom · POLDA ACEH › BIDTIK");
  assert.equal(rapikanLokasi("Regional Jawa"), "Regional Jawa");
});

test("ringkasan per tanggal", () => {
  const p = [`Kursi 1 menjadi 2: ${KUNCI}`, `Kursi 3 menjadi 4: ${KUNCI}`, `Dokumen syarat berubah: ${KUNCI}`].map(urai);
  assert.equal(ringkasan(p), "2 kursi · 1 syarat");
});

test("penanda baru berubah hanya 7 hari dan tidak untuk yang dihapus", () => {
  const kini = Date.parse("2026-12-10T00:00:00Z");
  const riwayat = [
    { waktu: "2026-12-08T00:00:00Z", perubahan: [`Kursi 1 menjadi 2: ${KUNCI}`, "Dihapus: x | y | UMUM | z (1 kursi)"] },
    { waktu: "2026-11-20T00:00:00Z", perubahan: ["Penghasilan berubah: lama | j | UMUM | l"] },
  ];
  assert.deepEqual([...kunciBaruBerubah(riwayat, kini)], [[KUNCI, "berubah"]]);
  const ditambah = [{ waktu: "2026-12-09T00:00:00Z", perubahan: [`Penghasilan berubah: ${KUNCI}`] }, { waktu: "2026-12-08T00:00:00Z", perubahan: [`Baru: ${KUNCI} (1 kursi)`] }];
  assert.equal(kunciBaruBerubah(ditambah, kini).get(KUNCI), "baru");
});
