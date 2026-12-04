// Formasi yang diberi bintang oleh pengguna. Murni, tanpa akses DOM.
// Disimpan per kunci formasi ("instansi | jabatan | jenis | lokasi") beserta waktu disimpan.

export type Bintang = Record<string, number>;

/** Beri atau cabut bintang; objek aslinya tidak diubah. */
export function gantiBintang(b: Bintang, kunci: string, kini: number): Bintang {
  if (kunci in b) {
    const sisa = { ...b };
    delete sisa[kunci];
    return sisa;
  }
  return { ...b, [kunci]: kini };
}

/** Kunci yang tersimpan tetapi sudah tidak ada di data (formasi berubah atau dihapus). */
export const bintangYatim = (b: Bintang, ada: ReadonlySet<string>): string[] => Object.keys(b).filter((k) => !ada.has(k));

export function hapusBintang(b: Bintang, kunci: readonly string[]): Bintang {
  const sisa = { ...b };
  for (const k of kunci) delete sisa[k];
  return sisa;
}

/** Waktu disimpan untuk pengurutan; 0 bila tidak diberi bintang, jadi yang terbaru ada di atas. */
export const waktuBintang = (b: Bintang, kunci: string): number => (Number.isFinite(b[kunci]) ? b[kunci] : 0);
