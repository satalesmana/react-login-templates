// lib/slices/authSlice.ts
// Slice Redux buat data login: email user yang sedang login.
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

type AuthState = {
  email: string | null;
};

const initialState: AuthState = {
  email: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser: (state, action: PayloadAction<string>) => {
      state.email = action.payload;
    },
    clearUser: (state) => {
      state.email = null;
    },
  },
});

export const { setUser, clearUser } = authSlice.actions;
export default authSlice.reducer;