import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { cakupan, jenisJabatan, jenisSkb, jenjangJabatan, nilai, PROFIL_KOSONG, rapikanProdi, rasio, skbUntuk, teksRasio, type Formasi, type Syarat } from "../src/cocok.ts";

const baca = (n: string) => JSON.parse(readFileSync(new URL(`../public/data/${n}`, import.meta.url), "utf8"));
const syarat: Record<string, Syarat> = baca("syarat.json").instansi;
// salinan tetap, supaya perubahan data harian tidak menggagalkan tes dan penerbitan
const formasi: Formasi[] = JSON.parse(readFileSync(new URL("./contoh-formasi.json", import.meta.url), "utf8")).formasi;

const HARI = "2026-11-28";
// Profil contoh
const contoh = {
  ...PROFIL_KOSONG,
  ipk: "3,20",
  akreditasiPT: "2",
  akreditasiProdi: "2",
  tanggalLahir: "2001-05-10",
  toefl: "500",
};

const cari = (instansi: string, jenis = "UMUM") => {
  const f = formasi.find((x) => x.instansi === instansi && x.jenis === jenis);
  assert.ok(f, `tidak ada formasi ${instansi} ${jenis}`);
  return f;
};
const status = (instansi: string, ubah = {}, jenis = "UMUM") =>
  nilai(cari(instansi, jenis), { ...contoh, ...ubah }, syarat[instansi], HARI).status;

test("setiap instansi di data punya ringkasan syarat", () => {
  for (const f of formasi) assert.ok(syarat[f.instansi], f.instansi);
});

test("profil kosong diminta mengisi dulu", () => {
  const f = cari("Kementerian Hukum");
  assert.equal(nilai(f, PROFIL_KOSONG, syarat[f.instansi], HARI).status, "belum");
});

test("batas IPK berbeda antarinstansi", () => {
  assert.equal(status("Kementerian Hukum", { ipk: "2.80" }), "memenuhi");
  assert.equal(status("Badan Pemeriksa Keuangan", { ipk: "2.80" }), "tidak");
});

test("Kejaksaan: TOEFL, akreditasi, dan tinggi", () => {
  assert.equal(status("Kejaksaan Republik Indonesia"), "cek");
  assert.equal(status("Kejaksaan Republik Indonesia", { toefl: "440" }), "tidak");
  assert.equal(status("Kejaksaan Republik Indonesia", { akreditasiProdi: "1" }), "tidak");
  assert.equal(status("Kejaksaan Republik Indonesia", { jenisKelamin: "L", tinggi: "158" }), "tidak");
});

test("jalur khusus tertutup tanpa kriterianya", () => {
  assert.equal(status("Kementerian Hukum", {}, "LULUSAN TERBAIK"), "tidak");
  assert.equal(status("Kementerian Hukum", {}, "PUTRA/PUTRI PAPUA"), "tidak");
  assert.equal(status("Kementerian Hukum", {}, "PENYANDANG DISABILITAS"), "tidak");
  assert.equal(
    status("Kementerian Hukum", { cumlaude: true, akreditasiPT: "3", akreditasiProdi: "3" }, "LULUSAN TERBAIK"),
    "memenuhi",
  );
});

test("batas usia 35 tahun tepat", () => {
  assert.equal(status("Kementerian Hukum", { tanggalLahir: "1991-11-28" }), "memenuhi");
  assert.equal(status("Kementerian Hukum", { tanggalLahir: "1991-11-27" }), "tidak");
});

test("rasio keketatan hanya dari angka pelamar yang valid", () => {
  assert.equal(rasio("250", 10), 25);
  for (const buruk of [undefined, "", "0", "-5", "2,5", "abc"]) assert.equal(rasio(buruk, 10), undefined, String(buruk));
  assert.equal(teksRasio(25), "1 : 25");
  assert.equal(teksRasio(2.54), "1 : 2,5");
});

test("cakupan pendidikan", () => {
  assert.equal(cakupan(undefined), undefined);
  assert.equal(cakupan([]), undefined);
  assert.deepEqual(cakupan(["a"]), { jumlah: 1, kelompok: "khusus", teks: "Khusus Teknik Komputer" });
  assert.equal(cakupan(["a", "b"])?.kelompok, "sedikit");
  assert.equal(cakupan(Array(6).fill("a"))?.kelompok, "banyak");
  assert.equal(rapikanProdi("D-IV TEKNIK KOMPUTER DAN INFORMATIKA"), "D-IV Teknik Komputer dan Informatika");
});

