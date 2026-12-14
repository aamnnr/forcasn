// Komponen pendukung: label status, formulir profil, panel detail.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { syaratDariDokumen } from "./dokumen.ts";
import { TEKS_PANTAU } from "./pantau.ts";
import { rapikanLokasi } from "./riwayat.ts";
import { cakupan, JENIS_JABATAN, jenisJabatan, jenisSkb, jenjangJabatan, PROFIL_KOSONG, rapikanProdi, SKB, skbUntuk, type Formasi, type Hasil, type Profil, type Status, type Syarat } from "./cocok.ts";
import { tukinFormasi, type Tukin } from "./tukin.ts";

export const angkaJt = (n: number) => (n / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 });

export const rupiah = (n: number | null) => (n === null ? "-" : `${angkaJt(n)} jt`);

/** "6,3–8,7 jt": rentang lebih ringkas daripada menulis "jt" dua kali. */
export const rentangRupiah = (a: number | null, b: number | null) =>
  a === null || b === null ? "-" : `${angkaJt(a)}–${angkaJt(b)} jt`;

export const judulJenis = (s: string) => s.toLowerCase().replace(/(^|[\s/])\w/g, (c) => c.toUpperCase());

export const LABEL: Record<Status, { teks: string; tanda: string; warna: string }> = {
  memenuhi: { teks: "Memenuhi", tanda: "✓", warna: "text-good" },
  cek: { teks: "Cek syarat", tanda: "!", warna: "text-warn" },
  tidak: { teks: "Tidak memenuhi", tanda: "✕", warna: "text-bad" },
  belum: { teks: "Isi profil", tanda: "?", warna: "text-ink-2" },
};

