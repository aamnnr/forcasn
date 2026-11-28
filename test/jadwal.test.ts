import assert from "node:assert/strict";
import { test } from "node:test";
import { keteranganTahap, rentang, statusTahap } from "../src/jadwal.ts";

const t = { nama: "x", mulai: "2026-11-27", akhir: "2026-12-21" };

test("status tahap mengikuti tanggal, termasuk hari pertama dan terakhir", () => {
  assert.equal(statusTahap(t, "2026-11-26"), "nanti");
  assert.equal(statusTahap(t, "2026-11-27"), "berlangsung");
  assert.equal(statusTahap(t, "2026-12-21"), "berlangsung");
  assert.equal(statusTahap(t, "2026-12-22"), "selesai");
});

test("penulisan rentang tanggal", () => {
  assert.equal(rentang(t), "27 Nov – 21 Des 2026");
  assert.equal(rentang({ ...t, mulai: "2027-01-05", akhir: "2027-01-08" }), "5 – 8 Jan 2027");
  assert.equal(rentang({ ...t, akhir: "2027-01-04" }), "27 Nov 2026 – 4 Jan 2027");
});

test("keterangan sisa waktu", () => {
  assert.equal(keteranganTahap(t, "2026-11-25"), "mulai 2 hari lagi");
  assert.equal(keteranganTahap(t, "2026-11-28"), "sisa 23 hari");
  assert.equal(keteranganTahap(t, "2026-12-21"), "hari terakhir");
  assert.equal(keteranganTahap(t, "2026-12-24"), "berakhir 3 hari lalu");
});
