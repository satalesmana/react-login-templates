// lib/store.ts
// Store Redux: satu gudang pusat buat seluruh aplikasi.
// Isinya 2 slice: auth (email user login) dan dompet (daftar dompet).
import { configureStore } from '@reduxjs/toolkit';
import { TypedUseSelectorHook, useDispatch, useSelector } from 'react-redux';
import authReducer from './slices/authSlice';
import dompetReducer from './slices/dompetSlice';
import transaksiReducer from './slices/transaksiSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    dompet: dompetReducer,
    transaksi: transaksiReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;