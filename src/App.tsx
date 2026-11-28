import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { useEffect, useMemo, useState } from "react";
import { FormProfil, InputPelamar, judulJenis, Kolom, LABEL, LabelStatus, PanelDetail, rupiah, TombolTema } from "./bagian.tsx";
import { nilai, PROFIL_KOSONG, rasio, teksRasio, type Formasi, type Hasil, type Profil, type Status, type Syarat } from "./cocok.ts";

type Data = {
  formasi: { dicekPada: string; sumber: string; instansi: { instansi: string; totalKursi: number }[]; formasi: Formasi[] };
  syarat: { dibacaPada: string; pendaftaran: { mulai: string; tutup: string }; instansi: Record<string, Syarat> };
  riwayat: { waktu: string; perubahan: string[] }[];
};
type Baris = Formasi & { hasil: Hasil; pelamar: string; rasio: number | undefined };

const KUNCI_PROFIL = "profil-cpns";
const KUNCI_PELAMAR = "pelamar-cpns";
// Update manual dijalankan di GitHub: hanya akun yang punya akses tulis ke repo yang bisa.
// Situs statis tidak boleh menyimpan token, jadi tidak bisa memicu workflow sendiri.
const URL_WORKFLOW = "https://github.com/aamnnr/forcasn/actions/workflows/update-data.yml";
const DI_HP = ["jabatan", "jumlah", "status"];
const tampil = (id: string) => (DI_HP.includes(id) ? "" : "hidden md:table-cell");
const FILTER_KOSONG = { cari: "", instansi: "", jenis: "", status: "", gaji: "" };

const tanggal = (iso: string) =>
  new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
const waktuLengkap = (iso: string) =>
  `${tanggal(iso)} pukul ${new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" })} WIB`;
const selisih = (iso: string, kini: number) => {
  const menit = Math.max(0, Math.floor((kini - Date.parse(iso)) / 60_000));
  if (menit < 1) return "baru saja";
  if (menit < 60) return `${menit} menit lalu`;
  if (menit < 48 * 60) return `${Math.floor(menit / 60)} jam lalu`;
  return `${Math.floor(menit / (24 * 60))} hari lalu`;
};
const hariWIB = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });

function bacaProfil(): Profil {
  try {
    return { ...PROFIL_KOSONG, ...JSON.parse(localStorage.getItem(KUNCI_PROFIL) ?? "{}") };
  } catch {
    return PROFIL_KOSONG;
  }
}

