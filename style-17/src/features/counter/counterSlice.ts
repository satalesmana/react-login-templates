// features/counter/counterSlice.ts
// [BARU] File ini dibuat untuk membuat Redux "slice" menggunakan createSlice dari Redux Toolkit.
// Referensi materi: "Create a Redux State Slice" — src/features/counter/counterSlice.js

import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

// [BARU] Definisi tipe untuk state counter
type CounterState = {
  value: number;
};

// [BARU] State awal counter dengan value = 0
const initialState: CounterState = {
  value: 0,
};

// [BARU] Membuat slice 'counter' dengan 3 reducer: increment, decrement, incrementByAmount
export const counterSlice = createSlice({
  name: "counter",
  initialState,
  reducers: {
    // [BARU] Menambah value sebanyak 1
    increment: (state) => {
      // Redux Toolkit mengizinkan kita menulis logika "mutating" di reducers.
      // Sebenarnya state tidak di-mutasi karena menggunakan library Immer.
      state.value += 1;
    },
    // [BARU] Mengurangi value sebanyak 1
    decrement: (state) => {
      state.value -= 1;
    },
    // [BARU] Menambah value sesuai jumlah yang dikirim via action.payload
    incrementByAmount: (state, action: PayloadAction<number>) => {
      state.value += action.payload;
    },
  },
});

// [BARU] Export action creators yang di-generate otomatis untuk setiap reducer
export const { increment, decrement, incrementByAmount } =
  counterSlice.actions;

// [BARU] Export reducer untuk didaftarkan di store
export default counterSlice.reducer;
