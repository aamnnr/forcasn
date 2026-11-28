// Perubahan data: tiga tanggal terakhir di halaman, riwayat lengkap di panel samping.
import { useEffect, useRef, useState } from "react";
import { namaPendek, NAMA_PERUBAHAN, ringkasan, urai, type JenisPerubahan, type Perubahan, type Riwayat } from "./riwayat.ts";

const DI_HALAMAN = 3;
const BARIS_AWAL = 5;

type Hari = { waktu: string; perubahan: Perubahan[] };
type Bantu = { tanggal: (iso: string) => string; singkatan: (instansi: string) => string };

function DaftarPerubahan({ perubahan, singkatan }: { perubahan: Perubahan[]; singkatan: Bantu["singkatan"] }) {
  const [semua, setSemua] = useState(false);
  const tampil = semua ? perubahan : perubahan.slice(0, BARIS_AWAL);
  return (
    <>
      <ul className="grid gap-1.5 px-3 py-2">
        {tampil.map((p, i) => (
          <li key={i} className="text-sm">
            <span className="font-medium">{p.aksi}</span>
            {p.kunci && <span className="block text-xs text-ink-2">{namaPendek(p.kunci, singkatan)}</span>}
          </li>
        ))}
      </ul>
      {perubahan.length > BARIS_AWAL && (
        <button type="button" className="tombol mx-3 mb-2 py-1 text-xs" onClick={() => setSemua(!semua)} aria-expanded={semua}>
          {semua ? "Ringkas" : `Tampilkan ${perubahan.length - BARIS_AWAL} lainnya`}
        </button>
      )}
    </>
  );
}

function PerTanggal({ hari, terbuka, tanggal, singkatan }: { hari: Hari[]; terbuka: boolean } & Bantu) {
  return (
    <div className="grid gap-2">
      {hari.map((h, i) => (
        <details key={h.waktu} open={terbuka && i === 0} className="rounded-xl border border-line">
          <summary className="flex flex-wrap items-baseline justify-between gap-x-3 rounded-xl px-3 py-2 transition-colors hover:bg-soft">
            <span className="text-sm font-semibold">{tanggal(h.waktu)}</span>
            <span className="text-xs text-ink-2">{ringkasan(h.perubahan)}</span>
          </summary>
          <DaftarPerubahan perubahan={h.perubahan} singkatan={singkatan} />
        </details>
      ))}
    </div>
  );
}

function PanelLengkap({ hari, tutup, ...bantu }: { hari: Hari[]; tutup: () => void } & Bantu) {
  const ref = useRef<HTMLDialogElement>(null);
  const [saring, setSaring] = useState<JenisPerubahan | "">("");
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);
  const jenisAda = (Object.keys(NAMA_PERUBAHAN) as JenisPerubahan[]).filter((j) => hari.some((h) => h.perubahan.some((p) => p.jenis === j)));
  const tersaring = hari
    .map((h) => ({ ...h, perubahan: saring ? h.perubahan.filter((p) => p.jenis === saring) : h.perubahan }))
    .filter((h) => h.perubahan.length > 0);
  return (
    <dialog
      ref={ref}
      onClose={tutup}
      onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-lg border-l border-line bg-surface p-0 text-ink backdrop:bg-black/50"
      aria-label="Riwayat perubahan"
    >
      <div className="grid gap-3 p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Riwayat perubahan</h2>
          <button type="button" className="tombol" onClick={() => ref.current?.close()}>
            Tutup
          </button>
        </div>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Saring jenis perubahan">
          {(["", ...jenisAda] as const).map((j) => (
            <button key={j} type="button" className={`pil capitalize ${saring === j ? "pil-aktif" : "border border-line"}`} aria-pressed={saring === j} onClick={() => setSaring(j)}>
              {j ? NAMA_PERUBAHAN[j] : "Semua"}
            </button>
          ))}
        </div>
        {/* key: pilihan buka/tutup diulang saat saringan berganti */}
        <PerTanggal key={saring} hari={tersaring} terbuka {...bantu} />
      </div>
    </dialog>
  );
}

export function BagianRiwayat({ riwayat, ...bantu }: { riwayat: Riwayat } & Bantu) {
  const [panel, setPanel] = useState(false);
  const hari: Hari[] = riwayat.map((r) => ({ waktu: r.waktu, perubahan: r.perubahan.map(urai) }));
  return (
    <div className="kartu mt-4">
      <h3 className="mb-2 font-semibold">Perubahan data</h3>
      {hari.length === 0 ? (
        <p className="text-sm text-ink-2">Belum ada perubahan sejak data pertama diambil.</p>
      ) : (
        <>
          <PerTanggal hari={hari.slice(0, DI_HALAMAN)} terbuka {...bantu} />
          <button type="button" className="tombol mt-3 w-full" onClick={() => setPanel(true)}>
            Lihat semua riwayat ({hari.length} tanggal)
          </button>
        </>
      )}
      {panel && <PanelLengkap hari={hari} tutup={() => setPanel(false)} {...bantu} />}
    </div>
  );
}
