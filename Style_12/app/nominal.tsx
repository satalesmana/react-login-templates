// app/nominal.tsx — BARU 2026-11-24, ngikutin gambar Figma "Masukkan Nominal".
// Keypad angka + pilihan cepat, lalu Lanjutkan -> /transaksi (nominal kebawa).
// Mode dari params (?mode=in/out), default 'out' kayak gambar.
// Sumber dana: dompet pertama di dompetSlice (sama kayak layar transaksi).
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppSelector } from '../lib/store';

function formatRupiah(n: number) {
  return 'Rp ' + n.toLocaleString('id-ID');
}

const QUICK_AMOUNTS = [50000, 100000, 250000, 500000, 1000000];
const FEE_CASH_OUT = 2500;

export default function NominalScreen() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const isCashIn = mode === 'in';
  const rows = useAppSelector((state) => state.dompet.rows);
  const [nominalText, setNominalText] = useState('150000');

  const dompet = rows[0];
  const nominal = parseInt(nominalText || '0', 10) || 0;
  const fee = isCashIn ? 0 : FEE_CASH_OUT;
  const total = isCashIn ? nominal : nominal + fee;
  const cukup = !dompet || isCashIn || total <= dompet.balance;
  const canContinue = nominal > 0 && cukup;

  const pressKey = (key: string) => {
    if (key === 'back') {
      setNominalText((t) => t.slice(0, -1));
      return;
    }
    if (key === '000') {
      setNominalText((t) => (t === '' || t === '0' ? '0' : t + '000'));
      return;
    }
    setNominalText((t) => {
      const next = (t === '0' ? '' : t) + key;
      return next.length > 12 ? t : next;
    });
  };

  const quickPick = (amount: number | 'all') => {
    if (amount === 'all') {
      setNominalText(dompet ? String(dompet.balance) : '0');
      return;
    }
    setNominalText(String(amount));
  };

  const handleLanjutkan = () => {
    if (!canContinue) return;
    router.push({
      pathname: '/transaksi',
      params: { mode: isCashIn ? 'in' : 'out', nominal: String(nominal) },
    });
  };

  const keyRows: { label: string; value: string; icon?: boolean }[][] = [
    [
      { label: '1', value: '1' },
      { label: '2', value: '2' },
      { label: '3', value: '3' },
    ],
    [
      { label: '4', value: '4' },
      { label: '5', value: '5' },
      { label: '6', value: '6' },
    ],
    [
      { label: '7', value: '7' },
      { label: '8', value: '8' },
      { label: '9', value: '9' },
    ],
    [
      { label: '000', value: '000' },
      { label: '0', value: '0' },
      { label: '', value: 'back', icon: true },
    ],
  ];

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-1 px-6">
        <View className="flex-row items-center mt-2">
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={24} color="#111827" />
          </TouchableOpacity>
          <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold' }} className="text-black text-lg font-extrabold ml-2">
            Masukkan Nominal
          </Text>
        </View>

        <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-gray-400 text-xs font-bold tracking-widest text-center mt-8">
          NOMINAL TRANSFER
        </Text>
        <View className="flex-row items-center justify-center mt-2">
          <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-black text-2xl font-bold">Rp </Text>
          <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold' }} className="text-black text-4xl font-extrabold">
            {nominal.toLocaleString('id-ID')}
          </Text>
          <TouchableOpacity
            onPress={() => setNominalText('0')}
            className="w-7 h-7 rounded-full bg-[#f3f4f6] items-center justify-center ml-3"
          >
            <Ionicons name="close" size={16} color="#6b7280" />
          </TouchableOpacity>
        </View>
        <View className="flex-row items-center justify-center mt-2">
          <Ionicons
            name={cukup ? 'checkmark-circle' : 'close-circle'}
            size={16}
            color={cukup ? '#16a34a' : '#e11d48'}
          />
          <Text
            style={{ fontFamily: 'PlusJakartaSans_400Regular' }}
            className={`text-xs ml-1 ${cukup ? 'text-emerald-600' : 'text-rose-600'}`}
          >
            {isCashIn
              ? `Akan masuk ke ${dompet?.name || 'dompet'}`
              : cukup
                ? 'Saldo mencukupi untuk transaksi'
                : 'Saldo tidak mencukupi untuk transaksi ini'}
          </Text>
        </View>
        {dompet ? (
          <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400 text-xs text-center mt-1">
            Dari: {dompet.name} • {formatRupiah(dompet.balance)}
          </Text>
        ) : null}

        <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-gray-500 text-xs font-bold tracking-wider mt-8">
          PILIHAN CEPAT
        </Text>
        <View className="flex-row flex-wrap gap-2 mt-3">
          {QUICK_AMOUNTS.map((q) => (
            <TouchableOpacity
              key={q}
              onPress={() => quickPick(q)}
              className={`px-4 py-2.5 rounded-xl ${
                nominal === q ? 'bg-[#4f46e5]' : 'bg-[#f3f4f6]'
              }`}
            >
              <Text
                style={{ fontFamily: 'PlusJakartaSans_700Bold' }}
                className={`text-sm font-bold ${
                  nominal === q ? 'text-white' : 'text-gray-700'
                }`}
              >
                {q.toLocaleString('id-ID')}
              </Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity
            onPress={() => quickPick('all')}
            className={`px-4 py-2.5 rounded-xl ${
              dompet && nominal === dompet.balance && nominal > 0
                ? 'bg-[#4f46e5]'
                : 'bg-[#eef2ff]'
            }`}
          >
            <Text
              style={{ fontFamily: 'PlusJakartaSans_700Bold' }}
              className={`text-sm font-bold ${
                dompet && nominal === dompet.balance && nominal > 0
                  ? 'text-white'
                  : 'text-[#4f46e5]'
              }`}
            >
              Semua Saldo
            </Text>
          </TouchableOpacity>
        </View>

        <View className="mt-6">
          {keyRows.map((row, ri) => (
            <View key={ri} className="flex-row gap-3 mb-3">
              {row.map((k) => (
                <TouchableOpacity
                  key={k.value}
                  onPress={() => pressKey(k.value)}
                  activeOpacity={0.7}
                  className="flex-1 bg-[#f9fafb] rounded-2xl py-4 items-center justify-center"
                >
                  {k.icon ? (
                    <Ionicons name="backspace-outline" size={24} color="#111827" />
                  ) : (
                    <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-black text-xl font-bold">
                      {k.label}
                    </Text>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          ))}
        </View>

        <View className="mt-auto mb-4">
          <TouchableOpacity
            onPress={handleLanjutkan}
            activeOpacity={0.8}
            disabled={!canContinue}
            className={`rounded-full py-4 items-center ${
              canContinue ? 'bg-[#4f46e5]' : 'bg-[#c7d2fe]'
            }`}
          >
            <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-white font-bold text-base">
              Lanjutkan →
            </Text>
          </TouchableOpacity>
          {!isCashIn ? (
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400 text-xs text-center mt-2">
              Biaya Cash-Out Rp 2.500 (Bi-Fast) • Total dipotong {formatRupiah(total)}
            </Text>
          ) : null}
        </View>
      </View>
    </SafeAreaView>
  );
}