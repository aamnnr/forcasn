// Bagian pelamar per instansi: ringkasan, analisis keketatan, dan tabel rekap BKN.
import { useMemo, useState } from "react";
import { keketatan, TEKS_TINGKAT, teksKeketatan, tingkatKeketatan, type Pelamar, type Tingkat } from "./pelamar.ts";

type Baris = {
  instansi: string;
  pelamar: number;
  submit: number;
  kursi: number | undefined;
  rasio: number | undefined;
  tingkat: Tingkat | undefined;
  relevan: boolean;
};

type Urutan = "ketat" | "longgar" | "pelamar" | "nama";

const URUTAN: { nilai: Urutan; teks: string }[] = [
  { nilai: "ketat", teks: "Paling ketat" },
  { nilai: "longgar", teks: "Paling longgar" },
  { nilai: "pelamar", teks: "Pelamar terbanyak" },
  { nilai: "nama", teks: "Instansi A–Z" },
];

const KELAS_TINGKAT: Record<Tingkat, string> = {
  sangat: "rounded-md bg-date px-2 py-0.5 text-xs font-semibold text-surface",
  ketat: "rounded-md border border-warn px-2 py-0.5 text-xs font-medium text-warn",
  sedang: "rounded-md border border-line px-2 py-0.5 text-xs text-ink-2",
  longgar: "rounded-md border border-good px-2 py-0.5 text-xs text-good",
  lengang: "rounded-md bg-good px-2 py-0.5 text-xs font-semibold text-surface",
};

const tanggal = (iso: string) =>
  new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
const waktu = (iso: string) =>
  `${tanggal(iso)} pukul ${new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" })} WIB`;
const angka = (n: number) => n.toLocaleString("id-ID");

/** "Nama (1 : 12,3)" untuk kalimat ringkasan. */
const sorot = (b: Baris, nama: (i: string) => string) => `${nama(b.instansi)} (${b.rasio === undefined ? "—" : teksKeketatan(b.rasio)})`;

