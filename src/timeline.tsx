// Timeline bernomor. Desktop: baris dibaca kiri ke kanan, lalu garis balik ke awal baris berikutnya.
// HP: satu kolom dari atas ke bawah.
import { useEffect, useState } from "react";
import { keteranganTahap, rentang, statusTahap, type StatusTahap, type Timeline } from "./jadwal.ts";

const STATUS: Record<StatusTahap, { teks: string; nomor: string; label: string; kotak: string; garis: string }> = {
  selesai: {
    teks: "Selesai",
    nomor: "border-good bg-good text-surface",
    label: "bg-good text-surface",
    kotak: "border-transparent",
    garis: "border-good",
  },
  berlangsung: {
    teks: "Sedang berjalan",
    nomor: "border-brand-tua bg-brand-tua text-white ring-4 ring-brand/30",
    label: "bg-brand-tua text-white",
    kotak: "border-brand bg-soft",
    garis: "border-brand",
  },
  nanti: {
    teks: "Belum dimulai",
    nomor: "border-ink-2/50 bg-surface text-ink-2",
    label: "border border-ink-2/40 text-ink-2",
    kotak: "border-transparent",
    garis: "border-ink-2/40",
  },
};
const URUTAN_STATUS: StatusTahap[] = ["selesai", "berlangsung", "nanti"];

/** Jumlah kolom menurut lebar layar; 1 berarti daftar tegak. */
function useKolom() {
  const hitung = () => (matchMedia("(min-width: 1024px)").matches ? 5 : matchMedia("(min-width: 768px)").matches ? 3 : 1);
  const [kolom, setKolom] = useState(hitung);
  useEffect(() => {
    const ubah = () => setKolom(hitung());
    window.addEventListener("resize", ubah);
    return () => window.removeEventListener("resize", ubah);
  }, []);
  return kolom;
}

