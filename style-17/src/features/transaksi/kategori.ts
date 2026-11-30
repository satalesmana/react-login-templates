// features/transaksi/kategori.ts
// Daftar kategori transaksi beserta ikonnya.

import type { IconName } from "../../components/Icon";
import type { JenisTransaksi } from "./transaksiSlice";

export type Kategori = { nama: string; ikon: IconName };

export const KATEGORI: Record<JenisTransaksi, Kategori[]> = {
  out: [
    { nama: "Belanja Harian", ikon: "belanja" },
    { nama: "Makanan & Minuman", ikon: "makanan" },
    { nama: "Tagihan", ikon: "tagihan" },
    { nama: "Transportasi", ikon: "transportasi" },
    { nama: "Hiburan", ikon: "hiburan" },
  ],
  in: [
    { nama: "Gaji", ikon: "gaji" },
    { nama: "Transfer Masuk", ikon: "transfer" },
    { nama: "Top Up", ikon: "topup" },
    { nama: "Bonus", ikon: "bonus" },
    { nama: "Lainnya", ikon: "lainnya" },
  ],
};

// Cari ikon untuk nama kategori (dipakai di daftar Transaksi Terakhir)
export function ikonKategori(nama: string, type: JenisTransaksi): IconName {
  const semua = [...KATEGORI.out, ...KATEGORI.in];
  return (
    semua.find((k) => k.nama === nama)?.ikon ??
    (type === "in" ? "cashIn" : "cashOut")
  );
}
