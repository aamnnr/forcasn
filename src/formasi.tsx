// Bagian daftar formasi: ringkasan, profil, filter, tampilan kartu atau tabel, dan detail.
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { FormProfil, InputPelamar, IsiDetail, judulJenis, Kolom, LABEL, LabelJabatan, LabelStatus, PanelDetail, rentangRupiah, rupiah, TombolBintang } from "./bagian.tsx";
import { bintangYatim, gantiBintang, hapusBintang, waktuBintang, type Bintang } from "./bintang.ts";
import { rapikanLokasi } from "./riwayat.ts";
import { cakupan, CAKUPAN, JENIS_JABATAN, jenisJabatan, jenisSkb, SKB, teksRasio, type Cakupan, type JenisJabatan, type JenisSkb, type Formasi, type Hasil, type Profil, type Status, type Syarat } from "./cocok.ts";
import { keketatan, type Pelamar } from "./pelamar.ts";
import { tukinCpns, tukinFormasi, type NilaiTukin, type Tukin } from "./tukin.ts";

export type Baris = Formasi & { hasil: Hasil; pelamar: string; rasio: number | undefined; baruBerubah: "baru" | "berubah" | undefined };

const FILTER_KOSONG = { cari: "", instansi: "", jenis: "", jabatan: "", status: "", gaji: "", prodi: "", skb: "", bintang: "" };
const DI_HP = ["bintang", "jabatan", "jumlah", "status"];
const tampil = (id: string) => (DI_HP.includes(id) ? "" : "hidden md:table-cell");

const URUTAN: { nilai: string; teks: string; id: string; desc: boolean }[] = [
  { nilai: "bintang-desc", teks: "Pilihan saya dulu", id: "bintang", desc: true },
  { nilai: "jumlah-desc", teks: "Kursi terbanyak", id: "jumlah", desc: true },
  { nilai: "jumlah-asc", teks: "Kursi paling sedikit", id: "jumlah", desc: false },
  { nilai: "prodi-asc", teks: "Prodi paling sedikit", id: "prodi", desc: false },
  { nilai: "penghasilan-desc", teks: "Penghasilan tertinggi", id: "penghasilan", desc: true },
  { nilai: "tukin-desc", teks: "Tukin tertinggi", id: "tukin", desc: true },
  { nilai: "instansi-asc", teks: "Instansi A–Z", id: "instansi", desc: false },
  { nilai: "rasio-asc", teks: "Rasio paling longgar", id: "rasio", desc: false },
];

// huruf pengganti lambang; lambang resmi instansi sengaja tidak dipakai
const HURUF: Record<string, string> = {
  BPK: "BPK", BPKP: "BPKP", BGN: "BGN", KKP: "KKP", Polri: "POLRI", "Kejaksaan RI": "KJ", Kemenkum: "KH",
  Kemenham: "HAM", Kemenhut: "HUT", Kemenkeu: "KEU", Kemlu: "LU", Kemendukbangga: "KDB",
  BPS: "BPS", Kementan: "TANI", Kemenimipas: "IMI",
};

function useLayarLebar() {
  const [lebar, setLebar] = useState(() => matchMedia("(min-width: 1024px)").matches);
  useEffect(() => {
    const m = matchMedia("(min-width: 1024px)");
    const ubah = () => setLebar(m.matches);
    m.addEventListener("change", ubah);
    return () => m.removeEventListener("change", ubah);
  }, []);
  return lebar;
}

const total = (daftar: Baris[]) => daftar.reduce((n, b) => n + b.jumlah, 0);

function BadgeTukin({ nilai }: { nilai: NilaiTukin }) {
  if (nilai.jenis === "belum") return null;
  return <span className="rounded-md border border-line px-2 py-0.5">Tukin {rupiah(nilai.cpns)}</span>;
}

function SelTukin({ nilai }: { nilai: NilaiTukin }) {
  if (nilai.jenis === "belum") {
    return <span className="text-ink-2" title="Kelas jabatan formasi ini belum dipetakan">—</span>;
  }
  return (
    <span className="whitespace-nowrap" title={`Tukin PNS ${rupiah(nilai.pns)} · kelas ${nilai.kelas} · ${nilai.status}`}>
      {rupiah(nilai.cpns)}
      {nilai.status === "perkiraan" && (
        <span className="ml-0.5 align-super text-[10px] text-warn" title="Kelas jabatan masih perkiraan">*</span>
      )}
    </span>
  );
}

