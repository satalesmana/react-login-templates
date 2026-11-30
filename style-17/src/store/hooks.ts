// store/hooks.ts
// Versi useDispatch & useSelector yang sudah tahu tipe store kita,
// jadi tidak perlu menulis (state: RootState) di setiap komponen.

import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "./store";

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