async function muatData(): Promise<Data> {
  const ambil = async (nama: string) => {
    // parameter waktu melewati cache hosting supaya "Muat ulang data" benar-benar mengambil yang terbaru
    const res = await fetch(`./data/${nama}.json?t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`${nama}.json: HTTP ${res.status}`);
    return res.json();
  };
  const [formasi, syarat, riwayat] = await Promise.all([ambil("formasi"), ambil("syarat"), ambil("riwayat")]);
  return { formasi, syarat, riwayat };
}

function bacaPelamar(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(KUNCI_PELAMAR) ?? "{}") ?? {};
  } catch {
    return {};
  }
}

export default function App() {
  const [data, setData] = useState<Data | null>(null);
  const [galat, setGalat] = useState("");

  useEffect(() => {
    muatData()
      .then(setData)
      .catch((e: Error) => setGalat(e.message));
  }, []);

  if (galat) return <p className="p-6">Data gagal dimuat ({galat}). Coba muat ulang halaman.</p>;
  if (!data) return <p className="p-6 text-ink-2">Memuat data formasi…</p>;
  const muatUlang = async () => {
    const baru = await muatData();
    setData(baru);
    return baru.formasi.dicekPada !== data.formasi.dicekPada;
  };
  return <Dashboard data={data} muatUlang={muatUlang} />;
}

function PanelUpdate({ data, muatUlang }: { data: Data; muatUlang: () => Promise<boolean> }) {
  const [pesan, setPesan] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [kini, setKini] = useState(Date.now);

  useEffect(() => {
    const t = setInterval(() => setKini(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  const dicek = data.formasi.dicekPada;
  const berubah = data.riwayat[0]?.waktu;
  const basi = kini - Date.parse(dicek) > 36 * 3_600_000;

  const tekan = async () => {
    setSibuk(true);
    setPesan("");
    try {
      const adaBaru = await muatUlang();
      setKini(Date.now());
      setPesan(adaBaru ? "Data terbaru sudah dimuat." : "Belum ada data yang lebih baru.");
    } catch (e) {
      setPesan(`Gagal memuat: ${(e as Error).message}`);
    } finally {
      setSibuk(false);
    }
  };

  return (
    <div className="kartu flex flex-wrap items-center justify-between gap-3">
      <div className="text-sm">
        <p>
          Terakhir diperbarui: <time dateTime={dicek} className="font-semibold">{waktuLengkap(dicek)}</time>
          <span className="text-ink-2"> ({selisih(dicek, kini)})</span>
        </p>
        <p className="text-xs text-ink-2">
          {berubah ? `Isi formasi terakhir berubah ${waktuLengkap(berubah)}.` : "Isi formasi belum berubah sejak pengambilan pertama."}
          {" "}Otomatis tiap hari sekitar 06.00 WIB.
        </p>
        {basi && <p className="text-xs font-medium text-warn">! Lebih dari 36 jam belum diperbarui. Update otomatis mungkin gagal.</p>}
        <p className="text-xs text-ink-2" role="status">{pesan}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="tombol disabled:opacity-60" onClick={tekan} disabled={sibuk}>
          {sibuk ? "Memuat…" : "Muat ulang data"}
        </button>
        <a className="tombol" href={URL_WORKFLOW} target="_blank" rel="noreferrer" title="Buka GitHub, lalu tekan Run workflow. Hanya pemilik repo.">
          Update manual (pemilik) ↗
        </a>
      </div>
    </div>
  );
}

function Dashboard({ data, muatUlang }: { data: Data; muatUlang: () => Promise<boolean> }) {
  const [profil, setProfil] = useState(bacaProfil);
  const [filter, setFilter] = useState(FILTER_KOSONG);
  const [sorting, setSorting] = useState<SortingState>([{ id: "jumlah", desc: true }]);
  const [pilih, setPilih] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(KUNCI_PROFIL, JSON.stringify(profil));
    } catch {
      /* penyimpanan diblokir: profil hanya bertahan selama halaman terbuka */
    }
  }, [profil]);

  const [pelamar, setPelamar] = useState(bacaPelamar);
  useEffect(() => {
    try {
      localStorage.setItem(KUNCI_PELAMAR, JSON.stringify(pelamar));
    } catch {
      /* penyimpanan diblokir: isian hanya bertahan selama halaman terbuka */
    }
  }, [pelamar]);
  const isiPelamar = (kunci: string, nilaiBaru: string) => setPelamar((p) => ({ ...p, [kunci]: nilaiBaru }));

  const syarat = data.syarat.instansi;
  const nama = (i: string) => syarat[i]?.singkatan ?? i;
  const hariIni = hariWIB();

  const semua: Baris[] = useMemo(
    () =>
      data.formasi.formasi.map((f) => ({
        ...f,
        hasil: nilai(f, profil, syarat[f.instansi], hariIni),
        pelamar: pelamar[f.kunci] ?? "",
        rasio: rasio(pelamar[f.kunci], f.jumlah),
      })),
    [data, profil, syarat, hariIni, pelamar],
  );

  const baris = useMemo(() => {
    const q = filter.cari.trim().toLowerCase();
    return semua.filter(
      (b) =>
        (!q || `${b.instansi} ${nama(b.instansi)} ${b.jabatan} ${b.penempatan}`.toLowerCase().includes(q)) &&
        (!filter.instansi || b.instansi === filter.instansi) &&
        (!filter.jenis || b.jenis === filter.jenis) &&
        (!filter.status || b.hasil.status === filter.status) &&
        (!filter.gaji || (b.gajiMax ?? 0) >= Number(filter.gaji)),
    );
  }, [semua, filter]);

  const kolom = useMemo<ColumnDef<Baris>[]>(
    () => [
      { id: "instansi", header: "Instansi", accessorFn: (b) => nama(b.instansi) },
      {
        accessorKey: "jabatan",
        header: "Posisi",
        cell: ({ row }) => (
          <>
            <button type="button" className="cursor-pointer text-left font-medium text-accent underline-offset-2 hover:underline" onClick={() => setPilih(row.original.kunci)}>
              {row.original.jabatan}
            </button>
            {/* di layar kecil kolom lain disembunyikan, ringkasannya ditaruh di sini */}
            <p className="text-xs text-ink-2 md:hidden">
              {nama(row.original.instansi)} · {judulJenis(row.original.jenis)} · {row.original.penempatan} · {rupiah(row.original.gajiMin)} - {rupiah(row.original.gajiMax)}
            </p>
          </>
        ),
      },
      { accessorKey: "jenis", header: "Jenis", cell: ({ row }) => judulJenis(row.original.jenis) },
      { accessorKey: "jumlah", header: "Kursi", sortDescFirst: true },
      { accessorKey: "penempatan", header: "Penempatan" },
      { id: "gajiMin", header: "Gaji min", accessorFn: (b) => b.gajiMin ?? 0, cell: ({ row }) => rupiah(row.original.gajiMin), sortDescFirst: true },
      { id: "gajiMax", header: "Gaji max", accessorFn: (b) => b.gajiMax ?? 0, cell: ({ row }) => rupiah(row.original.gajiMax), sortDescFirst: true },
      {
        id: "rasio",
        header: "Pelamar / rasio",
        accessorFn: (b) => b.rasio,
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
    [syarat],
  );

  const tabel = useReactTable({
    data: baris,
    columns: kolom,
    state: { sorting },
    getRowId: (b) => b.kunci,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const total = (daftar: Baris[]) => daftar.reduce((n, b) => n + b.jumlah, 0);
  const sisaHari = Math.round((Date.parse(data.syarat.pendaftaran.tutup) - Date.parse(hariIni)) / 86_400_000);
  const perInstansi = data.formasi.instansi
    .map((i) => ({ ...i, kursi: total(baris.filter((b) => b.instansi === i.instansi)), punya: semua.some((b) => b.instansi === i.instansi) }))
    .sort((a, b) => b.kursi - a.kursi);
  const terbesar = Math.max(1, ...perInstansi.map((i) => i.kursi));
  const cocokInstansi = [...new Set(semua.map((b) => b.instansi))];
  const jenisAda = [...new Set(semua.map((b) => b.jenis))];
  const terpilih = semua.find((b) => b.kunci === pilih);
  // Pelamar hanya boleh memilih satu formasi, jadi yang dihitung adalah posisi (instansi + jabatan), bukan kursi.
  const bisa = semua.filter((b) => b.hasil.status === "memenuhi" || b.hasil.status === "cek");
  const posisi = new Set(bisa.map((b) => `${b.instansi}|${b.jabatan}`)).size;
  const penempatan = new Set(bisa.map((b) => `${b.instansi}|${b.jabatan}|${b.penempatan}`)).size;
  const bisaDihitung = bisa.length > 0 || !semua.some((b) => b.hasil.status === "belum");

  const angkaUtama = [
    { label: "Kursi sesuai filter", nilai: total(baris).toLocaleString("id-ID"), ket: `dari ${total(semua).toLocaleString("id-ID")} kursi` },
    {
      label: "Posisi yang bisa Anda lamar",
      nilai: bisaDihitung ? String(posisi) : "-",
      ket: !bisaDihitung
        ? "isi profil untuk menghitung"
        : posisi === 0
          ? "belum ada yang memenuhi"
          : `${penempatan} pilihan penempatan · pilih satu`,
    },
    { label: "Instansi cocok", nilai: String(cocokInstansi.length), ket: `dari ${data.formasi.instansi.length} instansi` },
    {
      label: "Pendaftaran",
      nilai: sisaHari > 0 ? `${sisaHari} hari` : sisaHari === 0 ? "Hari ini" : "Ditutup",
      ket: `${sisaHari > 0 ? "lagi, " : ""}tutup ${tanggal(data.syarat.pendaftaran.tutup)}`,
    },
  ];

  const aturFilter = (k: keyof typeof FILTER_KOSONG) => (e: { target: { value: string } }) =>
    setFilter((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-4 px-4 py-6">
      <header>
        <div className="flex items-start justify-between gap-3">
          <h1 className="min-w-0 text-2xl font-semibold text-balance">Formasi CPNS 2026 untuk S-1 Teknik Komputer</h1>
          <TombolTema />
        </div>
        <p className="mt-1 text-sm text-ink-2">
          Ringkasan syarat dibaca {tanggal(data.syarat.dibacaPada)}.
          Bukan situs resmi, selalu cocokkan dengan{" "}
          <a className="text-accent underline" href="https://sscasn.bkn.go.id/daftar-formasi/" target="_blank" rel="noreferrer">
            SSCASN
          </a>
          .
        </p>
      </header>

      <PanelUpdate data={data} muatUlang={muatUlang} />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {angkaUtama.map((a) => (
          <div key={a.label} className="kartu">
            <p className="text-sm text-ink-2">{a.label}</p>
            <p className="text-3xl font-semibold">{a.nilai}</p>
            <p className="text-xs text-ink-2">{a.ket}</p>
          </div>
        ))}
      </div>

      <FormProfil profil={profil} ubah={setProfil} />

      <div className="grid grid-cols-2 items-end gap-3 md:grid-cols-6">
        <div className="col-span-2 md:col-span-1">
          <Kolom label="Cari">
            <input className="isian" type="search" placeholder="Posisi, lokasi…" value={filter.cari} onChange={aturFilter("cari")} />
          </Kolom>
        </div>
        <Kolom label="Instansi">
          <select className="isian" value={filter.instansi} onChange={aturFilter("instansi")}>
            <option value="">Semua</option>
            {cocokInstansi.map((i) => (
              <option key={i} value={i}>{nama(i)}</option>
            ))}
          </select>
        </Kolom>
        <Kolom label="Jenis formasi">
          <select className="isian" value={filter.jenis} onChange={aturFilter("jenis")}>
            <option value="">Semua</option>
            {jenisAda.map((j) => (
              <option key={j} value={j}>{judulJenis(j)}</option>
            ))}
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
        <Kolom label="Gaji max minimal">
          <select className="isian" value={filter.gaji} onChange={aturFilter("gaji")}>
            <option value="">Semua</option>
            {[9, 11, 15, 18].map((g) => (
              <option key={g} value={g * 1_000_000}>{g} juta</option>
            ))}
          </select>
        </Kolom>
        <button type="button" className="tombol" onClick={() => setFilter(FILTER_KOSONG)}>
          Reset filter
        </button>
      </div>

      <p className="-mb-2 text-xs text-ink-2">
        Rasio keketatan dihitung dari jumlah pelamar yang Anda isikan sendiri (mis. dari pengumuman instansi atau BKN) dibagi kursi.
        Ini gambaran persaingan, bukan peluang lulus. Isian hanya disimpan di browser ini.
      </p>

      <section className="kartu overflow-x-auto p-0" aria-label="Daftar formasi">
        <table className="w-full text-left text-sm">
          <thead>
            {tabel.getHeaderGroups().map((g) => (
              <tr key={g.id} className="border-b border-line">
                {g.headers.map((h) => {
                  const arah = h.column.getIsSorted();
                  return (
                    <th key={h.id} className={`px-3 py-2 font-medium text-ink-2 ${tampil(h.column.id)}`} aria-sort={arah === "asc" ? "ascending" : arah === "desc" ? "descending" : "none"}>
                      <button type="button" className="cursor-pointer whitespace-nowrap" onClick={h.column.getToggleSortingHandler()}>
                        {flexRender(h.column.columnDef.header, h.getContext())}
                        {arah === "asc" ? " ↑" : arah === "desc" ? " ↓" : ""}
                      </button>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {tabel.getRowModel().rows.map((r) => (
              <tr key={r.original.kunci} className="border-b border-line last:border-0 hover:bg-page">
                {r.getVisibleCells().map((c) => (
                  <td key={c.id} className={`px-3 py-2 align-top ${c.column.id === "jabatan" ? "w-full md:w-auto" : ""} ${tampil(c.column.id)} ${["jumlah", "gajiMin", "gajiMax"].includes(c.column.id) ? "whitespace-nowrap tabular-nums" : ""}`}>
                    {flexRender(c.column.columnDef.cell, c.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {baris.length === 0 && <p className="p-4 text-sm text-ink-2">Tidak ada formasi dengan filter ini. Tekan Reset filter.</p>}
      </section>

      <section className="kartu">
        <h2 className="font-medium">Kursi cocok per instansi</h2>
        <p className="mb-3 text-xs text-ink-2">Mengikuti filter. Angka kedua adalah total kebutuhan instansi untuk semua jurusan.</p>
        <ul className="grid gap-2">
          {perInstansi.map((i) => (
            <li key={i.instansi} className="grid grid-cols-[7rem_minmax(0,1fr)_7rem] items-center gap-2 text-sm md:grid-cols-[15rem_minmax(0,1fr)_9rem]" title={`${i.instansi}: ${i.kursi} dari ${i.totalKursi} kursi`}>
              <span className="truncate">{syarat[i.instansi]?.singkatan ?? i.instansi}</span>
              <span className="h-3">
                <span className="block h-full rounded-r bg-accent" style={{ width: `${(i.kursi / terbesar) * 100}%` }} />
              </span>
              <span className="text-right tabular-nums">
                {i.punya ? i.kursi.toLocaleString("id-ID") : "tidak ada"}
                <span className="text-ink-2"> / {i.totalKursi.toLocaleString("id-ID")}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <details className="kartu">
        <summary className="cursor-pointer font-medium">Bandingkan syarat antarinstansi</summary>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-3xl text-left text-sm">
            <thead>
              <tr className="border-b border-line">
                <th className="py-2 pr-3" />
                {cocokInstansi.map((i) => (
                  <th key={i} className="py-2 pr-3 font-medium">{nama(i)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Object.keys(syarat[cocokInstansi[0]]?.ringkasan ?? {}).map((k) => (
                <tr key={k} className="border-b border-line align-top last:border-0">
                  <th className="py-2 pr-3 font-normal text-ink-2">{k}</th>
                  {cocokInstansi.map((i) => (
                    <td key={i} className="py-2 pr-3">{syarat[i]?.ringkasan[k] ?? "Belum diringkas"}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      <section className="kartu">
        <h2 className="mb-2 font-medium">Perubahan data</h2>
        {data.riwayat.length === 0 ? (
          <p className="text-sm text-ink-2">Belum ada perubahan sejak data pertama diambil.</p>
        ) : (
          <ul className="grid gap-2 text-sm">
            {data.riwayat.slice(0, 10).map((r) => (
              <li key={r.waktu}>
                <p className="font-medium">{tanggal(r.waktu)}</p>
                <ul className="list-disc pl-5">
                  {r.perubahan.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </section>

      {terpilih && (
        <PanelDetail key={terpilih.kunci} formasi={terpilih} hasil={terpilih.hasil} syarat={syarat[terpilih.instansi]} tutup={() => setPilih(null)}>
          <section className="text-sm">
            <h3 className="mb-1 font-medium">Persaingan</h3>
            <label className="flex items-center gap-2">
              Jumlah pelamar
              <InputPelamar nilai={terpilih.pelamar} label="Jumlah pelamar" simpan={(v) => isiPelamar(terpilih.kunci, v)} />
            </label>
            <p className="mt-1 text-ink-2">
              {terpilih.rasio === undefined ? "Isi jumlah pelamar untuk melihat rasio." : `Rasio ${teksRasio(terpilih.rasio)} (pelamar per kursi). Bukan peluang lulus.`}
            </p>
          </section>
        </PanelDetail>
      )}
    </div>
  );
}
