import { useState } from "react";
import { rentang, statusTahap, type StatusTahap, type Timeline } from "./jadwal.ts";

const STATUS: Record<StatusTahap, { teks: string; tanda: string; warna: string; bingkai: string }> = {
  selesai: { teks: "Selesai", tanda: "✓", warna: "bg-good text-surface", bingkai: "border-good" },
  berlangsung: { teks: "Berlangsung", tanda: "●", warna: "bg-warn text-surface", bingkai: "border-brand bg-soft" },
  nanti: { teks: "Akan datang", tanda: "○", warna: "bg-ink-2 text-surface", bingkai: "border-line" },
};

// ikon garis sederhana, dipilih dari kata pada nama tahap
const IKON: [RegExp, string][] = [
  [/sanggah$/i, "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z"],
  [/^pengumuman/i, "M3 11v2a1 1 0 0 0 1 1h3l9 5V5L7 10H4a1 1 0 0 0-1 1zM19 9a4 4 0 0 1 0 6"],
  [/pendaftaran|pengisian/i, "M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4"],
  [/administrasi/i, "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5"],
  [/./, "M3 5h18v11H3zM8 20h8M12 16v4"],
];

export function BagianTimeline({ data, hariIni }: { data: Timeline; hariIni: string }) {
  const [semua, setSemua] = useState(false);
  // di HP tampilkan beberapa tahap dulu, mulai dari yang belum selesai
  const mulai = Math.max(0, data.tahapan.findIndex((t) => statusTahap(t, hariIni) !== "selesai"));

  return (
    <>
      <div className="kartu p-3 md:p-6">
        <ol className="grid gap-3 md:grid-cols-4 md:gap-x-4 md:gap-y-6 lg:grid-cols-5">
          {data.tahapan.map((t, i) => {
            const s = statusTahap(t, hariIni);
            const l = STATUS[s];
            const ikon = IKON.find(([pola]) => pola.test(t.nama))![1];
            const diHp = semua || (i >= mulai && i < mulai + 5);
            return (
              <li
                key={`${t.nama}-${t.mulai}`}
                aria-current={s === "berlangsung" ? "step" : undefined}
                className={`relative gap-3 md:flex md:flex-col md:items-center md:text-center ${diHp ? "flex" : "hidden"}`}
              >
                <span className={`relative grid size-14 shrink-0 place-items-center rounded-2xl border-2 text-accent ${l.bingkai}`}>
                  <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d={ikon} />
                  </svg>
                  <span aria-hidden className={`absolute -top-2 -right-2 grid size-5 place-items-center rounded-full text-[10px] font-bold ${l.warna}`}>
                    {l.tanda}
                  </span>
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-accent md:mt-2">{t.nama}</p>
                  <p className="text-xs font-medium text-date">{rentang(t)}</p>
                  <p className="text-xs text-ink-2">{l.teks}</p>
                </div>
              </li>
            );
          })}
        </ol>
        <button type="button" className="tombol mt-3 w-full md:hidden" onClick={() => setSemua(!semua)} aria-expanded={semua}>
          {semua ? "Ringkas timeline" : `Lihat semua ${data.tahapan.length} tahap`}
        </button>
      </div>
      <p className="mt-2 text-center text-xs text-ink-2">
        {data.event}. Sumber: {data.sumber}. Jadwal dapat berubah, cek pengumuman resmi.
      </p>
    </>
  );
}
