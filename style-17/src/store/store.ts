// store/store.ts
// [BARU] File ini dibuat untuk membuat Redux store menggunakan configureStore dari Redux Toolkit.
// Referensi materi: "Create a Redux Store" — src/app/store.js

import { configureStore } from "@reduxjs/toolkit";
// [BARU] Import counterReducer dari counterSlice
import counterReducer from "../features/counter/counterSlice";
// Import transaksiReducer untuk draft transaksi (layar Cash & Nominal)
import transaksiReducer from "../features/transaksi/transaksiSlice";

// [BARU] Membuat Redux store dan menambahkan reducer
const store = configureStore({
  reducer: {
    // [BARU] Mendaftarkan slice reducer 'counter' ke dalam store
    counter: counterReducer,
    // Mendaftarkan slice reducer 'transaksi' ke dalam store
    transaksi: transaksiReducer,
  },
});

// [BARU] Export type RootState dan AppDispatch untuk digunakan di komponen dengan TypeScript
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export default store;