export function BagianTimeline({ data, hariIni }: { data: Timeline; hariIni: string }) {
  const kolom = useKolom();
  const [semua, setSemua] = useState(false);
  const tahap = data.tahapan.map((t, i) => ({ ...t, nomor: i + 1, status: statusTahap(t, hariIni) }));
  type Item = (typeof tahap)[number];

  const isi = (t: Item) => (
    <>
      <p className="text-sm font-semibold">{t.nama}</p>
      <p className="text-xs font-semibold text-date">{rentang(t)}</p>
      <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS[t.status].label}`}>
        {t.status === "selesai" ? "✓ " : ""}
        {STATUS[t.status].teks}
      </span>
      <p className="mt-0.5 text-xs text-ink-2">{keteranganTahap(t, hariIni)}</p>
    </>
  );

  const nomor = (t: Item) => (
    <span className={`relative z-10 grid size-11 shrink-0 place-items-center rounded-full border-2 text-base font-bold transition-transform group-hover:scale-110 motion-reduce:transition-none ${STATUS[t.status].nomor}`}>
      {/* denyut halus hanya pada tahap yang sedang berjalan */}
      {t.status === "berlangsung" && <span aria-hidden className="absolute inset-0 rounded-full bg-brand/40 motion-safe:animate-ping" />}
      <span className="relative">{t.nomor}</span>
    </span>
  );

  let badan;
  if (kolom === 1) {
    // di HP tampilkan beberapa tahap dulu, mulai dari yang belum selesai
    const mulai = Math.max(0, tahap.findIndex((t) => t.status !== "selesai"));
    const tampil = semua ? tahap : tahap.slice(mulai, mulai + 5);
    badan = (
      <>
        <ol>
          {tampil.map((t, i) => (
            <li key={t.nomor} aria-current={t.status === "berlangsung" ? "step" : undefined} className="group relative flex gap-3 pb-4 last:pb-0">
              {/* garis turun menuju tahap berikutnya, dengan kepala panah */}
              {i < tampil.length - 1 && (
                <span aria-hidden className={`absolute top-11 bottom-0 left-[1.3rem] border-l-2 ${STATUS[tampil[i + 1].status].garis}`}>
                  <span className={`absolute bottom-0.5 -left-[5px] size-2 rotate-45 border-r-2 border-b-2 ${STATUS[tampil[i + 1].status].garis}`} />
                </span>
              )}
              {nomor(t)}
              <div className={`min-w-0 flex-1 rounded-xl border p-2 ${STATUS[t.status].kotak}`}>{isi(t)}</div>
            </li>
          ))}
        </ol>
        <button type="button" className="tombol mt-3 w-full" onClick={() => setSemua(!semua)} aria-expanded={semua}>
          {semua ? "Ringkas timeline" : `Lihat semua ${tahap.length} tahap`}
        </button>
      </>
    );
  } else {
    const baris: Item[][] = [];
    for (let i = 0; i < tahap.length; i += kolom) baris.push(tahap.slice(i, i + kolom));
    const tengah = `${50 / kolom}%`; // pusat kolom pertama dan terakhir
    const grid = { gridTemplateColumns: `repeat(${kolom}, minmax(0, 1fr))` };
    badan = (
      <ol>
        {baris.map((isiBaris, b) => (
          <li key={isiBaris[0].nomor}>
            <ol className="grid" style={grid} start={isiBaris[0].nomor}>
              {isiBaris.map((t, k) => (
                <li key={t.nomor} aria-current={t.status === "berlangsung" ? "step" : undefined} className="group relative flex flex-col items-center px-1.5 text-center">
                  {/* panah ke tahap di sebelah kanan, digambar dari pusat nomor ke pusat nomor berikutnya */}
                  {k < isiBaris.length - 1 && (
                    <span aria-hidden className={`absolute top-[1.3rem] left-[calc(50%+1.9rem)] w-[calc(100%-3.8rem)] border-t-2 ${STATUS[isiBaris[k + 1].status].garis}`}>
                      <span className={`absolute -top-[5px] right-0 size-2 rotate-45 border-t-2 border-r-2 ${STATUS[isiBaris[k + 1].status].garis}`} />
                    </span>
                  )}
                  {nomor(t)}
                  <div className={`mt-2 w-full flex-1 rounded-xl border p-2 transition-colors group-hover:bg-soft ${STATUS[t.status].kotak}`}>{isi(t)}</div>
                </li>
              ))}
            </ol>
            {b < baris.length - 1 && (() => {
              const g = STATUS[baris[b + 1][0].status].garis;
              return (
                // garis balik: turun dari nomor terakhir, ke kiri, lalu turun ke awal baris berikutnya
                <div aria-hidden className="relative h-9">
                  <span className={`absolute top-1 h-4 rounded-br-xl border-r-2 border-b-2 ${g}`} style={{ right: tengah, left: "50%" }} />
                  <span className={`absolute top-5 h-4 rounded-tl-xl border-t-2 border-l-2 ${g}`} style={{ left: tengah, right: "50%", marginTop: "-2px" }} />
                  <span className={`absolute bottom-1 size-2 -translate-x-[3px] rotate-45 border-r-2 border-b-2 ${g}`} style={{ left: tengah }} />
                </div>
              );
            })()}
          </li>
        ))}
      </ol>
    );
  }

  return (
    <>
      <ul className="mb-3 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm" aria-label="Keterangan status">
        {URUTAN_STATUS.map((s) => (
          <li key={s} className="flex items-center gap-2">
            <span aria-hidden className={`size-3.5 rounded-full border-2 ${STATUS[s].nomor.replace(/ring-\S+/g, "")}`} />
            <span className="font-medium">{STATUS[s].teks}</span>
            <span className="text-ink-2">({tahap.filter((t) => t.status === s).length})</span>
          </li>
        ))}
      </ul>
      <div className="kartu p-3 md:p-6">{badan}</div>
      <p className="mt-2 text-center text-xs text-ink-2">
        {data.event}. Sumber: {data.sumber}. Jadwal dapat berubah, cek pengumuman resmi.
      </p>
    </>
  );
}
