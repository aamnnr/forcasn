// Perbandingan syarat: satu baris per instansi, satu kolom per unsur persyaratan.
import { jenisSkb, SKB, type Formasi, type Syarat } from "./cocok.ts";
import { syaratDariDokumen } from "./dokumen.ts";

const KOLOM = ["IPK minimal", "Akreditasi", "Usia", "Bahasa Inggris", "SKB", "Fisik", "Penempatan", "Ikatan dan sanksi", "Dokumen khusus"] as const;
const JUDUL: Partial<Record<(typeof KOLOM)[number], string>> = { Usia: "Usia (umum)", SKB: "Jenis ujian SKB" };

/** Rentang usia jalur umum, diambil dari data formasi karena bisa berbeda antarinstansi. */
function usia(baris: Formasi[]) {
  const umum = baris.filter((b) => b.jenis === "UMUM");
  const angka = (a: (number | null)[]) => a.filter((n): n is number => n !== null);
  const min = angka(umum.map((b) => b.usiaMin));
  const max = angka(umum.map((b) => b.usiaMax));
  return min.length && max.length ? `${Math.min(...min)}–${Math.max(...max)} tahun` : "Tidak ada data";
}

function Ujian({ syarat }: { syarat: Syarat }) {
  if (!syarat.skb?.komponen.length) return <>{syarat.ringkasan.SKB}</>;
  return (
    <>
      <p className="font-semibold">{SKB[jenisSkb(syarat)]}</p>
      <ul className="mt-1 grid gap-0.5">
        {syarat.skb.komponen.map((k) => (
          <li key={k.nama}>
            {k.nama}
            {k.bobot !== null && <span className="font-semibold tabular-nums"> {k.bobot}%</span>}
            {k.gugur && <span className="font-semibold text-bad"> · menggugurkan</span>}
          </li>
        ))}
      </ul>
      {syarat.skbFormasi?.map((v) => (
        <p key={v.label ?? v.cocok.penempatan ?? v.cocok.jabatan} className="mt-1 text-xs">
          <span className="font-semibold">{v.label ?? v.cocok.penempatan ?? v.cocok.jabatan}</span>: {SKB[v.jenis ?? "belum"]}
          {v.catatan && <span className="text-ink-2"> — {v.catatan}</span>}
        </p>
      ))}
    </>
  );
}

export function TabelSyarat({ instansi, semua, syarat }: { instansi: string[]; semua: Formasi[]; syarat: Record<string, Syarat> }) {
  return (
    <>
      <div className="kartu max-h-[75vh] overflow-auto p-0" tabIndex={0} role="region" aria-label="Perbandingan syarat instansi">
        <table className="w-full min-w-[110rem] table-fixed text-left text-sm">
          <thead>
            <tr>
              <th scope="col" className="sticky top-0 left-0 z-20 w-32 bg-soft px-3 py-2.5 font-semibold sm:w-52">
                Instansi
              </th>
              {KOLOM.map((k) => (
                <th key={k} scope="col" className={`sticky top-0 z-10 bg-soft px-3 py-2.5 font-semibold ${k === "Usia" ? "w-28" : ""}`}>
                  {JUDUL[k] ?? k}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {instansi.map((i) => {
              const s = syarat[i];
              const baris = semua.filter((b) => b.instansi === i);
              const terdeteksi = syaratDariDokumen(baris.flatMap((b) => b.dokumen)).join(", ");
              const isi = (k: (typeof KOLOM)[number]) => {
                if (k === "Usia") return usia(baris);
                if (!s) return k === "Dokumen khusus" ? "" : "Belum diringkas";
                return k === "SKB" ? <Ujian syarat={s} /> : s.ringkasan[k];
              };
              return (
                <tr key={i} className="group border-t border-line align-top">
                  <th scope="row" className="sticky left-0 z-10 bg-surface px-3 py-2 font-normal break-words group-hover:bg-soft">
                    <span className="block font-semibold">{s?.singkatan ?? i}</span>
                    <span className="block text-xs text-ink-2">{baris.length} formasi</span>
                    {(!s || s.belumLengkap) && <span className="mt-1 block text-xs font-semibold text-warn">! Belum lengkap</span>}
                    {s?.tautan[0] && (
                      <a className="mt-1 block text-xs font-medium text-accent hover:underline" href={s.tautan[0].url} target="_blank" rel="noreferrer">
                        Sumber resmi ↗
                      </a>
                    )}
                  </th>
                  {KOLOM.map((k) => (
                    <td key={k} className="px-3 py-2 break-words group-hover:bg-soft">
                      {isi(k)}
                      {k === "Dokumen khusus" && terdeteksi && (
                        <span className="mt-1 block text-xs text-ink-2">Terdeteksi dari SSCASN: {terdeteksi}</span>
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-center text-xs text-ink-2">Geser tabel ke samping untuk melihat semua kolom.</p>
    </>
  );
}
