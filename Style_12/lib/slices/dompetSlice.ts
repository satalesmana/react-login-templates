// lib/slices/dompetSlice.ts
// Slice Redux buat daftar dompet user yang sedang login.
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export type DompetRow = {
  id: number;
  name: string;
  balance: number;
  cardbackground?: string;
  cardcolor?: string;
  category?: string | null;
};

type DompetState = {
  rows: DompetRow[];
};

const initialState: DompetState = {
  rows: [],
};

const dompetSlice = createSlice({
  name: 'dompet',
  initialState,
  reducers: {
    setRows: (state, action: PayloadAction<DompetRow[]>) => {
      state.rows = action.payload;
    },
    addRow: (state, action: PayloadAction<DompetRow>) => {
      state.rows.unshift(action.payload);
    },
    clearRows: (state) => {
      state.rows = [];
    },
  },
});

export const { setRows, addRow, clearRows } = dompetSlice.actions;
export default dompetSlice.reducer;