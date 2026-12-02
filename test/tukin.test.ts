import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { PERSEN_CPNS, tukinCpns, tukinFormasi, type Tukin } from "../src/tukin.ts";

const data: Tukin = {
  dibacaPada: "2026-12-02",
  catatan: [],
  instansi: {
    "Kementerian Contoh": {
      singkatan: "KC",
      dasarHukum: [{ judul: "Perpres 1/2026", url: "https://example.test/perpres" }],
      tabel: [
        { kelas: 1, nominal: 2_500_000 },
        { kelas: 8, nominal: 4_600_000 },
        { kelas: 9, nominal: 5_000_000 },
        { kelas: 17, nominal: 30_000_000 },
      ],
      formasi: {
        "Pranata Komputer Ahli Pertama": { kelas: 9, status: "terverifikasi", dasar: "Kepmen 1/2026" },
        "Auditor Ahli Pertama": { kelas: 8, nominal: 5_200_000, status: "perkiraan" },
      },
    },
    "Tanpa Tabel": { dasarHukum: [], tabel: [] },
  },
};

test("nominal dari kelas jabatan, dan CPNS 80%", () => {
  const t = tukinFormasi(data, "Kementerian Contoh", "Pranata Komputer Ahli Pertama");
  assert.equal(t.jenis, "nominal");
  if (t.jenis !== "nominal") return;
  assert.equal(t.pns, 5_000_000);
  assert.equal(t.cpns, 4_000_000);
  assert.equal(t.kelas, 9);
  assert.equal(t.status, "terverifikasi");
  assert.equal(t.sumber.length, 1);
});

test("nominal langsung dipakai bila tabel kelas tidak memuatnya", () => {
  const t = tukinFormasi(data, "Kementerian Contoh", "Auditor Ahli Pertama");
  assert.equal(t.jenis, "nominal");
  if (t.jenis !== "nominal") return;
  assert.equal(t.pns, 5_200_000);
  assert.equal(t.status, "perkiraan");
});

test("nama jabatan tidak peka huruf besar dan spasi", () => {
  const t = tukinFormasi(data, "Kementerian Contoh", "  pranata   komputer ahli pertama ");
  assert.equal(t.jenis, "nominal");
});

test("jabatan yang belum dipetakan tidak memakai rentang kelas", () => {
  const t = tukinFormasi(data, "Kementerian Contoh", "Jabatan Lain");
  assert.equal(t.jenis, "belum");
  assert.equal(t.sumber.length, 1);
});

test("instansi tanpa data tidak ditebak", () => {
  assert.equal(tukinFormasi(data, "Tidak Ada", "Apa Saja").jenis, "belum");
  assert.equal(tukinFormasi(data, "Tanpa Tabel", "Apa Saja").jenis, "belum");
  assert.equal(tukinFormasi(null, "Kementerian Contoh", "Apa Saja").jenis, "belum");
});

test("pembulatan tukin CPNS", () => {
  assert.equal(PERSEN_CPNS, 0.8);
  assert.equal(tukinCpns(1_234_567), 987_654);
});

test("tukin.json yang dipakai situs berbentuk benar", () => {
  const isi: Tukin = JSON.parse(readFileSync(new URL("../public/data/tukin.json", import.meta.url), "utf8"));
  assert.ok(Array.isArray(isi.catatan));
  for (const [nama, i] of Object.entries(isi.instansi)) {
    assert.ok(Array.isArray(i.dasarHukum), `${nama}: dasarHukum`);
    assert.ok(Array.isArray(i.tabel), `${nama}: tabel`);
    const kelas = i.tabel.map((t) => t.kelas);
    assert.deepEqual(kelas, [...kelas].sort((a, b) => a - b), `${nama}: kelas harus urut`);
    assert.equal(new Set(kelas).size, kelas.length, `${nama}: kelas ganda`);
    for (const t of i.tabel) {
      assert.ok(Number.isInteger(t.kelas) && t.kelas >= 1 && t.kelas <= 30, `${nama}: kelas ${t.kelas}`);
      assert.ok(Number.isFinite(t.nominal) && t.nominal > 0, `${nama}: nominal kelas ${t.kelas}`);
    }
    assert.ok(
      i.status === undefined || ["lengkap", "sebagian", "belum"].includes(i.status),
      `${nama}: status cakupan`,
    );
    for (const [jabatan, f] of Object.entries(i.formasi ?? {})) {
      assert.ok(f.kelas === null || (Number.isInteger(f.kelas) && f.kelas >= 1 && f.kelas <= 30), `${nama}/${jabatan}: kelas`);
      assert.ok(["terverifikasi", "perkiraan"].includes(f.status), `${nama}/${jabatan}: status`);
      if (f.nominal === undefined && f.kelas !== null) {
        assert.ok(kelas.includes(f.kelas), `${nama}/${jabatan}: kelas ${f.kelas} tidak ada di tabel`);
      }
    }
  }
});

test("setiap instansi yang membuka formasi punya data tukin", () => {
  const isi: Tukin = JSON.parse(readFileSync(new URL("../public/data/tukin.json", import.meta.url), "utf8"));
  const { formasi } = JSON.parse(
    readFileSync(new URL("../public/data/formasi.json", import.meta.url), "utf8"),
  ) as { formasi: { instansi: string }[] };
  const instansi = new Set(formasi.map((b) => b.instansi));
  for (const nama of instansi) {
    const i = isi.instansi[nama];
    assert.ok(i, `${nama}: tidak ada di tukin.json`);
    assert.ok(i.tabel.length > 0, `${nama}: tabel tukin kosong`);
  }
});
