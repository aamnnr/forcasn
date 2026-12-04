import assert from "node:assert/strict";
import { test } from "node:test";
import { bintangYatim, gantiBintang, hapusBintang, waktuBintang } from "../src/bintang.ts";

test("bintang diberi lalu dicabut tanpa mengubah objek asli", () => {
  const awal = {};
  const satu = gantiBintang(awal, "A | x", 100);
  assert.deepEqual(satu, { "A | x": 100 });
  assert.deepEqual(awal, {});
  const dua = gantiBintang(satu, "B | y", 200);
  assert.deepEqual(Object.keys(dua), ["A | x", "B | y"]);
  assert.deepEqual(gantiBintang(dua, "A | x", 300), { "B | y": 200 });
  assert.deepEqual(dua, { "A | x": 100, "B | y": 200 });
});

test("kunci yang hilang dari data dikenali dan bisa dibersihkan", () => {
  const b = { ada: 1, hilang: 2, juga: 3 };
  const yatim = bintangYatim(b, new Set(["ada"]));
  assert.deepEqual(yatim, ["hilang", "juga"]);
  assert.deepEqual(hapusBintang(b, yatim), { ada: 1 });
  assert.deepEqual(bintangYatim({}, new Set()), []);
});

test("waktu bintang untuk pengurutan, kosong dan rusak dihitung nol", () => {
  assert.equal(waktuBintang({ a: 500 }, "a"), 500);
  assert.equal(waktuBintang({ a: 500 }, "b"), 0);
  assert.equal(waktuBintang({ a: "rusak" as unknown as number }, "a"), 0);
});
