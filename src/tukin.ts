// Data tukin per instansi dan jabatan. Murni, tanpa akses DOM.

export type StatusTukin = "terverifikasi" | "perkiraan";

export type TukinFormasi = {
  /** kelas jabatan menurut dokumen resmi; null berarti belum diketahui */
  kelas: number | null;
  /** nominal bisa ditulis langsung bila tabel kelas instansi tidak lengkap */
  nominal?: number;
  status: StatusTukin;
  dasar?: string;
};

export type TabelTukin = { kelas: number; nominal: number };

export type TukinInstansi = {
  singkatan?: string;
  status?: "lengkap" | "sebagian" | "belum";
  dasarHukum: { judul: string; url: string }[];
  /** tabel kelas jabatan (umumnya 1–17; sebagian instansi memakai sampai 18 atau 27 kelas) */
  tabel: TabelTukin[];
  /** nama jabatan -> kelas jabatan */
  formasi?: Record<string, TukinFormasi>;
};

export type Tukin = {
  /** tanggal dokumen terakhir dibaca; null bila belum ada data */
  dibacaPada: string | null;
  catatan: string[];
  instansi: Record<string, TukinInstansi>;
};

/** CPNS menerima 80% dari tukin kelas jabatannya. */
export const PERSEN_CPNS = 0.8;
export const tukinCpns = (pns: number) => Math.round(pns * PERSEN_CPNS);

export type NilaiTukin =
  | {
      jenis: "nominal";
      kelas: number;
      pns: number;
      cpns: number;
      status: StatusTukin;
      dasar?: string;
      sumber: { judul: string; url: string }[];
    }
  | { jenis: "belum"; sumber: { judul: string; url: string }[] };

// Nama jabatan dari SSCASN dan dari dokumen K/L tidak selalu sama spasi/hurufnya.
const rapikan = (s: string) => s.trim().toUpperCase().replace(/\s+/g, " ");

const cariFormasi = (daftar: Record<string, TukinFormasi> | undefined, jabatan: string) => {
  if (!daftar) return undefined;
  const kunci = rapikan(jabatan);
  for (const [nama, nilai] of Object.entries(daftar)) {
    if (rapikan(nama) === kunci) return nilai;
  }
  return undefined;
};

/**
 * Tukin untuk satu formasi. Hanya mengembalikan nominal bila kelas jabatannya
 * diketahui; kelas tidak pernah ditebak dari nama saja.
 */
export function tukinFormasi(data: Tukin | null | undefined, instansi: string, jabatan: string): NilaiTukin {
  const i = data?.instansi[instansi];
  const sumber = i?.dasarHukum ?? [];
  if (!i) return { jenis: "belum", sumber };

  const f = cariFormasi(i.formasi, jabatan);
  if (f && f.kelas !== null) {
    const nominal = f.nominal ?? i.tabel.find((t) => t.kelas === f.kelas)?.nominal;
    if (nominal !== undefined) {
      return {
        jenis: "nominal",
        kelas: f.kelas,
        pns: nominal,
        cpns: tukinCpns(nominal),
        status: f.status,
        dasar: f.dasar,
        sumber,
      };
    }
  }

  return { jenis: "belum", sumber };
}