function BagianTukinInstansi({ tukin }: { tukin: Tukin }) {
  const daftar = Object.entries(tukin.instansi).filter(([, i]) => i.tabel.length > 0);
  if (daftar.length === 0) return null;
  return (
    <details className="kartu">
      <summary className="-m-2 rounded-lg p-2 font-semibold transition-colors hover:bg-soft hover:text-accent">
        Tabel tukin per instansi
        <span className="ml-2 text-sm font-normal text-ink-2">klik untuk buka</span>
      </summary>
      <p className="mt-2 text-xs text-ink-2">
        Nominal tukin PNS 100% per bulan sebelum pajak. CPNS menerima 80%. Sumber: Perpres tukin masing-masing instansi.
      </p>
      <div className="mt-2 grid gap-2">
        {daftar.map(([instansi, i]) => (
          <details key={instansi} className="rounded-lg border border-line px-3 py-2">
            <summary className="cursor-pointer text-sm font-medium">
              {i.singkatan ?? instansi}
              <span className="ml-1 font-normal text-ink-2">· {i.tabel.length} kelas</span>
              {i.status && (
                <span
                  className="ml-2 rounded-md border border-line px-1.5 py-0.5 text-[10px] font-normal text-ink-2"
                  title={
                    i.status === "lengkap"
                      ? "Semua formasi instansi ini sudah dipetakan dan kelas jabatannya terverifikasi"
                      : i.status === "sebagian"
                        ? "Sebagian formasi belum dipetakan atau kelas jabatannya masih perkiraan"
                        : "Data tukin instansi ini belum dibaca"
                  }
                >
                  {i.status}
                </span>
              )}
            </summary>
            <table className="mt-2 w-full text-left text-xs tabular-nums">
              <thead>
                <tr className="text-ink-2">
                  <th className="py-1 pr-3 font-medium">Kelas</th>
                  <th className="py-1 pr-3 font-medium">PNS</th>
                  <th className="py-1 font-medium">CPNS 80%</th>
                </tr>
              </thead>
              <tbody>
                {i.tabel.map((r) => (
                  <tr key={r.kelas} className="border-t border-line">
                    <td className="py-1 pr-3">{r.kelas}</td>
                    <td className="py-1 pr-3">{rupiah(r.nominal)}</td>
                    <td className="py-1">{rupiah(tukinCpns(r.nominal))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {i.dasarHukum.length > 0 && (
              <ul className="mt-1 grid gap-0.5 text-xs">
                {i.dasarHukum.map((s) => (
                  <li key={s.url}>
                    <a className="text-accent underline" href={s.url} target="_blank" rel="noreferrer">
                      {s.judul}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </details>
        ))}
      </div>
    </details>
  );
}

export function BagianFormasi({
  semua,
  syarat,
  tukin,
  semuaInstansi,
  pelamarInstansi,
  profil,
  ubahProfil,
  isiPelamar,
  bintang,
  setBintang,
}: {
  semua: Baris[];
  syarat: Record<string, Syarat>;
  tukin: Tukin | null;
  semuaInstansi: { instansi: string; totalKursi: number }[];
  pelamarInstansi: Pelamar | null;
  profil: Profil;
  ubahProfil: (p: Profil) => void;
  isiPelamar: (kunci: string, nilai: string) => void;
  bintang: Bintang;
  setBintang: Dispatch<SetStateAction<Bintang>>;
}) {
  const [filter, setFilter] = useState(FILTER_KOSONG);
  const [sorting, setSorting] = useState<SortingState>([{ id: "jumlah", desc: true }]);
  const [mode, setMode] = useState<"kartu" | "tabel">("kartu");
  const [pilih, setPilih] = useState<string | null>(null);
  const layarLebar = useLayarLebar();
  const nama = (i: string) => syarat[i]?.singkatan ?? i;
  const berbintang = (kunci: string) => kunci in bintang;
  const tombolBintang = (b: Baris, kelas = "") => (
    <TombolBintang
      aktif={berbintang(b.kunci)}
      ubah={() => setBintang((x) => gantiBintang(x, b.kunci, Date.now()))}
      label={`${b.jabatan}, ${nama(b.instansi)}, ${rapikanLokasi(b.penempatan)}`}
      kelas={kelas}
    />
  );

  const baris = useMemo(() => {
    const q = filter.cari.trim().toLowerCase();
    return semua.filter(
      (b) =>
        (!q || `${b.instansi} ${nama(b.instansi)} ${b.jabatan} ${b.penempatan}`.toLowerCase().includes(q)) &&
        (!filter.instansi || b.instansi === filter.instansi) &&
        (!filter.jenis || b.jenis === filter.jenis) &&
        (!filter.jabatan || jenisJabatan(b.kodeJabatan, b.jabatan) === filter.jabatan) &&
        (!filter.status || b.hasil.status === filter.status) &&
        (!filter.gaji || (b.gajiMax ?? 0) >= Number(filter.gaji)) &&
        (!filter.prodi || cakupan(b.pendidikan)?.kelompok === filter.prodi) &&
        (!filter.skb || jenisSkb(syarat[b.instansi], b) === filter.skb) &&
        (!filter.bintang || b.kunci in bintang),
    );
  }, [semua, filter, bintang]);

  const kolom = useMemo<ColumnDef<Baris>[]>(
    () => [
      {
        id: "bintang",
        header: "★",
        accessorFn: (b) => waktuBintang(bintang, b.kunci),
        sortDescFirst: true,
        cell: ({ row }) => tombolBintang(row.original),
      },
      { id: "instansi", header: "Instansi", accessorFn: (b) => nama(b.instansi) },
      {
        accessorKey: "jabatan",
        header: "Posisi",
        cell: ({ row }) => (
          <>
            <button type="button" className="cursor-pointer text-left font-medium text-accent underline-offset-2 hover:underline" onClick={() => setPilih(row.original.kunci)}>
              {row.original.jabatan}
            </button>
            <LabelJabatan kode={row.original.kodeJabatan} nama={row.original.jabatan} kelas="ml-2 align-middle text-[10px]" />
            {row.original.baruBerubah && <span className="ml-2 rounded-md bg-date px-1.5 py-0.5 text-[10px] font-semibold whitespace-nowrap text-surface">{row.original.baruBerubah === "baru" ? "Baru ditambahkan" : "Baru berubah"}</span>}
            {/* di layar kecil kolom lain disembunyikan, ringkasannya ditaruh di sini */}
            <p className="text-xs text-ink-2 md:hidden">
              {nama(row.original.instansi)} · {judulJenis(row.original.jenis)} · {rapikanLokasi(row.original.penempatan)} · {rentangRupiah(row.original.gajiMin, row.original.gajiMax)}
            </p>
          </>
        ),
      },
      { accessorKey: "jenis", header: "Jenis", cell: ({ row }) => judulJenis(row.original.jenis) },
      { accessorKey: "jumlah", header: "Kursi", sortDescFirst: true },
      {
        id: "prodi",
        header: "Prodi",
        accessorFn: (b) => cakupan(b.pendidikan)?.jumlah,
        sortUndefined: "last",
        sortDescFirst: false,
        cell: ({ row }) => {
          const c = cakupan(row.original.pendidikan);
          return !c ? "-" : <span className={c.kelompok === "khusus" ? "font-semibold text-accent" : ""}>{c.kelompok === "khusus" ? "Khusus" : c.jumlah}</span>;
        },
      },
      { id: "penempatan", header: "Penempatan", accessorFn: (b) => rapikanLokasi(b.penempatan) },
      { id: "penghasilan", header: "Penghasilan", accessorFn: (b) => b.gajiMax ?? 0, cell: ({ row }) => <span className="whitespace-nowrap">{rentangRupiah(row.original.gajiMin, row.original.gajiMax)}</span>, sortDescFirst: true },
      {
        id: "tukin",
        header: "Tukin CPNS",
        accessorFn: (b) => {
          const t = tukinFormasi(tukin, b.instansi, b.jabatan);
          return t.jenis === "nominal" ? t.cpns : undefined;
        },
        sortUndefined: "last",
        sortDescFirst: true,
        cell: ({ row }) => <SelTukin nilai={tukinFormasi(tukin, row.original.instansi, row.original.jabatan)} />,
      },
      {
        id: "skb",
        header: "SKB",
        accessorFn: (b) => SKB[jenisSkb(syarat[b.instansi], b)],
        cell: ({ row }) => <span className="whitespace-nowrap">{jenisSkb(syarat[row.original.instansi], row.original) === "belum" ? "Belum diketahui" : SKB[jenisSkb(syarat[row.original.instansi], row.original)]}</span>,
      },
      {
        id: "rasio",
        header: "Pelamar / rasio",
        accessorFn: (b) => b.rasio ?? rasioInstansiMap.get(b.instansi),
        // yang belum diisi selalu di bawah; klik pertama mengurutkan dari yang paling longgar
        sortUndefined: "last",
        sortDescFirst: false,
        cell: ({ row }) => (
          <>
            <InputPelamar nilai={row.original.pelamar} label={`Jumlah pelamar ${row.original.jabatan}, ${judulJenis(row.original.jenis)}, ${row.original.penempatan}`} simpan={(v) => isiPelamar(row.original.kunci, v)} />
            {row.original.rasio !== undefined && <p className="text-xs font-medium whitespace-nowrap">{teksRasio(row.original.rasio)}</p>}
          </>
        ),
      },
      { id: "status", header: "Status", accessorFn: (b) => LABEL[b.hasil.status].teks, cell: ({ row }) => <LabelStatus status={row.original.hasil.status} /> },
    ],
    [syarat, tukin, bintang],
  );

  const rasioInstansiMap = useMemo(() => {
    const m = new Map<string, number>();
    if (!pelamarInstansi) return m;
    const kursiMap = new Map(semuaInstansi.map((i) => [i.instansi, i.totalKursi]));
    for (const [inst, v] of Object.entries(pelamarInstansi.instansi)) {
      const k = kursiMap.get(inst);
      const r = k !== undefined ? keketatan(v.pelamar, k) : undefined;
      if (r !== undefined) m.set(inst, r);
    }
    return m;
  }, [pelamarInstansi, semuaInstansi]);

  const tabel = useReactTable({
    data: baris,
    columns: kolom,
    state: { sorting },
    getRowId: (b) => b.kunci,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });
  const terurut = tabel.getRowModel().rows.map((r) => r.original);

  const instansiCocok = [...new Set(semua.map((b) => b.instansi))];
  const kunciAda = useMemo(() => new Set(semua.map((b) => b.kunci)), [semua]);
  const jumlahBintang = semua.filter((b) => berbintang(b.kunci)).length;
  const yatim = bintangYatim(bintang, kunciAda);
  const jenisAda = [...new Set(semua.map((b) => b.jenis))];
  // di tampilan kartu hanya yang masih lolos filter; dialog tetap bisa dibuka dari tabel
  const terpilih = baris.find((b) => b.kunci === pilih);
  const panelSamping = mode === "kartu" && layarLebar;

  // Pelamar hanya boleh memilih satu formasi, jadi yang dihitung adalah posisi (instansi + jabatan), bukan kursi.
  const bisa = semua.filter((b) => b.hasil.status === "memenuhi" || b.hasil.status === "cek");
  const posisi = new Set(bisa.map((b) => `${b.instansi}|${b.jabatan}`)).size;
  const penempatan = new Set(bisa.map((b) => `${b.instansi}|${b.jabatan}|${b.penempatan}`)).size;
  const bisaDihitung = bisa.length > 0 || !semua.some((b) => b.hasil.status === "belum");

  const angka = [
    { label: "Kursi sesuai filter", nilai: total(baris).toLocaleString("id-ID"), ket: `dari ${total(semua).toLocaleString("id-ID")} kursi` },
    {
      label: "Posisi yang bisa Anda lamar",
      nilai: bisaDihitung ? String(posisi) : "-",
      ket: !bisaDihitung ? "isi profil untuk menghitung" : posisi === 0 ? "belum ada yang memenuhi" : `${penempatan} pilihan penempatan · pilih satu`,
    },
    { label: "Instansi cocok", nilai: String(instansiCocok.length), ket: `dari ${semuaInstansi.length} instansi` },
  ];

  const jumlahFilter = Object.values(filter).filter(Boolean).length;
  const adaFilter = jumlahFilter > 0;

  const aturFilter = (k: keyof typeof FILTER_KOSONG) => (e: { target: { value: string } }) =>
    setFilter((f) => ({ ...f, [k]: e.target.value }));

  const perInstansi = semuaInstansi
    .map((i) => ({ ...i, kursi: total(baris.filter((b) => b.instansi === i.instansi)), punya: semua.some((b) => b.instansi === i.instansi) }))
    .sort((a, b) => b.kursi - a.kursi);
  const terbesar = Math.max(1, ...perInstansi.map((i) => i.kursi));

  const detail = (b: Baris) => (
    <section className="text-sm">
      <h3 className="mb-1 font-medium">Persaingan</h3>
      <label className="flex items-center gap-2">
        Jumlah pelamar
        <InputPelamar nilai={b.pelamar} label="Jumlah pelamar" simpan={(v) => isiPelamar(b.kunci, v)} />
      </label>
      <p className="mt-1 text-ink-2">
        {b.rasio === undefined ? "Isi jumlah pelamar untuk melihat rasio." : `Rasio ${teksRasio(b.rasio)} (pelamar per kursi). Bukan peluang lulus.`}
      </p>
    </section>
  );

  const urutanDipilih = URUTAN.find((u) => u.id === sorting[0]?.id && u.desc === sorting[0]?.desc)?.nilai ?? "";

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {angka.map((a, i) => (
          <div key={a.label} className={`kartu ${i === 2 ? "col-span-2 md:col-span-1" : ""}`}>
            <p className="text-sm text-ink-2">{a.label}</p>
            <p className="text-3xl font-bold text-accent">{a.nilai}</p>
            <p className="text-xs text-ink-2">{a.ket}</p>
          </div>
        ))}
      </div>

      <FormProfil profil={profil} ubah={ubahProfil} />

      <div className="flex flex-wrap justify-center gap-1" role="group" aria-label="Pilih instansi">
        {["", ...instansiCocok].map((i) => (
          <button
            key={i}
            type="button"
            className={`pil ${filter.instansi === i ? "pil-aktif" : "border border-line bg-surface"}`}
            aria-pressed={filter.instansi === i}
            onClick={() => setFilter((f) => ({ ...f, instansi: i }))}
          >
            {i ? nama(i) : "Semua instansi"}
          </button>
        ))}
      </div>

      <div className="kartu grid grid-cols-2 items-end gap-3 md:grid-cols-3 lg:grid-cols-4">
        <div className="col-span-2 md:col-span-1 lg:col-span-2">
          <Kolom label="Nama jabatan atau lokasi">
            <input className="isian" type="search" placeholder="Cari…" value={filter.cari} onChange={aturFilter("cari")} />
          </Kolom>
        </div>
        <Kolom label="Jenis formasi">
          <select className="isian" value={filter.jenis} onChange={aturFilter("jenis")}>
            <option value="">Semua</option>
            {jenisAda.map((j) => (
              <option key={j} value={j}>{judulJenis(j)}</option>
            ))}
          </select>
        </Kolom>
        <Kolom label="Jenis jabatan">
          <select className="isian" value={filter.jabatan} onChange={aturFilter("jabatan")}>
            <option value="">Semua</option>
            {(Object.keys(JENIS_JABATAN) as JenisJabatan[]).map((k) => {
              const n = semua.filter((b) => jenisJabatan(b.kodeJabatan, b.jabatan) === k).length;
              return n > 0 && <option key={k} value={k}>{JENIS_JABATAN[k]} ({n})</option>;
            })}
          </select>
        </Kolom>
        <Kolom label="Status">
          <select className="isian" value={filter.status} onChange={aturFilter("status")}>
            <option value="">Semua</option>
            {(Object.keys(LABEL) as Status[]).map((s) => (
              <option key={s} value={s}>{LABEL[s].teks}</option>
            ))}
          </select>
        </Kolom>
        <Kolom label="Penghasilan max minimal">
          <select className="isian" value={filter.gaji} onChange={aturFilter("gaji")}>
            <option value="">Semua</option>
            {[9, 11, 15, 18].map((g) => (
              <option key={g} value={g * 1_000_000}>{g} juta</option>
            ))}
          </select>
        </Kolom>
        <Kolom label="Pendidikan diterima">
          <select className="isian" value={filter.prodi} onChange={aturFilter("prodi")}>
            <option value="">Semua</option>
            {(Object.keys(CAKUPAN) as Cakupan[]).map((k) => (
              <option key={k} value={k}>
                {CAKUPAN[k]} ({semua.filter((b) => cakupan(b.pendidikan)?.kelompok === k).length})
              </option>
            ))}
          </select>
        </Kolom>
        <Kolom label="Jenis SKB">
          <select className="isian" value={filter.skb} onChange={aturFilter("skb")}>
            <option value="">Semua</option>
            {(Object.keys(SKB) as JenisSkb[]).map((k) => (
              <option key={k} value={k}>
                {SKB[k]} ({semua.filter((b) => jenisSkb(syarat[b.instansi], b) === k).length})
              </option>
            ))}
          </select>
        </Kolom>
        <button type="button" className="tombol" onClick={() => setFilter(FILTER_KOSONG)} disabled={!adaFilter}>
          Reset{adaFilter ? ` (${jumlahFilter})` : ""}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-2">
          <span className="mr-2 rounded-full bg-soft px-3 py-1 font-semibold text-accent">Total {baris.length} formasi</span>
          {baris.length === semua.length ? "Menampilkan semua formasi" : "Sesuai filter"}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={`pil border ${filter.bintang ? "pil-aktif border-transparent" : "border-line bg-surface"}`}
            aria-pressed={!!filter.bintang}
            title="Tampilkan hanya formasi yang Anda beri bintang"
            onClick={() => setFilter((f) => ({ ...f, bintang: f.bintang ? "" : "1" }))}
          >
            <span aria-hidden className={filter.bintang ? "" : "text-warn"}>★</span> Pilihan saya ({jumlahBintang})
          </button>
          <select
            className="isian w-auto"
            aria-label="Urutkan"
            value={urutanDipilih}
            onChange={(e) => {
              const u = URUTAN.find((x) => x.nilai === e.target.value);
              if (u) setSorting([{ id: u.id, desc: u.desc }]);
            }}
          >
            {!urutanDipilih && <option value="">Urutan dari tabel</option>}
            {URUTAN.map((u) => (
              <option key={u.nilai} value={u.nilai}>{u.teks}</option>
            ))}
          </select>
          <div className="flex rounded-full border border-line bg-surface p-0.5" role="group" aria-label="Bentuk tampilan">
            {(["kartu", "tabel"] as const).map((m) => (
              <button key={m} type="button" className={`pil capitalize ${mode === m ? "pil-aktif" : ""}`} aria-pressed={mode === m} onClick={() => { setMode(m); setPilih(null); }}>
                {m}
              </button>
            ))}
          </div>
        </div>
      </div>

      {yatim.length > 0 && (
        <p className="flex flex-wrap items-center justify-center gap-2 rounded-lg border border-warn px-3 py-2 text-sm" role="status">
          <span className="font-medium text-warn">!</span>
          {yatim.length} formasi pilihan Anda sudah tidak ada di data (diubah atau dihapus instansi).
          <button type="button" className="tombol" onClick={() => setBintang((x) => hapusBintang(x, yatim))}>
            Hapus dari pilihan
          </button>
        </p>
      )}

      {baris.length === 0 ? (
        <div className="kartu grid justify-items-center gap-3 text-center text-sm text-ink-2">
          <p>
            {filter.bintang && jumlahBintang === 0
              ? "Belum ada formasi yang diberi bintang. Klik ☆ pada kartu atau baris untuk menyimpannya."
              : "Tidak ada formasi dengan filter ini."}
          </p>
          <button type="button" className="tombol-utama" onClick={() => setFilter(FILTER_KOSONG)}>
            Hapus semua filter
          </button>
        </div>
      ) : mode === "kartu" ? (
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
          <ul className="grid gap-3 md:grid-cols-2 lg:max-h-[75vh] lg:grid-cols-1 lg:overflow-y-auto lg:p-0.5">
            {terurut.map((b) => (
              <li key={b.kunci} className="relative">
                <button
                  type="button"
                  onClick={() => setPilih(b.kunci)}
                  aria-pressed={pilih === b.kunci}
                  className={`kartu group grid h-full w-full cursor-pointer content-start gap-2 text-left transition hover:-translate-y-0.5 hover:border-brand hover:shadow-md motion-reduce:hover:translate-y-0 ${pilih === b.kunci ? "border-brand bg-soft ring-2 ring-brand" : ""}`}
                >
                  <span className="flex items-start gap-3 pr-9">
                    <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl bg-soft text-xs font-bold text-accent">
                      {HURUF[nama(b.instansi)] ?? nama(b.instansi).split(" ").filter((k) => /^[A-Z]/.test(k)).map((k) => k[0]).join("").slice(0, 4)}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-semibold group-hover:text-accent">{b.jabatan}</span>
                      <span className="block text-sm text-ink-2">{b.instansi}</span>
                    </span>
                  </span>
                  <span className="flex gap-1.5 text-sm text-ink-2">
                    <svg aria-hidden viewBox="0 0 24 24" className="mt-0.5 size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" />
                    </svg>
                    {rapikanLokasi(b.penempatan)}
                  </span>
                  <span className="flex flex-wrap gap-1.5 text-xs font-semibold">
                    {b.baruBerubah && (
                      <span className="rounded-md bg-date px-2 py-0.5 text-surface" title="Dalam 7 hari terakhir, lihat Perubahan data">
                        {b.baruBerubah === "baru" ? "Baru ditambahkan" : "Baru berubah"}
                      </span>
                    )}
                    <span className="rounded-md bg-soft px-2 py-0.5 text-accent">{judulJenis(b.jenis)}</span>
                    <LabelJabatan kode={b.kodeJabatan} nama={b.jabatan} kelas="text-xs" />
                    {cakupan(b.pendidikan) && (
                      <span className={`rounded-md px-2 py-0.5 ${cakupan(b.pendidikan)!.kelompok === "khusus" ? "bg-brand-tua text-white" : "border border-line"}`}>
                        {cakupan(b.pendidikan)!.teks}
                      </span>
                    )}
                    <span className={`rounded-md border px-2 py-0.5 ${jenisSkb(syarat[b.instansi], b) === "campuran" ? "border-warn text-warn" : "border-line"}`}>
                      {SKB[jenisSkb(syarat[b.instansi], b)]}
                    </span>
                    <span className="rounded-md border border-line px-2 py-0.5">{b.jumlah} kebutuhan</span>
                    <span className="rounded-md border border-line px-2 py-0.5">{rentangRupiah(b.gajiMin, b.gajiMax)}</span>
                    <BadgeTukin nilai={tukinFormasi(tukin, b.instansi, b.jabatan)} />
                    {b.rasio !== undefined && <span className="rounded-md border border-line px-2 py-0.5">{teksRasio(b.rasio)}</span>}
                  </span>
                  <span className="flex items-center justify-between gap-2">
                    <LabelStatus status={b.hasil.status} />
                    <span aria-hidden className="text-xs font-semibold text-accent opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                      Lihat detail →
                    </span>
                  </span>
                </button>
                {tombolBintang(b, "absolute top-2 right-2")}
              </li>
            ))}
          </ul>
          <div className="kartu hidden p-0 lg:block lg:max-h-[75vh] lg:overflow-y-auto">
            {terpilih ? (
              <IsiDetail key={terpilih.kunci} formasi={terpilih} hasil={terpilih.hasil} syarat={syarat[terpilih.instansi]} tukin={tukin} bintang={tombolBintang(terpilih)}>
                {detail(terpilih)}
              </IsiDetail>
            ) : (
              <div className="grid min-h-72 place-content-center gap-1 p-6 text-center">
                <p className="font-semibold">Pilih Formasi</p>
                <p className="text-sm text-ink-2">Klik salah satu formasi untuk melihat detail lengkap di sini.</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="kartu overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead className="bg-soft">
              {tabel.getHeaderGroups().map((g) => (
                <tr key={g.id} className="border-b border-line">
                  {g.headers.map((h) => {
                    const arah = h.column.getIsSorted();
                    return (
                      <th key={h.id} className={`px-3 py-2.5 font-semibold ${tampil(h.column.id)}`} aria-sort={arah === "asc" ? "ascending" : arah === "desc" ? "descending" : "none"}>
                        <button type="button" className="group cursor-pointer whitespace-nowrap hover:text-accent" title="Klik untuk mengurutkan" onClick={h.column.getToggleSortingHandler()}>
                          {flexRender(h.column.columnDef.header, h.getContext())}
                          <span aria-hidden className={arah ? "text-accent" : "text-ink-2/50 group-hover:text-accent"}>
                            {arah === "asc" ? " ↑" : arah === "desc" ? " ↓" : " ↕"}
                          </span>
                        </button>
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody>
              {tabel.getRowModel().rows.map((r) => (
                <tr
                  key={r.original.kunci}
                  className="cursor-pointer border-b border-line transition-colors last:border-0 hover:bg-soft"
                  onClick={(e) => !(e.target as HTMLElement).closest("input, button, a") && setPilih(r.original.kunci)}
                >
                  {r.getVisibleCells().map((c) => (
                    <td key={c.id} className={`px-3 py-2 align-top ${c.column.id === "jabatan" ? "w-full md:w-auto" : ""} ${tampil(c.column.id)} ${["jumlah", "penghasilan", "tukin"].includes(c.column.id) ? "whitespace-nowrap tabular-nums" : ""}`}>
                      {flexRender(c.column.columnDef.cell, c.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-xs text-ink-2">
        Tukin CPNS adalah 80% dari tukin PNS kelas jabatannya. Tanda <span className="font-semibold">*</span> berarti kelas jabatannya
        masih perkiraan; <span className="font-semibold">—</span> berarti kelas jabatan formasi itu belum dipetakan dari dokumen resmi.
        Tukin bukan tambahan: penghasilan SSCASN sudah mencakup tunjangan, dan realisasi tukin mengikuti capaian kinerja bulanan.
      </p>

      <p className="text-xs text-ink-2">
        Makin sedikit prodi yang diterima, makin sempit kelompok pesaingnya. Ini petunjuk saja: jumlah pelamar sebenarnya juga dipengaruhi
        popularitas prodi, penempatan, dan penghasilan.
      </p>

      <p className="text-xs text-ink-2">
        Rasio keketatan dihitung dari jumlah pelamar yang Anda isikan sendiri (mis. dari pengumuman instansi atau BKN) dibagi kursi. Ini gambaran
        persaingan, bukan peluang lulus. Isian hanya disimpan di browser ini.
      </p>

      <section className="kartu">
        <h3 className="font-semibold">Kursi cocok per instansi</h3>
        <p className="mb-3 text-xs text-ink-2">Klik instansi untuk menyaring daftar. Angka kedua adalah total kebutuhan instansi untuk semua jurusan.</p>
        <ul className="grid gap-1">
          {perInstansi.map((i) => (
            <li key={i.instansi}>
              <button
                type="button"
                disabled={!i.punya}
                aria-pressed={filter.instansi === i.instansi}
                onClick={() => setFilter((f) => ({ ...f, instansi: f.instansi === i.instansi ? "" : i.instansi }))}
                className={`grid w-full cursor-pointer grid-cols-[7rem_minmax(0,1fr)_7rem] items-center gap-2 rounded-lg px-2 py-1 text-left text-sm transition-colors hover:bg-soft disabled:cursor-default disabled:opacity-60 disabled:hover:bg-transparent md:grid-cols-[15rem_minmax(0,1fr)_9rem] ${filter.instansi === i.instansi ? "bg-soft font-semibold" : ""}`}
                title={i.punya ? `${i.instansi}: ${i.kursi} dari ${i.totalKursi} kursi. Klik untuk menyaring.` : `${i.instansi}: tidak ada formasi untuk jurusan ini`}
              >
              <span className="truncate">{nama(i.instansi)}</span>
              <span className="h-3">
                <span className="block h-full rounded-r bg-brand" style={{ width: `${(i.kursi / terbesar) * 100}%` }} />
              </span>
              <span className="text-right tabular-nums">
                {i.punya ? i.kursi.toLocaleString("id-ID") : "tidak ada"}
                <span className="text-ink-2"> / {i.totalKursi.toLocaleString("id-ID")}</span>
              </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {tukin && <BagianTukinInstansi tukin={tukin} />}

      {terpilih && !panelSamping && (
        <PanelDetail key={terpilih.kunci} formasi={terpilih} hasil={terpilih.hasil} syarat={syarat[terpilih.instansi]} tukin={tukin} bintang={tombolBintang(terpilih)} tutup={() => setPilih(null)}>
          {detail(terpilih)}
        </PanelDetail>
      )}
    </div>
  );
}
