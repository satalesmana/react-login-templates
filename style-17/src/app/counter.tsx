// counter.tsx
// [BARU] Halaman ini dibuat sebagai implementasi dari materi React Redux.
// Referensi materi: "Use Redux State and Actions in React Components"
// Halaman ini menggunakan useSelector untuk membaca state dan useDispatch untuk mengirim action.

import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
// [BARU] Import hooks dari react-redux
import { useSelector, useDispatch } from "react-redux";
// [BARU] Import action creators dari counterSlice
import {
  increment,
  decrement,
  incrementByAmount,
} from "../features/counter/counterSlice";
// [BARU] Import tipe RootState untuk useSelector agar TypeScript mengenali struktur state
import type { RootState } from "../store/store";

export default function Counter() {
  const router = useRouter();

  // [BARU] useSelector membaca nilai 'value' dari state counter di Redux store
  const count = useSelector((state: RootState) => state.counter.value);

  // [BARU] useDispatch mengembalikan fungsi dispatch untuk mengirim action ke Redux store
  const dispatch = useDispatch();

  return (
    <View className="flex-1 bg-white px-[28px] pt-[70px] pb-[40px]">
      {/* Header */}
      <View className="flex-row items-center">
        <Pressable onPress={() => router.back()} className="mr-3 px-2">
          <Text className="text-[30px] text-black">‹</Text>
        </Pressable>
        <Text className="text-[18px] font-semibold">Redux Counter</Text>
      </View>

      {/* Info */}
      <Text className="mt-6 text-center text-[14px] text-gray-500">
        Contoh penggunaan React Redux dengan Redux Toolkit
      </Text>

      {/* [BARU] Menampilkan nilai count dari Redux store menggunakan useSelector */}
      <Text className="mt-8 text-center text-[60px] font-bold text-[#0B6EFE]">
        {count}
      </Text>

      {/* Tombol-tombol */}
      <View className="mt-8 flex-row items-center justify-center gap-4">
        {/* [BARU] Tombol Decrement: dispatch action decrement() ke store */}
        <Pressable
          onPress={() => dispatch(decrement())}
          className="h-[50px] flex-1 items-center justify-center rounded-[10px] bg-[#E57373] active:opacity-80"
        >
          <Text className="text-[16px] font-semibold text-white">
            - Decrement
          </Text>
        </Pressable>

        {/* [BARU] Tombol Increment: dispatch action increment() ke store */}
        <Pressable
          onPress={() => dispatch(increment())}
          className="h-[50px] flex-1 items-center justify-center rounded-[10px] bg-[#4CAF50] active:opacity-80"
        >
          <Text className="text-[16px] font-semibold text-white">
            + Increment
          </Text>
        </Pressable>
      </View>

      {/* [BARU] Tombol Increment by 5: dispatch action incrementByAmount(5) ke store */}
      <Pressable
        onPress={() => dispatch(incrementByAmount(5))}
        className="mt-4 h-[50px] items-center justify-center rounded-[10px] bg-[#0B6EFE] active:opacity-80"
      >
        <Text className="text-[16px] font-semibold text-white">
          + Tambah 5
        </Text>
      </Pressable>

      {/* Penjelasan */}
      <View className="mt-8 rounded-[14px] bg-[#EEF0FB] p-4">
        <Text className="text-[13px] font-semibold">
          Bagaimana ini bekerja?
        </Text>
        <Text className="mt-2 text-[12px] text-gray-600">
          • Klik tombol Increment/Decrement untuk mengirim Redux action ke store
        </Text>
        <Text className="mt-1 text-[12px] text-gray-600">
          • Counter slice reducer menerima action dan memperbarui state
        </Text>
        <Text className="mt-1 text-[12px] text-gray-600">
          • Komponen ini melihat nilai state baru dari store dan me-render ulang
        </Text>
      </View>
    </View>
  );
}
