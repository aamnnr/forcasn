import assert from "node:assert/strict";
import { test } from "node:test";
import { gabungStatus, statusBerkas } from "../src/pantau.ts";

test("status file pengumuman", () => {
  assert.equal(statusBerkas("a", "a"), "sama");
  assert.equal(statusBerkas("a", "b"), "berubah");
  assert.equal(statusBerkas("a", undefined), "gagal");
  assert.equal(statusBerkas(undefined, "b"), "tanpa-pembanding");
});

test("status instansi mengikuti yang paling perlu perhatian", () => {
  assert.equal(gabungStatus(["sama", "gagal", "berubah"]), "berubah");
  assert.equal(gabungStatus(["sama", "gagal"]), "gagal");
  assert.equal(gabungStatus(["sama", "sama"]), "sama");
  assert.equal(gabungStatus([]), "tanpa-pembanding");
});