test("jenis jabatan dari kode SSCASN dan cadangan nama", () => {
  assert.equal(jenisJabatan("JF0010504", "Pranata Komputer Ahli Pertama"), "fungsional");
  assert.equal(jenisJabatan("JP4291044", "PENELAAH TEKNIS KEBIJAKAN"), "pelaksana");
  // kode kosong: nama dipakai sebagai cadangan
  assert.equal(jenisJabatan(undefined, "Auditor Ahli Pertama"), "fungsional");
  assert.equal(jenisJabatan(undefined, "PENATA KELOLA SISTEM DAN TEKNOLOGI INFORMASI"), "pelaksana");
  assert.equal(jenisJabatan(undefined, "Nama Jabatan Baru"), "lainnya");
  assert.equal(jenjangJabatan("Pranata Komputer Ahli Pertama"), "Ahli Pertama");
  assert.equal(jenjangJabatan("PENELAAH TEKNIS KEBIJAKAN"), undefined);
});

test("jenis SKB tiap instansi, dan bobot komponennya genap 100", () => {
  assert.equal(jenisSkb(syarat["Kementerian Hukum"]), "cat");
  assert.equal(jenisSkb(syarat["Badan Pemeriksa Keuangan"]), "campuran");
  assert.equal(jenisSkb(syarat["Badan Pengawasan Keuangan dan Pembangunan"]), "campuran");
  assert.equal(jenisSkb(undefined), "belum");
  for (const [nama, s] of Object.entries(syarat)) {
    // bila instansi tidak menyebut bobot, jumlahnya tidak bisa diperiksa
    if (!s.skb?.jenis || s.skb.komponen.some((k) => k.bobot === null && !k.gugur)) continue;
    assert.equal(s.skb.komponen.reduce((n, k) => n + (k.bobot ?? 0), 0), 100, nama);
  }
});

test("SKB bisa berbeda per formasi dalam satu instansi", () => {
  const kdt = syarat["Kementerian Pendidikan Tinggi, Sains, dan Teknologi"];
  assert.equal(jenisSkb(kdt), "cat");
  const dasar: Formasi = {
    kunci: "contoh",
    instansi: "Kementerian Pendidikan Tinggi, Sains, dan Teknologi",
    jabatan: "PENELAAH TEKNIS KEBIJAKAN",
    jenis: "UMUM",
    penempatan: "SMA Unggul Garuda Belitung Timur, Provinsi Kepulauan Bangka Belitung",
    jumlah: 1,
    gajiMin: null,
    gajiMax: null,
    usiaMin: null,
    usiaMax: null,
    uraian: "",
    dokumen: [],
  };
  assert.equal(jenisSkb(kdt, dasar), "campuran");
  assert.equal(skbUntuk(kdt, dasar)?.komponen.length, 3);
  const biasa = { ...dasar, penempatan: "Universitas Syiah Kuala" };
  assert.equal(jenisSkb(kdt, biasa), "cat");
  assert.equal(skbUntuk(kdt, biasa)?.komponen.length, 1);
  // formasi tanpa varian tetap mengikuti SKB instansi
  assert.equal(jenisSkb(syarat["Badan Pusat Statistik"], { ...biasa, instansi: "Badan Pusat Statistik" }), "cat");
});

test("ringkasan yang belum lengkap tidak pernah dinyatakan memenuhi", () => {
  const f = { ...cari("Kementerian Hukum"), instansi: "Kepolisian Negara" };
  assert.equal(nilai(f, contoh, syarat["Kepolisian Negara"], HARI).status, "cek");
});

test("Kemlu mensyaratkan TOEFL 475", () => {
  const f = { ...cari("Kementerian Hukum"), instansi: "Kementerian Luar Negeri" };
  assert.equal(nilai(f, { ...contoh, toefl: "470" }, syarat[f.instansi], HARI).status, "tidak");
});

test("batas IPK cum laude bisa berbeda dari jalur umum", () => {
  const terbaik = { cumlaude: true, akreditasiPT: "3", akreditasiProdi: "3" };
  const kdb = "Kementerian Kependudukan Dan Pembangunan Keluarga/Badan Kependudukan Dan Keluarga Berencana Nasional";
  const f = { ...cari("Kementerian Hukum", "LULUSAN TERBAIK"), instansi: kdb };
  assert.equal(nilai(f, { ...contoh, ...terbaik, ipk: "3,40" }, syarat[kdb], HARI).status, "tidak");
  assert.equal(nilai(f, { ...contoh, ...terbaik, ipk: "3,60" }, syarat[kdb], HARI).status, "cek");
  const kj = { ...cari("Kementerian Hukum", "LULUSAN TERBAIK"), instansi: "Kejaksaan Republik Indonesia" };
  const hasil = nilai(kj, { ...contoh, ...terbaik, ipk: "2,00" }, syarat[kj.instansi], HARI);
  assert.ok(!hasil.alasan.some((a) => a.startsWith("IPK")), hasil.alasan.join("; "));
});