export function BagianPelamar({
  data,
  semuaInstansi,
  instansiTK,
  nama,
}: {
  data: Pelamar;
  semuaInstansi: { instansi: string; totalKursi: number }[];
  instansiTK: string[];
  nama: (i: string) => string;
}) {
  const [urutan, setUrutan] = useState<Urutan>("ketat");
  const [tampilSemua, setTampilSemua] = useState(false);

  const semuaBaris = useMemo(() => {
    const kursi = new Map(semuaInstansi.map((i) => [i.instansi, i.totalKursi]));
    const tk = new Set(instansiTK);
    return Object.entries(data.instansi).map(([instansi, v]): Baris => {
      const k = kursi.get(instansi);
      const rasio = k === undefined ? undefined : keketatan(v.pelamar, k);
      return {
        instansi,
        ...v,
        kursi: k,
        rasio,
        tingkat: rasio === undefined ? undefined : tingkatKeketatan(rasio),
        relevan: tk.has(instansi),
      };
    });
  }, [data, semuaInstansi, instansiTK]);

  // Analisis memakai instansi yang membuka formasi S-1 Teknik Komputer.
  // Bila data formasi belum termuat, semua instansi dipakai supaya tabel tetap berarti.
  const relevan = semuaBaris.filter((b) => b.relevan && b.rasio !== undefined);
  const dasar = relevan.length > 0 ? relevan : semuaBaris.filter((b) => b.rasio !== undefined);

  const jumlah = (rows: Baris[]) => ({
    pelamar: rows.reduce((n, b) => n + b.pelamar, 0),
    submit: rows.reduce((n, b) => n + b.submit, 0),
    kursi: rows.reduce((n, b) => n + (b.kursi ?? 0), 0),
  });
  const totalDasar = jumlah(dasar);
  const rasioDasar = keketatan(totalDasar.pelamar, totalDasar.kursi);
  const persenSubmit = totalDasar.pelamar > 0 ? (totalDasar.submit / totalDasar.pelamar) * 100 : undefined;

  const urutKetat = [...dasar].sort((a, b) => (b.rasio ?? 0) - (a.rasio ?? 0));
  const palingKetat = urutKetat.slice(0, 3);
  const palingLonggar = urutKetat.slice(-3).reverse();

  const tampil = useMemo(() => {
    const rows = tampilSemua ? semuaBaris : semuaBaris.filter((b) => b.relevan);
    return [...rows].sort((a, b) => {
      if (urutan === "nama") return a.instansi.localeCompare(b.instansi, "id");
      if (urutan === "pelamar") return b.pelamar - a.pelamar;
      const kosong = urutan === "ketat" ? -Infinity : Infinity;
      const x = a.rasio ?? kosong;
      const y = b.rasio ?? kosong;
      return urutan === "ketat" ? y - x : x - y;
    });
  }, [semuaBaris, tampilSemua, urutan]);

  const totalTampil = jumlah(tampil);
  const rasioTampil = keketatan(totalTampil.pelamar, totalTampil.kursi);
  const tanpaFormasi = semuaBaris.filter((b) => !b.relevan).length;

  // Instansi yang sudah membuka formasi tetapi belum masuk rilis BKN. Tanpa angka,
  // jadi tidak boleh diberi pelamar 0 dan tidak ikut menghitung rasio.
  const belumDirilis = useMemo(() => {
    const ada = new Set(Object.keys(data.instansi));
    const kursi = new Map(semuaInstansi.map((i) => [i.instansi, i.totalKursi]));
    return (data.belumDirilis ?? [])
      .filter((n) => !ada.has(n))
      .map((n) => ({ instansi: n, kursi: kursi.get(n) }));
  }, [data, semuaInstansi]);

  const kartu = [
    { label: "Pelamar", nilai: angka(totalDasar.pelamar), ket: `${dasar.length} instansi · seluruh formasi` },
    { label: "Sudah submit", nilai: angka(totalDasar.submit), ket: persenSubmit === undefined ? "dari pelamar" : `${angka(Math.round(persenSubmit * 10) / 10)}% dari pelamar` },
    { label: "Kursi (semua jurusan)", nilai: angka(totalDasar.kursi), ket: "pembagi keketatan" },
    { label: "Pelamar per kursi", nilai: rasioDasar === undefined ? "—" : teksKeketatan(rasioDasar), ket: "gambaran instansi, bukan formasi" },
  ];

  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {kartu.map((k) => (
          <div key={k.label} className="kartu">
            <p className="text-sm text-ink-2">{k.label}</p>
            <p className="text-2xl font-bold text-accent tabular-nums md:text-3xl">{k.nilai}</p>
            <p className="text-xs text-ink-2">{k.ket}</p>
          </div>
        ))}
      </div>

      <section className="kartu">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div>
            <h3 className="font-semibold">Rekap pelamar BKN</h3>
            <p className="text-xs text-ink-2">
              Angka dirilis BKN untuk {waktu(data.periode)}, disalin {tanggal(data.dibacaPada)}. Sumber: {data.sumber}.
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
            <label className="flex items-center gap-2 text-xs">
              Urutkan
              <select className="isian w-auto py-1" value={urutan} onChange={(e) => setUrutan(e.target.value as Urutan)}>
                {URUTAN.map((u) => (
                  <option key={u.nilai} value={u.nilai}>{u.teks}</option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 text-xs" title={`Rekap BKN memuat ${semuaBaris.length} instansi`}>
              <input type="checkbox" checked={tampilSemua} onChange={(e) => setTampilSemua(e.target.checked)} />
              Tampilkan semua {semuaBaris.length} instansi
            </label>
          </div>
        </div>

        <p className="mt-3 text-sm">
          {dasar.length > 0 ? (
            <>
              Dari {dasar.length} instansi yang membuka formasi S-1 Teknik Komputer, <strong>{angka(totalDasar.pelamar)}</strong> pelamar
              memperebutkan <strong>{angka(totalDasar.kursi)}</strong> kursi seluruh jurusan — <strong>{rasioDasar === undefined ? "rasio belum bisa dihitung" : teksKeketatan(rasioDasar)}</strong>.
              Paling ketat: {palingKetat.map((b) => sorot(b, nama)).join(", ")}. Paling longgar: {palingLonggar.map((b) => sorot(b, nama)).join(", ")}.
              {belumDirilis.length > 0 &&
                ` ${belumDirilis.length} instansi yang membuka formasi S-1 Teknik Komputer belum dirilis BKN sehingga tidak ikut dihitung.`}
            </>
          ) : (
            <>Kursi pembagi belum tersedia di data formasi, jadi rasio belum bisa dihitung.</>
          )}
        </p>

        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Rekap pelamar dan keketatan per instansi dari BKN</caption>
            <thead className="bg-soft">
              <tr className="border-b border-line">
                <th className="px-3 py-2.5 font-semibold">Instansi</th>
                <th className="px-3 py-2.5 text-right font-semibold">Pelamar</th>
                <th className="hidden px-3 py-2.5 text-right font-semibold md:table-cell">Submit</th>
                <th className="hidden px-3 py-2.5 text-right font-semibold sm:table-cell">Kursi*</th>
                <th className="px-3 py-2.5 text-right font-semibold">Pelamar/kursi</th>
                <th className="px-3 py-2.5 font-semibold">Tingkat</th>
              </tr>
            </thead>
            <tbody>
              {tampil.map((b) => (
                <tr key={b.instansi} className={`border-b border-line last:border-0 ${b.relevan ? "" : "text-ink-2"}`}>
                  <td className="px-3 py-2">
                    <span className="font-medium">{nama(b.instansi)}</span>
                    {!b.relevan && (
                      <span className="ml-2 rounded-md border border-line px-1.5 py-0.5 text-[10px] whitespace-nowrap" title="Tidak ada formasi S-1 Teknik Komputer di instansi ini">
                        tanpa formasi TK
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{angka(b.pelamar)}</td>
                  <td className="hidden px-3 py-2 text-right tabular-nums md:table-cell">{angka(b.submit)}</td>
                  <td className="hidden px-3 py-2 text-right tabular-nums sm:table-cell">{b.kursi === undefined ? "—" : angka(b.kursi)}</td>
                  <td className="px-3 py-2 text-right font-medium whitespace-nowrap tabular-nums">{b.rasio === undefined ? "—" : teksKeketatan(b.rasio)}</td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    {b.tingkat ? <span className={KELAS_TINGKAT[b.tingkat]}>{TEKS_TINGKAT[b.tingkat]}</span> : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-line font-semibold">
                <td className="px-3 py-2">Total {tampil.length} baris</td>
                <td className="px-3 py-2 text-right tabular-nums">{angka(totalTampil.pelamar)}</td>
                <td className="hidden px-3 py-2 text-right tabular-nums md:table-cell">{angka(totalTampil.submit)}</td>
                <td className="hidden px-3 py-2 text-right tabular-nums sm:table-cell">{angka(totalTampil.kursi)}</td>
                <td className="px-3 py-2 text-right whitespace-nowrap tabular-nums">{rasioTampil === undefined ? "—" : teksKeketatan(rasioTampil)}</td>
                <td className="px-3 py-2" />
              </tr>
            </tfoot>
          </table>
        </div>

        {belumDirilis.length > 0 && (
          <p className="mt-2 text-xs text-ink-2">
            Belum dirilis BKN: {belumDirilis.map((b) => `${nama(b.instansi)}${b.kursi === undefined ? "" : ` (${angka(b.kursi)} kursi)`}`).join(", ")}.
            Instansi ini membuka formasi S-1 Teknik Komputer, tetapi angkanya belum tersedia sehingga tidak dihitung dalam rasio di atas.
          </p>
        )}

        <p className="mt-2 text-xs text-ink-2">
          * Kursi adalah total kebutuhan instansi untuk semua jurusan, bukan kursi S-1 Teknik Komputer. BKN belum merilis jumlah pelamar
          per jabatan, jadi rasio ini tidak bisa dipakai sebagai peluang per formasi. {tanpaFormasi > 0 && `${tanpaFormasi} instansi di rekap BKN tidak membuka formasi S-1 Teknik Komputer dan disembunyikan secara bawaan. `}
          {data.catatan}
        </p>
      </section>

      <div className="kartu" role="note">
        <p className="text-sm font-semibold">Cara membaca angka ini</p>
        <ul className="mt-1 grid list-disc gap-1 pl-5 text-xs text-ink-2">
          <li>Pelamar berarti sudah memilih instansi; submit berarti pendaftaran sudah selesai.</li>
          <li>Angkanya seluruh formasi dan jurusan di instansi itu. Persaingan formasi S-1 Teknik Komputer bisa jauh berbeda.</li>
          <li>Angka berubah selama masa pendaftaran. Selalu cocokkan dengan unggahan terbaru BKN sebelum memutuskan.</li>
        </ul>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {data.tautan.map((t) => (
            <li key={t.url}>
              <a className="text-accent underline" href={t.url} target="_blank" rel="noreferrer">
                {t.judul} ↗
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
