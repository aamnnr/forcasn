import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { keketatan, teksKeketatan, tingkatKeketatan, type Pelamar } from "../src/pelamar.ts";

const baca = <T>(berkas: string): T => JSON.parse(readFileSync(new URL(berkas, import.meta.url), "utf8")) as T;

const data = baca<Pelamar>("../public/data/pelamar.json");
const formasi = baca<{ instansi: { instansi: string; totalKursi: number }[] }>("../public/data/formasi.json");
const kursi = new Map(formasi.instansi.map((i) => [i.instansi, i.totalKursi]));

test("rekap pelamar menutup semua instansi di data formasi", () => {
  const belum = new Set(data.belumDirilis ?? []);
  const tercakup = new Set([...Object.keys(data.instansi), ...belum]);
  assert.equal(tercakup.size, kursi.size);
  for (const nama of kursi.keys()) assert.ok(tercakup.has(nama), `${nama} tidak masuk rekap maupun belumDirilis`);
  for (const [nama, v] of Object.entries(data.instansi)) {
    assert.ok(kursi.has(nama), `${nama} tidak punya kursi pembagi`);
    assert.ok((kursi.get(nama) ?? 0) > 0, `${nama} kursinya kosong`);
    assert.ok(Number.isInteger(v.pelamar) && v.pelamar > 0, `${nama}: pelamar ${v.pelamar}`);
    assert.ok(Number.isInteger(v.submit) && v.submit >= 0 && v.submit <= v.pelamar, `${nama}: submit ${v.submit}`);
  }
  for (const nama of belum) {
    assert.ok(kursi.has(nama), `${nama}: belumDirilis tanpa formasi`);
    assert.ok(!(nama in data.instansi), `${nama}: sudah punya angka tetapi masih belumDirilis`);
  }
});

test("total pelamar dan submit sama dengan jumlah per instansi", () => {
  const jumlah = (kunci: "pelamar" | "submit") => Object.values(data.instansi).reduce((n, v) => n + v[kunci], 0);
  assert.equal(jumlah("pelamar"), data.total.pelamar);
  assert.equal(jumlah("submit"), data.total.submit);
  assert.ok(data.total.submit <= data.total.pelamar);
});

test("snapshot punya waktu rilis, tanggal salin, dan sumber", () => {
  assert.ok(Number.isFinite(Date.parse(data.periode)), data.periode);
  assert.match(data.dibacaPada, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(data.tautan.length > 0);
  for (const t of data.tautan) assert.match(t.url, /^https:\/\//, t.judul);
  assert.ok(data.sumber.length > 0 && data.catatan.length > 0);
});

test("rasio pelamar per kursi", () => {
  assert.equal(keketatan(570_546, 132_498), 570_546 / 132_498);
  for (const [p, k] of [[10, 0], [10, -1], [Number.NaN, 10], [10, Number.POSITIVE_INFINITY]] as const) {
    assert.equal(keketatan(p, k), undefined, `${p} / ${k}`);
  }
  assert.equal(teksKeketatan(81.69), "1 : 82");
  assert.equal(teksKeketatan(2.54), "1 : 2,5");
  assert.equal(teksKeketatan(0.96), "0,96 pelamar/kursi");
});

test("ambang tingkat keketatan", () => {
  assert.equal(tingkatKeketatan(30), "sangat");
  assert.equal(tingkatKeketatan(29.99), "ketat");
  assert.equal(tingkatKeketatan(10), "ketat");
  assert.equal(tingkatKeketatan(9.99), "sedang");
  assert.equal(tingkatKeketatan(3), "sedang");
  assert.equal(tingkatKeketatan(2.99), "longgar");
  assert.equal(tingkatKeketatan(1), "longgar");
  assert.equal(tingkatKeketatan(0.99), "lengang");
});

test("rasio seluruh instansi masuk akal terhadap kursi data formasi", () => {
  const totalKursi = formasi.instansi.reduce((n, i) => n + i.totalKursi, 0);
  const r = keketatan(data.total.pelamar, totalKursi);
  assert.ok(r !== undefined);
  // batas longgar: cukup untuk menangkap angka salah (nol/salah satuan), tetap masuk akal saat pendaftaran memuncak
  assert.ok(r > 1 && r < 20, `rasio ${r}`);
});