export function LabelStatus({ status }: { status: Status }) {
  const l = LABEL[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap ${l.warna}`}>
      <span aria-hidden className="grid size-4 place-items-center rounded-full border border-current text-[10px]">
        {l.tanda}
      </span>
      {l.teks}
    </span>
  );
}

/** Badge jenis jabatan: fungsional berjenjang, pelaksana tanpa jenjang. */
export function LabelJabatan({ kode, nama, kelas = "" }: { kode?: string; nama: string; kelas?: string }) {
  const jenis = jenisJabatan(kode, nama);
  const warna =
    jenis === "fungsional" ? "border-brand text-accent" : jenis === "pelaksana" ? "border-line text-ink-2" : "border-warn text-warn";
  return (
    <span className={`inline-flex items-center rounded-md border px-1.5 py-0.5 font-semibold whitespace-nowrap ${warna} ${kelas}`}>
      {JENIS_JABATAN[jenis]}
    </span>
  );
}

/** Isian disimpan saat kursor keluar atau Enter, supaya baris tidak berpindah urutan selagi diketik. */
export function InputPelamar({ nilai, label, simpan }: { nilai: string; label: string; simpan: (v: string) => void }) {
  const [draf, setDraf] = useState(nilai);
  useEffect(() => setDraf(nilai), [nilai]);
  return (
    <input
      className="isian max-w-24"
      inputMode="numeric"
      placeholder="pelamar"
      aria-label={label}
      value={draf}
      onChange={(e) => setDraf(e.target.value.replace(/\D/g, ""))}
      onBlur={() => draf !== nilai && simpan(draf)}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
    />
  );
}

export function TombolTema() {
  const [tema, setTema] = useState(
    () => document.documentElement.dataset.theme ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"),
  );
  const ganti = () => {
    const baru = tema === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = baru;
    try {
      localStorage.setItem("tema-cpns", baru);
    } catch {
      /* penyimpanan diblokir: pilihan tema tidak diingat */
    }
    setTema(baru);
  };
  const keterangan = tema === "dark" ? "Ganti ke tema terang" : "Ganti ke tema gelap";
  return (
    <button type="button" className="tombol grid size-9 shrink-0 place-items-center p-0" onClick={ganti} aria-label={keterangan} title={keterangan}>
      <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {tema === "dark" ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </>
        ) : (
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        )}
      </svg>
    </button>
  );
}

export function Kolom({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid min-w-0 gap-1 text-xs text-ink-2">
      {label}
      {children}
    </label>
  );
}

const AKREDITASI = (
  <>
    <option value="">Pilih</option>
    <option value="3">A / Unggul</option>
    <option value="2">B / Baik Sekali</option>
    <option value="1">C / Baik</option>
  </>
);

export function FormProfil({ profil, ubah }: { profil: Profil; ubah: (p: Profil) => void }) {
  const set = <K extends keyof Profil>(k: K, v: Profil[K]) => ubah({ ...profil, [k]: v });
  return (
    <details className="kartu" open={profil.ipk === ""}>
      <summary className="-m-2 rounded-lg p-2 font-medium transition-colors hover:bg-soft hover:text-accent">
        Profil Anda
        <span className="ml-2 text-sm font-normal text-ink-2">disimpan hanya di browser ini · klik untuk buka atau tutup</span>
      </summary>
      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kolom label="IPK">
          <input className="isian" inputMode="decimal" placeholder="mis. 3,25" value={profil.ipk} onChange={(e) => set("ipk", e.target.value)} />
        </Kolom>
        <Kolom label="Tanggal lahir">
          <input className="isian" type="date" value={profil.tanggalLahir} onChange={(e) => set("tanggalLahir", e.target.value)} />
        </Kolom>
        <Kolom label="Akreditasi kampus">
          <select className="isian" value={profil.akreditasiPT} onChange={(e) => set("akreditasiPT", e.target.value)}>
            {AKREDITASI}
          </select>
        </Kolom>
        <Kolom label="Akreditasi prodi">
          <select className="isian" value={profil.akreditasiProdi} onChange={(e) => set("akreditasiProdi", e.target.value)}>
            {AKREDITASI}
          </select>
        </Kolom>
        <Kolom label="TOEFL PBT">
          <input className="isian" inputMode="numeric" placeholder="mis. 500" value={profil.toefl} onChange={(e) => set("toefl", e.target.value)} />
        </Kolom>
        <Kolom label="Jenis kelamin">
          <select className="isian" value={profil.jenisKelamin} onChange={(e) => set("jenisKelamin", e.target.value)}>
            <option value="">Pilih</option>
            <option value="L">Pria</option>
            <option value="P">Wanita</option>
          </select>
        </Kolom>
        <Kolom label="Tinggi badan (cm)">
          <input className="isian" inputMode="numeric" value={profil.tinggi} onChange={(e) => set("tinggi", e.target.value)} />
        </Kolom>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        {(
          [
            ["cumlaude", "Lulus cum laude"],
            ["papua", "Putra/putri Papua"],
            ["disabilitas", "Penyandang disabilitas"],
          ] as const
        ).map(([k, teks]) => (
          <label key={k} className="flex items-center gap-1.5">
            <input type="checkbox" checked={profil[k]} onChange={(e) => set(k, e.target.checked)} />
            {teks}
          </label>
        ))}
        <button type="button" className="tombol ml-auto" onClick={() => ubah(PROFIL_KOSONG)}>
          Kosongkan
        </button>
      </div>
    </details>
  );
}

/** Bintang untuk menyimpan formasi ke daftar pilihan; dipakai di kartu, tabel, dan detail. */
export function TombolBintang({ aktif, ubah, label, kelas = "" }: { aktif: boolean; ubah: () => void; label: string; kelas?: string }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        ubah();
      }}
      aria-pressed={aktif}
      aria-label={`${aktif ? "Hapus dari pilihan saya" : "Simpan ke pilihan saya"}: ${label}`}
      title={aktif ? "Hapus dari pilihan saya" : "Simpan ke pilihan saya"}
      className={`grid size-9 shrink-0 cursor-pointer place-items-center rounded-full transition hover:scale-110 hover:bg-soft motion-reduce:hover:scale-100 ${aktif ? "text-warn" : "text-ink-2 hover:text-warn"} ${kelas}`}
    >
      <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill={aktif ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
        <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z" />
      </svg>
    </button>
  );
}

type PropDetail = { formasi: Formasi; hasil: Hasil; syarat: Syarat | undefined; tukin?: Tukin | null; children?: ReactNode; bintang?: ReactNode };

export function IsiDetail({ formasi, hasil, syarat, tukin, children, aksi, bintang }: PropDetail & { aksi?: ReactNode }) {
  const jenis = jenisJabatan(formasi.kodeJabatan, formasi.jabatan);
  const jenjang = jenjangJabatan(formasi.jabatan);
  const labelJabatan =
    jenis === "lainnya" ? JENIS_JABATAN.lainnya : `${JENIS_JABATAN[jenis]}${jenjang ? ` (${jenjang})` : ""}`;
  const t = tukinFormasi(tukin, formasi.instansi, formasi.jabatan);
  const skb = skbUntuk(syarat, formasi);
  return (
    <div className="grid gap-4 p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-accent">{formasi.instansi}</p>
          <h2 className="text-lg font-semibold text-balance">{formasi.jabatan}</h2>
        </div>
        {(bintang || aksi) && (
          <div className="flex shrink-0 items-center gap-1">
            {bintang}
            {aksi}
          </div>
        )}
      </div>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        {[
          ["Jenis formasi", judulJenis(formasi.jenis)],
          ["Jenis jabatan", labelJabatan],
          ["Jumlah kebutuhan", `${formasi.jumlah} kursi`],
          ["Penempatan", rapikanLokasi(formasi.penempatan)],
          ["Penghasilan (SSCASN)", rentangRupiah(formasi.gajiMin, formasi.gajiMax)],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-ink-2">{k}</dt>
            <dd className="font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      <section className="text-sm">
        <h3 className="mb-1 font-medium">
          Tukin <span className="text-sm font-normal text-ink-2">(komponen, bukan tambahan)</span>
        </h3>
        {t.jenis === "nominal" ? (
          <>
            <p>
              <span className="font-semibold">{rupiah(t.cpns)}</span> untuk CPNS (80%)
              <span className="text-ink-2"> · PNS {rupiah(t.pns)} · kelas jabatan {t.kelas}</span>
            </p>
            {t.status === "perkiraan" && (
              <p className="text-xs font-medium text-warn">Kelas jabatan masih perkiraan, belum ada dokumen resmi yang menyebutkannya.</p>
            )}
            {t.dasar && <p className="text-xs text-ink-2">{t.dasar}</p>}
          </>
        ) : (
          <p className="text-ink-2">Belum tersedia. Kelas jabatan formasi ini belum dipetakan dari dokumen resmi instansi.</p>
        )}
        {t.sumber.length > 0 && (
          <ul className="mt-1 grid gap-0.5 text-xs">
            {t.sumber.map((s) => (
              <li key={s.url}>
                <a className="text-accent underline" href={s.url} target="_blank" rel="noreferrer">
                  {s.judul}
                </a>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-1 text-xs text-ink-2">
          Penghasilan SSCASN sudah mencakup tunjangan, jadi jangan dijumlahkan dengan tukin. Realisasi tukin mengikuti capaian kinerja bulanan.
        </p>
      </section>
      <section>
        <LabelStatus status={hasil.status} />
        <ul className="mt-1 list-disc pl-5 text-sm">
          {hasil.alasan.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      </section>
      {formasi.pendidikan && (
        <section>
          <h3 className="mb-1 font-medium">
            Pendidikan yang diterima <span className="text-sm font-normal text-ink-2">({cakupan(formasi.pendidikan)?.teks})</span>
          </h3>
          <ul className="flex flex-wrap gap-1.5 text-xs">
            {formasi.pendidikan.map((p) => (
              <li key={p} className={`rounded-md border px-2 py-0.5 ${p === "S-1 TEKNIK KOMPUTER" ? "border-brand bg-soft font-semibold text-accent" : "border-line"}`}>
                {rapikanProdi(p)}
              </li>
            ))}
          </ul>
        </section>
      )}
      {!syarat && (
        <p className="rounded-lg border border-warn px-3 py-2 text-sm font-medium text-warn">
          ! Pengumuman instansi ini belum diringkas. Batas IPK, akreditasi, dan jenis SKB belum tersedia.
        </p>
      )}
      {syaratDariDokumen(formasi.dokumen).length > 0 && (
        <section className="text-sm">
          <h3 className="mb-1 text-base font-medium">Dokumen khusus</h3>
          <ul className="flex flex-wrap gap-1.5">
            {syaratDariDokumen(formasi.dokumen).map((s) => (
              <li key={s} className="rounded-md border border-warn px-2 py-0.5 text-xs font-semibold text-warn">
                {s}
              </li>
            ))}
          </ul>
          <p className="mt-1 text-xs text-ink-2">Dikenali otomatis dari daftar dokumen SSCASN.</p>
        </section>
      )}
      {syarat?.statusBerkas === "berubah" && (
        <p className="rounded-lg border border-warn px-3 py-2 text-sm font-medium text-warn">! {TEKS_PANTAU.berubah}.</p>
      )}
      {skb && (
        <section className="text-sm">
          <h3 className="mb-1 text-base font-medium">
            Seleksi Kompetensi Bidang <span className="text-sm font-normal text-ink-2">({SKB[jenisSkb(syarat, formasi)]})</span>
          </h3>
          {skb.bobotAkhir && <p className="text-ink-2">Bobot SKB {skb.bobotAkhir}% dari nilai akhir.</p>}
          <ul className="mt-1 grid gap-1">
            {skb.komponen.map((k) => (
              <li key={k.nama} className="flex items-baseline justify-between gap-3 border-b border-line pb-1 last:border-0">
                <span>
                  {k.nama}
                  {k.gugur && <span className="ml-2 rounded border border-bad px-1.5 text-xs font-semibold text-bad">menggugurkan</span>}
                  {k.ket && <span className="block text-xs text-ink-2">{k.ket}</span>}
                </span>
                {k.bobot !== null && <span className="font-semibold tabular-nums">{k.bobot}%</span>}
              </li>
            ))}
          </ul>
          {skb.catatan && <p className="mt-1 text-ink-2">{skb.catatan}</p>}
        </section>
      )}
      {children}
      {syarat && (
        <section>
          <h3 className="mb-1 font-medium">Syarat instansi</h3>
          <dl className="grid gap-2 text-sm">
            {Object.entries(syarat.ringkasan).map(([k, v]) => (
              <div key={k}>
                <dt className="text-ink-2">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {formasi.uraian && (
        <section>
          <h3 className="mb-1 font-medium">Uraian tugas</h3>
          <p className="text-sm">{formasi.uraian}</p>
        </section>
      )}
      <section>
        <h3 className="mb-1 font-medium">Dokumen yang diunggah</h3>
        <ul className="list-disc pl-5 text-sm">
          {formasi.dokumen.map((d, i) => (
            <li key={i}>{d}</li>
          ))}
        </ul>
      </section>
      {syarat && (
        <section>
          <h3 className="mb-1 font-medium">File dari instansi</h3>
          <ul className="grid gap-1 text-sm">
            {syarat.tautan.map((t) => (
              <li key={t.url}>
                <a className="text-accent underline" href={t.url} target="_blank" rel="noreferrer">
                  {t.judul}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export function PanelDetail({ tutup, ...isi }: PropDetail & { tutup: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onClose={tutup}
      onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-lg border-l border-line bg-surface p-0 text-ink backdrop:bg-black/50"
      aria-label="Detail formasi"
    >
      <IsiDetail
        {...isi}
        aksi={
          <button type="button" className="tombol" onClick={() => ref.current?.close()}>
            Tutup
          </button>
        }
      />
    </dialog>
  );
}
