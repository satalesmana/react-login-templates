// nominal.tsx — Masukkan Nominal (keypad)
// Nominal yang diketik langsung disimpan ke Redux store lewat dispatch,
// sehingga saat kembali ke layar cash.tsx nominalnya sudah terisi.

import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Icon from "../components/Icon";
import {
  hitungBiaya,
  NOMINAL_MAKS,
  setAmount,
} from "../features/transaksi/transaksiSlice";
import { formatRupiah } from "../lib/format";
import { useAppDispatch, useAppSelector } from "../store/hooks";

const TOMBOL = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "000", "0", "hapus"];

export default function Nominal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const { type, dompet, amount } = useAppSelector((state) => state.transaksi);

  const keluar = type === "out";
  const biaya = hitungBiaya(type);
  const saldo = dompet?.balance ?? 0;
  const saldoCukup = amount + biaya <= saldo;
  // "Semua Saldo" = saldo dikurangi biaya, supaya transaksinya tetap lolos
  const semuaSaldo = Math.max(saldo - biaya, 0);

  const pilihanCepat = [
    { label: "50.000", nilai: 50000 },
    { label: "100.000", nilai: 100000 },
    { label: "250.000", nilai: 250000 },
    { label: "500.000", nilai: 500000 },
    { label: "1.000.000", nilai: 1000000 },
    keluar
      ? { label: "Semua Saldo", nilai: semuaSaldo }
      : { label: "2.000.000", nilai: 2000000 },
  ];

  const tekanTombol = (tombol: string) => {
    let baru = amount;
    if (tombol === "hapus") baru = Math.floor(amount / 10);
    else if (tombol === "000") baru = amount * 1000;
    else baru = amount * 10 + Number(tombol);

    // Abaikan ketikan jika melebihi batas maksimal
    if (baru <= NOMINAL_MAKS) dispatch(setAmount(baru));
  };

  return (
    <View className="flex-1 bg-[#F7F7FD]">
      {/* Header */}
      <View
        className="flex-row items-center bg-white px-[16px] pb-[14px] shadow-sm"
        style={{ paddingTop: insets.top + 12 }}
      >
        <Pressable onPress={() => router.back()} className="mr-3 p-2" hitSlop={8}>
          <Icon name="back" size={24} />
        </Pressable>
        <Text className="text-[19px] font-semibold">Masukkan Nominal</Text>
      </View>

      <View className="flex-1 px-[20px]">
        {/* Nominal */}
        <Text className="mt-5 text-center text-[13px] font-semibold tracking-wider text-gray-600">
          {keluar ? "NOMINAL CASH-OUT" : "NOMINAL CASH-IN"}
        </Text>
        <View className="mt-1 flex-row items-center justify-center">
          <Text className="mr-2 text-[26px] font-bold text-[#3B28CC]">Rp</Text>
          <Text
            className={`flex-shrink text-[34px] font-bold ${
              amount > 0 ? "text-[#111827]" : "text-gray-400"
            }`}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {formatRupiah(amount)}
          </Text>
          {amount > 0 && (
            <Pressable
              onPress={() => dispatch(setAmount(0))}
              className="ml-3 h-[28px] w-[28px] items-center justify-center rounded-full bg-[#E8E8F8]"
              hitSlop={8}
            >
              <Icon name="close" size={14} color="#374151" />
            </Pressable>
          )}
        </View>

        {/* Status saldo */}
        <View className="mt-1 flex-row items-center justify-center">
          {keluar ? (
            <>
              <Icon
                name={saldoCukup ? "checkCircle" : "errorCircle"}
                size={14}
                color={saldoCukup ? "#047857" : "#B91C1C"}
              />
              <Text
                className="ml-1 text-[12px]"
                style={{ color: saldoCukup ? "#047857" : "#B91C1C" }}
              >
                {saldoCukup
                  ? "Saldo mencukupi untuk transaksi"
                  : `Saldo tidak mencukupi (sisa Rp ${formatRupiah(saldo)}, biaya Rp ${formatRupiah(biaya)})`}
              </Text>
            </>
          ) : (
            <Text className="text-[12px] text-gray-600">
              Masuk ke {dompet?.name ?? "dompet"} • Bebas biaya
            </Text>
          )}
        </View>

        {/* Pilihan cepat */}
        <Text className="mt-6 text-[12px] font-semibold tracking-wider text-gray-600">
          PILIHAN CEPAT
        </Text>
        <View className="mt-2 flex-row flex-wrap justify-between gap-y-2">
          {pilihanCepat.map((p) => {
            const khusus = p.label === "Semua Saldo";
            return (
              <Pressable
                key={p.label}
                onPress={() => dispatch(setAmount(p.nilai))}
                className={`h-[38px] w-[31.5%] items-center justify-center rounded-[8px] active:opacity-70 ${
                  khusus ? "bg-[#DCDAF7]" : "bg-[#E8E8F8]"
                }`}
              >
                <Text
                  className={`text-[14px] ${
                    khusus ? "font-semibold text-[#312E81]" : "text-[#111827]"
                  }`}
                >
                  {p.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Keypad */}
        <View className="mt-6 flex-row flex-wrap justify-between gap-y-2 rounded-[14px] bg-[#EFEFF9] p-2">
          {TOMBOL.map((t) => (
            <Pressable
              key={t}
              onPress={() => tekanTombol(t)}
              onLongPress={t === "hapus" ? () => dispatch(setAmount(0)) : undefined}
              className="h-[48px] w-[32.5%] items-center justify-center rounded-[8px] bg-white active:bg-[#E8E8F8]"
            >
              {t === "hapus" ? (
                <Icon name="backspace" size={22} color="#111827" />
              ) : (
                <Text className="text-[20px] text-[#111827]">{t}</Text>
              )}
            </Pressable>
          ))}
        </View>

        {/* Lanjutkan -> kembali ke layar Cash dengan nominal sudah tersimpan */}
        <Pressable
          onPress={() => router.back()}
          disabled={amount === 0}
          className={`mt-6 h-[52px] flex-row items-center justify-center rounded-full ${
            amount === 0 ? "bg-[#A5A0E8]" : "bg-[#4F46E5] active:opacity-80"
          }`}
        >
          <Text className="mr-2 text-[16px] font-semibold text-white">
            Lanjutkan
          </Text>
          <Icon name="arrowRight" size={18} color="#FFFFFF" />
        </Pressable>
      </View>
    </View>
  );
}
