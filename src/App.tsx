import { useEffect, useMemo, useState, type ReactNode } from "react";
import { TombolTema } from "./bagian.tsx";
import { syaratDariDokumen } from "./dokumen.ts";
import { nilai, PROFIL_KOSONG, rasio, type Formasi, type Profil, type Syarat } from "./cocok.ts";
import { BagianFormasi, type Baris } from "./formasi.tsx";
import { rentang, statusTahap, type Timeline } from "./jadwal.ts";
import { TEKS_PANTAU, type Pemantauan } from "./pantau.ts";
import { BagianRiwayat } from "./riwayat-panel.tsx";
import { kunciBaruBerubah, type Riwayat } from "./riwayat.ts";
import { BagianTimeline } from "./timeline.tsx";

type Data = {
  formasi: { dicekPada: string; sumber: string; instansi: { instansi: string; totalKursi: number }[]; formasi: Formasi[] };
  syarat: { dibacaPada: string; pendaftaran: { mulai: string; tutup: string }; instansi: Record<string, Syarat> };
  riwayat: Riwayat;
  timeline: Timeline;
  pantau: Pemantauan | null;
};

const KUNCI_PROFIL = "profil-cpns";
const KUNCI_PELAMAR = "pelamar-cpns";
// Update manual dijalankan di GitHub: hanya akun yang punya akses tulis ke repo yang bisa.
// Situs statis tidak boleh menyimpan token, jadi tidak bisa memicu workflow sendiri.
const URL_WORKFLOW = "https://github.com/aamnnr/forcasn/actions/workflows/update-data.yml";
const URL_SSCASN = "https://sscasn.bkn.go.id/";
const MENU = [
  ["beranda", "Beranda"],
  ["timeline", "Timeline"],
  ["formasi", "Formasi"],
  ["syarat", "Syarat"],
] as const;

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

function bacaSimpanan<T>(kunci: string, awal: T): T {
  try {
    return { ...awal, ...JSON.parse(localStorage.getItem(kunci) ?? "{}") };
  } catch {
    return awal;
  }
}

function useSimpanan<T extends object>(kunci: string, awal: T) {
  const [isi, setIsi] = useState<T>(() => bacaSimpanan(kunci, awal));
  useEffect(() => {
    try {
      localStorage.setItem(kunci, JSON.stringify(isi));
    } catch {
      /* penyimpanan diblokir: isian hanya bertahan selama halaman terbuka */
    }
  }, [kunci, isi]);
  return [isi, setIsi] as const;
}

