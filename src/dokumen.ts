// Syarat yang bisa dikenali dari daftar dokumen wajib di data SSCASN, tanpa membaca pengumuman.
// Hanya menandai dokumen yang jelas disebut; batas nilai (IPK, TOEFL, tinggi) tidak ada di data itu.

const POLA: [label: string, pola: RegExp][] = [
  ["Sertifikat bahasa Inggris", /toefl|toeic|ielts|bahasa inggris/i],
  ["Surat keterangan dokter", /surat keterangan (dokter|sehat)/i],
  ["Ukuran tinggi badan atau BMI", /tinggi badan|body mass/i],
  ["SKCK", /\bskck\b|catatan kepolisian/i],
  ["Surat Tanda Registrasi (STR)", /surat tanda registrasi/i],
  ["Pernyataan tidak mengajukan mutasi", /tidak (akan )?mengajukan (mutasi|pindah)/i],
];

// dokumen yang hanya berlaku untuk jalur khusus tidak dianggap syarat umum instansi
const JALUR_KHUSUS = /disabilit|papua|cum ?laude|lulusan terbaik/i;

// "dikecualikan bagi putra/putri Papua" tidak menjadikan sebuah dokumen khusus jalur Papua
const PENGECUALIAN = /,?\s*(di)?kecuali(kan)?\b.*$/is;

export function syaratDariDokumen(dokumen: string[]): string[] {
  const umum = dokumen.filter((d) => !JALUR_KHUSUS.test(d.replace(PENGECUALIAN, "")));
  return POLA.filter(([, pola]) => umum.some((d) => pola.test(d))).map(([label]) => label);
}
