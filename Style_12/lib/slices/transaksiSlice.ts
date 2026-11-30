// lib/slices/transaksiSlice.ts — BARU 2026-11-24.
// Redux slice buat histori transaksi (tabel transaksi_dompet).
// Satu baris = satu Cash-In / Cash-Out yang sudah tersimpan di Supabase.
// Dipakai Beranda (total CI/CO + daftar Transaksi Terakhir) dan Profil
// (jumlah transaksi). Supabase tetap sumber data; slice ini salinannya.
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export type TransaksiRow = {
  id: number;
  userid: string;
  dompetid: number;
  jenis: 'in' | 'out';
  amount: number;
  fee: number;
  category: string | null;
  note: string | null;
  created_at: string;
};

type TransaksiState = {
  rows: TransaksiRow[];
};

const initialState: TransaksiState = {
  rows: [],
};

const transaksiSlice = createSlice({
  name: 'transaksi',
  initialState,
  reducers: {
    setTransaksi(state, action: PayloadAction<TransaksiRow[]>) {
      state.rows = action.payload;
    },
    addTransaksi(state, action: PayloadAction<TransaksiRow>) {
      state.rows.unshift(action.payload);
    },
    clearTransaksi(state) {
      state.rows = [];
    },
  },
});

export const { setTransaksi, addTransaksi, clearTransaksi } =
  transaksiSlice.actions;
export default transaksiSlice.reducer;