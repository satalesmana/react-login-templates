
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { setRows } from '../lib/slices/dompetSlice';
import { addTransaksi, TransaksiRow } from '../lib/slices/transaksiSlice';
import { useAppDispatch, useAppSelector } from '../lib/store';
import { supabase } from '../lib/supabase';

function formatRupiah(n: number) {
  return 'Rp ' + n.toLocaleString('id-ID');
}

const QUICK_AMOUNTS = [50000, 100000, 200000];
const KATEGORI_OUT = [
  'Belanja Harian',
  'Makanan & Minuman',
  'Tagihan',
  'Transportasi',
  'Hiburan',
];
const KATEGORI_IN = ['Gaji', 'Transfer Masuk', 'Top Up', 'Hadiah', 'Lainnya'];
const FEE_CASH_OUT = 2500;

export default function TransaksiScreen() {
  const { mode, nominal: nominalParam } = useLocalSearchParams<{
  mode?: string;
  nominal?: string;
}>();
  const dispatch = useAppDispatch();
  const rows = useAppSelector((state) => state.dompet.rows);
  const [isCashIn, setIsCashIn] = useState(mode === 'in');
  const [dompetIndex, setDompetIndex] = useState(0);
  const [nominalText, setNominalText] = useState(nominalParam || '250000');
  const [category, setCategory] = useState('Transportasi');
  const [note, setNote] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const dompet = rows[dompetIndex];
  const nominal = parseInt(nominalText || '0', 10) || 0;
  const fee = isCashIn ? 0 : FEE_CASH_OUT;
  const total = isCashIn ? nominal : nominal + fee;
  const sisaSaldo = dompet
    ? isCashIn
      ? dompet.balance + nominal
      : dompet.balance - total
    : 0;
  const cukup = !dompet || isCashIn || total <= dompet.balance;
  const kategoris = isCashIn ? KATEGORI_IN : KATEGORI_OUT;

  const switchMode = (cashIn: boolean) => {
    setIsCashIn(cashIn);
    setCategory(cashIn ? 'Gaji' : 'Transportasi');
    setStatusMsg('');
  };

  // Lanjutkan: simpan transaksi ke Supabase, update saldo dompet,
  // masukkan ke Redux, balik ke Beranda.
  const handleLanjutkan = async () => {
    if (!dompet) {
      setStatusMsg('Belum ada dompet. Buat dompet dulu di layar Dompet.');
      return;
    }
    if (nominal <= 0) {
      setStatusMsg('Isi nominal dulu.');
      return;
    }
    if (!isCashIn && total > dompet.balance) {
      setStatusMsg('Saldo tidak mencukupi untuk transaksi ini.');
      return;
    }
    setStatusMsg('Menyimpan...');
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setStatusMsg('Sesi habis, login lagi.');
      return;
    }
    const { data, error } = await supabase
      .from('transaksi_dompet')
      .insert({
        userid: user.id,
        dompetid: dompet.id,
        jenis: isCashIn ? 'in' : 'out',
        amount: nominal,
        fee,
        category,
        note: note.trim() || null,
      })
      .select()
      .single();
    if (error || !data) {
      setStatusMsg('Gagal menyimpan: ' + (error?.message || 'coba lagi.'));
      return;
    }
    const newBalance = sisaSaldo;
    const { error: updError } = await supabase
      .from('dompet')
      .update({ balance: newBalance })
      .eq('id', dompet.id);
    if (updError) {
      setStatusMsg(
        'Transaksi tersimpan, tapi saldo dompet gagal di-update: ' +
          updError.message,
      );
      return;
    }
    dispatch(addTransaksi(data as TransaksiRow));
    dispatch(
      setRows(
        rows.map((r) =>
          r.id === dompet.id ? { ...r, balance: newBalance } : r,
        ),
      ),
    );
    router.replace('/beranda');
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="flex-row items-center px-6 mt-2">
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={24} color="#111827" />
          </TouchableOpacity>
          <View className="flex-1 ml-2">
            <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold' }} className="text-black text-lg font-extrabold leading-5">
              Tambah Dompet
            </Text>
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400 text-xs mt-1">
              Dompet &amp; Rekening Baru
            </Text>
          </View>
          <Ionicons name="help-circle-outline" size={22} color="#6b7280" />
          <View className="w-9 h-9 rounded-full bg-[#1e1b4b] items-center justify-center ml-3">
            <Ionicons name="person" size={18} color="#ffffff" />
          </View>
        </View>

        <View className="flex-row gap-3 px-6 mt-5">
          <TouchableOpacity
            onPress={() => switchMode(true)}
            className={`flex-1 flex-row items-center justify-center rounded-2xl py-3 ${
              isCashIn ? 'bg-[#ecfdf5]' : 'bg-[#f9fafb]'
            }`}
          >
            <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-emerald-600 text-base">↙ </Text>
            <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className={`font-bold ${isCashIn ? 'text-emerald-700' : 'text-gray-400'}`}>
              Cash-In (Masuk)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => switchMode(false)}
            className={`flex-1 flex-row items-center justify-center rounded-2xl py-3 ${
              !isCashIn ? 'bg-[#fff1f2]' : 'bg-[#f9fafb]'
            }`}
          >
            <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-rose-600 text-base">↗ </Text>
            <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className={`font-bold ${!isCashIn ? 'text-rose-700' : 'text-gray-400'}`}>
              Cash-Out (Keluar)
            </Text>
          </TouchableOpacity>
        </View>

        <View className="px-6 mt-6">
          <View className="flex-row items-center">
            <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-gray-500 text-xs font-bold tracking-wider">
              SUMBER DANA
            </Text>
            <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className={`text-xs font-bold ml-2 ${cukup ? 'text-emerald-600' : 'text-rose-600'}`}>
              ● {cukup ? 'Saldo Mencukupi' : 'Saldo Tidak Mencukupi'}
            </Text>
            <TouchableOpacity
              onPress={() =>
                rows.length > 1 && setDompetIndex((dompetIndex + 1) % rows.length)
              }
              className="ml-auto"
            >
              <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-[#4f46e5] text-xs font-bold">Ganti ›</Text>
            </TouchableOpacity>
          </View>
          {dompet ? (
            <View className="flex-row items-center bg-[#4f46e5] rounded-2xl px-4 py-4 mt-3">
              <View className="w-10 h-10 rounded-xl bg-white/20 items-center justify-center">
                <Ionicons name="wallet-outline" size={20} color="#ffffff" />
              </View>
              <View className="flex-1 ml-3">
                <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-white font-bold text-base">
                  {dompet.name}
                </Text>
                <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-white/70 text-xs mt-1">
                  Tersedia: {formatRupiah(dompet.balance)}
                </Text>
              </View>
              <Ionicons name="swap-vertical-outline" size={20} color="#ffffff" />
            </View>
          ) : (
            <View className="bg-[#f5f5f5] rounded-2xl px-4 py-4 mt-3">
              <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-500">
                Belum ada dompet. Buat dompet dulu di layar Dompet.
              </Text>
            </View>
          )}
        </View>

        <View className="px-6 mt-6">
          <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-black font-bold">
            {isCashIn ? 'Nominal Pemasukan' : 'Nominal Pengeluaran'}
          </Text>
          <View className="flex-row items-baseline mt-2">
            <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-black text-2xl font-bold">Rp </Text>
            <TextInput
              style={{ fontFamily: 'PlusJakartaSans_800ExtraBold' }}
              className="flex-1 text-black text-3xl font-extrabold"
              placeholder="0"
              keyboardType="numeric"
              value={nominalText}
              onChangeText={(t) => setNominalText(t.replace(/[^0-9]/g, ''))}
            />
          </View>
          <View className="flex-row gap-2 mt-3">
            {QUICK_AMOUNTS.map((q) => (
              <TouchableOpacity
                key={q}
                onPress={() => setNominalText(String(nominal + q))}
                className="bg-[#eef2ff] rounded-full px-3 py-2"
              >
                <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-[#4f46e5] text-xs font-bold">
                  +{formatRupiah(q)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View className="px-6 mt-6">
          <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-black font-bold">
            {isCashIn ? 'Kategori Pemasukan' : 'Kategori Pengeluaran'}
          </Text>
          <View className="flex-row flex-wrap gap-2 mt-3">
            {kategoris.map((k) => (
              <TouchableOpacity
                key={k}
                onPress={() => setCategory(k)}
                className={`px-3 py-2 rounded-full ${
                  category === k ? 'bg-[#4f46e5]' : 'bg-[#f3f4f6]'
                }`}
              >
                <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }}
                  className={`text-xs ${category === k ? 'text-white' : 'text-gray-600'}`}
                >
                  {k}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View className="px-6 mt-6">
          <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-black font-bold">Catatan Transaksi</Text>
          <View className="flex-row items-center bg-[#f5f5f5] rounded-2xl px-4 py-4 mt-3">
            <TextInput
              style={{ fontFamily: 'PlusJakartaSans_400Regular' }}
              className="flex-1 text-base text-gray-800"
              placeholder="Bayar makan siang kantor"
              value={note}
              onChangeText={setNote}
            />
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400">✎</Text>
          </View>
        </View>

        <View className="px-6 mt-6">
          <View className="flex-row items-center">
            <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-black font-bold">Bukti Pembayaran / Struk</Text>
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400 text-xs ml-2">Opsional</Text>
          </View>
          <View className="border-2 border-dashed border-gray-300 rounded-2xl px-4 py-5 mt-3 items-center">
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-500 text-sm text-center">
              Ketuk untuk foto struk atau unggah nota
            </Text>
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400 text-xs mt-1">
              Format JPG, PNG, atau PDF (Maks. 5 MB)
            </Text>
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400 text-xs mt-3">
              Upload struk menyusul — tampilan dulu
            </Text>
          </View>
        </View>

        <View className="px-6 mt-6">
          <View className="flex-row items-center">
            <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-black font-bold">Rincian Transaksi</Text>
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400 text-xs ml-2">Estimasi Instan</Text>
          </View>
          <View className="mt-3">
            <View className="flex-row justify-between py-1">
              <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-500 text-sm">
                {isCashIn ? 'Nominal Masuk' : 'Nominal Keluar'}
              </Text>
              <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-black text-sm">{formatRupiah(nominal)}</Text>
            </View>
            <View className="flex-row justify-between py-1">
              <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-500 text-sm">Biaya Transaksi</Text>
              <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-black text-sm">
                {fee === 0 ? 'Rp 0' : `${formatRupiah(fee)} (Bi-Fast)`}
              </Text>
            </View>
            <View className="flex-row justify-between py-1">
              <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-black font-bold">
                {isCashIn ? 'Total Diterima' : 'Total Dipotong'}
              </Text>
              <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold' }} className="text-[#dc2626] font-extrabold">
                {formatRupiah(total)}
              </Text>
            </View>
            <View className="flex-row justify-between py-1">
              <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-500 text-sm">Sisa Saldo Dompet</Text>
              <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-black text-sm font-bold">
                {dompet ? formatRupiah(sisaSaldo) : '-'}
              </Text>
            </View>
          </View>
          <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400 text-xs mt-2">
            Dilindungi PIN 6-digit &amp; Biometrik PayNex
          </Text>
        </View>

        {statusMsg ? (
          <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-rose-600 text-sm text-center px-6 mt-4">
            {statusMsg}
          </Text>
        ) : null}
        <View className="flex-row gap-3 px-6 mt-4 mb-6">
          <TouchableOpacity
            onPress={() => router.back()}
            activeOpacity={0.8}
            className="flex-1 border border-gray-300 rounded-2xl py-4 items-center"
          >
            <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-gray-700 font-bold">Batal</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleLanjutkan}
            activeOpacity={0.8}
            className="flex-[2] bg-[#4f46e5] rounded-2xl py-4 items-center"
          >
            <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-white font-bold">
              Lanjutkan {isCashIn ? 'Cash-In' : 'Cash-Out'} →
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}