// features/transaksi/transaksiSlice.ts
// Slice Redux untuk "draft" transaksi yang sedang dibuat.
// State ini dipakai bersama oleh 2 layar:
//   - cash.tsx    : pilih jenis (Cash-In/Out), dompet, kategori, catatan
//   - nominal.tsx : mengetik nominal lewat keypad
// Karena disimpan di Redux store, nominal yang diketik di layar Nominal
// langsung terlihat di layar Cash tanpa perlu kirim lewat params.

import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type JenisTransaksi = "in" | "out";

export type DompetRingkas = {
  id: number;
  name: string;
  balance: number;
  cardBackground: string;
};

type TransaksiState = {
  type: JenisTransaksi;
  dompet: DompetRingkas | null;
  amount: number;
  category: string;
  note: string;
};

// Batas nominal agar angka tidak terlalu panjang (Rp 999.999.999.999)
export const NOMINAL_MAKS = 999_999_999_999;

// Biaya transaksi Cash-Out (BI-Fast). Cash-In gratis.
export const BIAYA_CASH_OUT = 2500;

export function hitungBiaya(type: JenisTransaksi) {
  return type === "out" ? BIAYA_CASH_OUT : 0;
}

const initialState: TransaksiState = {
  type: "out",
  dompet: null,
  amount: 0,
  category: "",
  note: "",
};

const batasi = (nilai: number) =>
  Math.min(Math.max(Math.floor(nilai), 0), NOMINAL_MAKS);

export const transaksiSlice = createSlice({
  name: "transaksi",
  initialState,
  reducers: {
    // Dipanggil dari Beranda saat tombol Cash-In / Cash-Out ditekan
    mulaiTransaksi: (_state, action: PayloadAction<JenisTransaksi>) => ({
      ...initialState,
      type: action.payload,
    }),
    // Ganti tab Cash-In <-> Cash-Out (kategori direset karena daftarnya beda)
    setType: (state, action: PayloadAction<JenisTransaksi>) => {
      if (state.type !== action.payload) {
        state.type = action.payload;
        state.category = "";
      }
    },
    pilihDompet: (state, action: PayloadAction<DompetRingkas>) => {
      state.dompet = action.payload;
    },
    setAmount: (state, action: PayloadAction<number>) => {
      state.amount = batasi(action.payload);
    },
    tambahAmount: (state, action: PayloadAction<number>) => {
      state.amount = batasi(state.amount + action.payload);
    },
    setCategory: (state, action: PayloadAction<string>) => {
      state.category = action.payload;
    },
    setNote: (state, action: PayloadAction<string>) => {
      state.note = action.payload;
    },
    resetTransaksi: () => initialState,
  },
});

export const {
  mulaiTransaksi,
  setType,
  pilihDompet,
  setAmount,
  tambahAmount,
  setCategory,
  setNote,
  resetTransaksi,
} = transaksiSlice.actions;

export default transaksiSlice.reducer;