async function muatData(): Promise<Data> {
  const ambil = async (nama: string) => {
    // parameter waktu melewati cache hosting supaya "Muat ulang data" benar-benar mengambil yang terbaru
    const res = await fetch(`./data/${nama}.json?t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`${nama}.json: HTTP ${res.status}`);
    return res.json();
  };
  const [formasi, syarat, riwayat, timeline, pantau] = await Promise.all([
    ambil("formasi"),
    ambil("syarat"),
    ambil("riwayat"),
    ambil("timeline"),
    ambil("pengumuman").catch(() => null), // pemantauan bersifat tambahan, halaman tetap jalan tanpanya
  ]);
  for (const [nama, s] of Object.entries((syarat as Data["syarat"]).instansi)) {
    s.statusBerkas = (pantau as Pemantauan | null)?.instansi[nama]?.status;
  }
  return { formasi, syarat, riwayat, timeline, pantau };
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
  return <Halaman data={data} muatUlang={muatUlang} />;
}

/** Bagian yang sedang berada di dekat atas layar, dan apakah halaman sudah digulir jauh. */
function usePosisi() {
  const [posisi, setPosisi] = useState({ bagian: "beranda", jauh: false });
  useEffect(() => {
    const hitung = () => {
      let bagian: string = MENU[0][0];
      for (const [id] of MENU) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.35) bagian = id;
      }
      // di ujung bawah halaman, bagian terakhir dianggap aktif walau judulnya belum sampai atas
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) bagian = MENU[MENU.length - 1][0];
      const jauh = window.scrollY > 600;
      setPosisi((p) => (p.bagian === bagian && p.jauh === jauh ? p : { bagian, jauh }));
    };
    hitung();
    window.addEventListener("scroll", hitung, { passive: true });
    return () => window.removeEventListener("scroll", hitung);
  }, []);
  return posisi;
}

function Kepala({ aktif }: { aktif: string }) {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 px-4 py-2">
        <a href="#beranda" className="leading-tight transition-opacity hover:opacity-80">
          <span className="block text-xl font-bold">
            For<span className="text-accent">CASN</span>
          </span>
          <span className="block text-[10px] font-medium text-ink-2">Custom Rekap Formasi CASN 2026</span>
        </a>
        <nav aria-label="Menu" className="order-last flex w-full justify-between gap-1 pt-1 md:order-none md:mx-auto md:w-auto md:gap-6 md:pt-0">
          {MENU.map(([id, teks]) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={aktif === id ? "true" : undefined}
              className={`border-b-2 px-1 py-1 text-sm font-semibold transition-colors hover:border-brand/50 hover:text-accent ${aktif === id ? "border-brand text-accent" : "border-transparent"}`}
            >
              {teks}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <a className="tombol-utama hidden sm:block" href={URL_SSCASN} target="_blank" rel="noreferrer">
            SSCASN resmi ↗
          </a>
          <TombolTema />
        </div>
      </div>
    </header>
  );
}

function Hero({ data, hariIni }: { data: Data; hariIni: string }) {
  const { tutup } = data.syarat.pendaftaran;
  const sisa = Math.round((Date.parse(tutup) - Date.parse(hariIni)) / 86_400_000);
  const berjalan = data.timeline.tahapan.filter((t) => statusTahap(t, hariIni) === "berlangsung");
  const utama = berjalan.find((t) => /pendaftaran/i.test(t.nama)) ?? berjalan[0];
  return (
    <section id="beranda" className="latar-hero text-white">
      <div className="mx-auto grid max-w-6xl items-center gap-6 px-4 pt-10 pb-20 md:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <h1 className="text-3xl leading-tight font-bold text-balance md:text-4xl">Formasi CPNS 2026 untuk S-1 Teknik Komputer</h1>
          {utama && (
            <p className="mt-4 inline-block rounded-full border border-white/40 bg-white/15 px-4 py-1.5 text-sm font-semibold">
              Berlangsung: {utama.nama} · {rentang(utama)}
            </p>
          )}
          <p className="mt-3 max-w-xl text-sm text-white/90">
            Formasi, syarat, dan jadwal yang disaring untuk satu jurusan. Ini bukan situs resmi BKN. Selalu cocokkan dengan pengumuman resmi.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href="#formasi" className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-brand-tua transition hover:-translate-y-0.5 hover:shadow-lg motion-reduce:hover:translate-y-0">
              Lihat formasi
            </a>
            <a href={URL_SSCASN} target="_blank" rel="noreferrer" className="rounded-lg border border-white/60 px-4 py-2 text-sm font-semibold transition-colors hover:bg-white/20">
              Daftar di SSCASN resmi ↗
            </a>
          </div>
        </div>
        <div className="rounded-2xl border border-white/30 bg-white/15 p-5 text-center md:min-w-60">
          <p className="text-sm font-medium">{sisa >= 0 ? "Pendaftaran ditutup dalam" : "Pendaftaran"}</p>
          <p className="text-5xl font-bold">{sisa > 0 ? sisa : sisa === 0 ? "Hari ini" : "Ditutup"}</p>
          {sisa > 0 && <p className="text-sm font-medium">hari</p>}
          <p className="mt-1 text-xs text-white/90">{tanggal(tutup)}</p>
        </div>
      </div>
    </section>
  );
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
    <div className="kartu flex flex-wrap items-center justify-between gap-3 shadow-lg">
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
        <button type="button" className="tombol-utama disabled:opacity-60" onClick={tekan} disabled={sibuk}>
          {sibuk ? "Memuat…" : "Muat ulang data"}
        </button>
        <a className="tombol" href={URL_WORKFLOW} target="_blank" rel="noreferrer" title="Buka GitHub, lalu tekan Run workflow. Hanya pemilik repo.">
          Update manual (pemilik) ↗
        </a>
      </div>
    </div>
  );
}

function Bagian({ id, judul, children }: { id: string; judul: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`judul-${id}`}>
      <h2 id={`judul-${id}`} className="text-center text-2xl font-bold tracking-wide uppercase">
        {judul}
      </h2>
      <div aria-hidden className="mx-auto mt-2 mb-6 h-1 w-24 rounded-full bg-brand" />
      {children}
    </section>
  );
}

function Halaman({ data, muatUlang }: { data: Data; muatUlang: () => Promise<boolean> }) {
  const [profil, setProfil] = useSimpanan<Profil>(KUNCI_PROFIL, PROFIL_KOSONG);
  const [pelamar, setPelamar] = useSimpanan<Record<string, string>>(KUNCI_PELAMAR, {});
  const syarat = data.syarat.instansi;
  const hariIni = hariWIB();

  const semua: Baris[] = useMemo(() => {
    const berubah = kunciBaruBerubah(data.riwayat, Date.now());
    return data.formasi.formasi.map((f) => ({
        ...f,
        hasil: nilai(f, profil, syarat[f.instansi], hariIni),
        pelamar: pelamar[f.kunci] ?? "",
        rasio: rasio(pelamar[f.kunci], f.jumlah),
        baruBerubah: berubah.get(f.kunci),
      }));
  }, [data, profil, syarat, hariIni, pelamar]);
  const instansiCocok = [...new Set(semua.map((b) => b.instansi))];
  // instansi yang muncul di data tetapi pengumumannya belum diringkas di syarat.json
  const belumDiringkas = instansiCocok.filter((i) => !syarat[i]);
  const barisSyarat = Object.keys(instansiCocok.map((i) => syarat[i]).find(Boolean)?.ringkasan ?? {});
  const dokumenKhusus = (i: string) => syaratDariDokumen(semua.filter((b) => b.instansi === i).flatMap((b) => b.dokumen)).join(", ") || "Tidak ada yang dikenali";

  const { bagian, jauh } = usePosisi();

  return (
    <>
      <Kepala aktif={bagian} />
      <main>
        <Hero data={data} hariIni={hariIni} />
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-12 px-4 pb-12">
          <div className="-mt-12">
            <PanelUpdate data={data} muatUlang={muatUlang} />
            {belumDiringkas.length > 0 && (
              <div className="kartu mt-3 border-warn" role="status">
                <p className="text-sm font-semibold text-warn">! Instansi baru, pengumuman belum diringkas</p>
                <ul className="mt-1 grid gap-0.5 text-sm">
                  {belumDiringkas.map((i) => (
                    <li key={i}>
                      <span className="font-medium">{i}</span>
                      <span className="text-ink-2"> · {semua.filter((b) => b.instansi === i).length} formasi · dokumen khusus: {dokumenKhusus(i)}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-1 text-xs text-ink-2">Batas IPK, akreditasi, dan jenis SKB belum tersedia. Cek pengumuman resmi instansinya.</p>
              </div>
            )}
          </div>

          <Bagian id="timeline" judul="Timeline Pengadaan">
            <BagianTimeline data={data.timeline} hariIni={hariIni} />
          </Bagian>

          <Bagian id="formasi" judul="Daftar Formasi">
            <BagianFormasi
              semua={semua}
              syarat={syarat}
              semuaInstansi={data.formasi.instansi}
              profil={profil}
              ubahProfil={setProfil}
              isiPelamar={(kunci, v) => setPelamar((p) => ({ ...p, [kunci]: v }))}
            />
          </Bagian>

          <Bagian id="syarat" judul="Syarat Instansi">
            <div className="kartu overflow-x-auto p-0">
              <table className="w-full min-w-3xl text-left text-sm">
                <thead className="bg-soft">
                  <tr>
                    <th className="px-3 py-2.5" />
                    {instansiCocok.map((i) => (
                      <th key={i} className="px-3 py-2.5 font-semibold">{syarat[i]?.singkatan ?? i}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {barisSyarat.map((k) => (
                    <tr key={k} className="border-t border-line align-top transition-colors hover:bg-soft">
                      <th className="px-3 py-2 font-medium text-ink-2">{k}</th>
                      {instansiCocok.map((i) => (
                        <td key={i} className="px-3 py-2">{syarat[i]?.ringkasan[k] ?? "Belum diringkas"}</td>
                      ))}
                    </tr>
                  ))}
                  <tr className="border-t border-line align-top transition-colors hover:bg-soft">
                    <th className="px-3 py-2 font-medium text-ink-2">
                      Dokumen khusus <span className="block text-xs font-normal">otomatis</span>
                    </th>
                    {instansiCocok.map((i) => (
                      <td key={i} className="px-3 py-2">{dokumenKhusus(i)}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-center text-xs text-ink-2">Ringkasan dibaca {tanggal(data.syarat.dibacaPada)} dan diperbarui manual.</p>

            {data.pantau && (
              <div className="kartu mt-4">
                <h3 className="font-semibold">Pemantauan file pengumuman</h3>
                <p className="mb-2 text-xs text-ink-2">
                  Dicek {waktuLengkap(data.pantau.dicekPada)}. Hanya file yang tercantum yang dibandingkan; revisi yang terbit sebagai file baru tidak
                  terdeteksi.
                </p>
                <ul className="grid gap-1.5 text-sm">
                  {Object.entries(data.pantau.instansi).map(([nama, p]) => (
                    <li key={nama} className="flex flex-wrap items-baseline justify-between gap-x-3 border-b border-line pb-1.5 last:border-0">
                      <a className="font-medium text-accent hover:underline" href={p.berkas[0]?.url} target="_blank" rel="noreferrer">
                        {syarat[nama]?.singkatan ?? nama}
                      </a>
                      <span className={p.status === "sama" ? "text-good" : "font-medium text-warn"}>
                        {p.status === "sama" ? "✓ " : "! "}
                        {TEKS_PANTAU[p.status]}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <BagianRiwayat riwayat={data.riwayat} tanggal={tanggal} singkatan={(i) => syarat[i]?.singkatan ?? i} />
          </Bagian>
        </div>
      </main>
      {jauh && (
        <a
          href="#beranda"
          aria-label="Kembali ke atas"
          title="Kembali ke atas"
          className="fixed right-4 bottom-4 z-10 grid size-11 place-items-center rounded-full bg-brand-tua text-white shadow-lg transition hover:-translate-y-0.5 hover:brightness-110"
        >
          ↑
        </a>
      )}
      <footer className="bg-brand-tua px-4 py-6 text-center text-sm text-white">
        <p className="font-semibold">ForCASN · rekap tidak resmi</p>
        <p className="text-white/90">
          Tidak berafiliasi dengan BKN atau instansi mana pun. Data formasi diambil dari{" "}
          <a className="underline" href={URL_SSCASN} target="_blank" rel="noreferrer">
            SSCASN
          </a>
          .
        </p>
      </footer>
    </>
  );
}
