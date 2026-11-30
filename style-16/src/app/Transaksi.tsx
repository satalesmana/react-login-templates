import React, { useCallback, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { takePendingNominal } from '../lib/nominalStore';
import { supabase } from '../lib/supabase';
import { formatRupiah } from '../utils/format';

type Jenis = 'in' | 'out';
type IconName = React.ComponentProps<typeof Ionicons>['name'];

interface Dompet {
    id: number;
    name: string;
    balance: number;
    cardBackground: string;
    cardColor: string;
}

const KATEGORI: Record<Jenis, { label: string; icon: IconName }[]> = {
    out: [
        { label: 'Belanja Harian', icon: 'bag-handle-outline' },
        { label: 'Makanan & Minuman', icon: 'restaurant-outline' },
        { label: 'Tagihan', icon: 'flash-outline' },
        { label: 'Transportasi', icon: 'car-outline' },
        { label: 'Hiburan', icon: 'game-controller-outline' },
    ],
    in: [
        { label: 'Gaji', icon: 'briefcase-outline' },
        { label: 'Top Up', icon: 'add-circle-outline' },
        { label: 'Transfer Masuk', icon: 'swap-horizontal-outline' },
        { label: 'Bonus', icon: 'gift-outline' },
        { label: 'Lainnya', icon: 'ellipsis-horizontal-circle-outline' },
    ],
};

const QUICK_AMOUNTS = [50000, 100000, 200000, 500000];

// Biaya contoh untuk cash-out (BI-Fast); cash-in gratis
const BIAYA: Record<Jenis, number> = { in: 0, out: 2500 };

// Batas kolom integer di PostgreSQL
const MAX_BALANCE = 2147483647;

export default function TransaksiScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const params = useLocalSearchParams<{ jenis?: string }>();

    const [jenis, setJenis] = useState<Jenis>(params.jenis === 'in' ? 'in' : 'out');
    const [dompetList, setDompetList] = useState<Dompet[]>([]);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [showPilihDompet, setShowPilihDompet] = useState(false);
    const [nominal, setNominal] = useState(0);
    const [kategori, setKategori] = useState(KATEGORI.out[0].label);
    const [catatan, setCatatan] = useState('');
    const [loadingData, setLoadingData] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const keluar = jenis === 'out';
    const dompet = dompetList.find((d) => d.id === selectedId) ?? null;
    const biaya = nominal > 0 ? BIAYA[jenis] : 0;
    const total = nominal + biaya;
    const saldoSetelah = dompet ? (keluar ? dompet.balance - total : dompet.balance + nominal) : 0;
    const saldoCukup = !keluar || (dompet !== null && saldoSetelah >= 0);

    const goBack = () => {
        if (router.canGoBack()) router.back();
        else router.replace('/Main-Screen');
    };

    // Ambil daftar dompet milik user
    const loadDompet = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            router.replace('/SignIn-Screen');
            return;
        }
        const { data, error } = await supabase
            .from('dompet')
            .select('id, name, balance, cardBackground, cardColor')
            .eq('userId', user.id)
            .order('created_at', { ascending: true });

        if (error) {
            setError(error.message);
        } else {
            const list = (data ?? []) as Dompet[];
            setDompetList(list);
            setSelectedId((prev) => (prev !== null && list.some((d) => d.id === prev) ? prev : list[0]?.id ?? null));
        }
        setLoadingData(false);
    };

    useFocusEffect(
        useCallback(() => {
            // Ambil nominal dari layar Masukkan-Nominal (jika baru kembali dari sana)
            const nominalBaru = takePendingNominal();
            if (nominalBaru !== null) {
                setNominal(nominalBaru);
                setError('');
            }
            loadDompet();
        }, [])
    );

    const gantiJenis = (baru: Jenis) => {
        setJenis(baru);
        setKategori(KATEGORI[baru][0].label);
        setError('');
    };


    const segeraHadir = () =>
        Alert.alert('Segera hadir', 'Unggah bukti pembayaran membutuhkan paket expo-image-picker.');

    const handleSubmit = async () => {
        if (!dompet) {
            setError('Pilih dompet terlebih dahulu.');
            return;
        }
        if (nominal <= 0) {
            setError('Nominal wajib diisi.');
            return;
        }
        if (!saldoCukup) {
            setError('Saldo dompet tidak mencukupi.');
            return;
        }
        if (saldoSetelah > MAX_BALANCE) {
            setError('Saldo dompet melebihi batas maksimum.');
            return;
        }

        setSaving(true);
        // Perbarui saldo dompet di Supabase
        const { error } = await supabase
            .from('dompet')
            .update({ balance: saldoSetelah })
            .eq('id', dompet.id);
        setSaving(false);

        if (error) {
            setError(error.message);
            return;
        }
        Alert.alert(
            keluar ? 'Cash-Out berhasil' : 'Cash-In berhasil',
            `Saldo ${dompet.name} sekarang Rp ${formatRupiah(saldoSetelah)}.`
        );
        goBack();
    };

    return (
        <View className="flex-1 bg-[#F5F6FB]">
            {/* Header */}
            <View className="flex-row items-center bg-white px-5 pb-3" style={{ paddingTop: insets.top + 10 }}>
                <Pressable onPress={goBack} hitSlop={10} className="mr-3">
                    <Ionicons name="chevron-back" size={24} color="#111827" />
                </Pressable>
                <View className="flex-1">
                    <Text className="text-lg font-bold text-gray-900">{keluar ? 'Cash-Out' : 'Cash-In'}</Text>
                    <View className="flex-row items-center">
                        <Ionicons name="wallet-outline" size={12} color="#4338CA" />
                        <Text className="text-xs text-gray-600 ml-1">
                            {keluar ? 'Catat Pengeluaran Dompet' : 'Catat Pemasukan Dompet'}
                        </Text>
                    </View>
                </View>
                <Pressable
                    onPress={() => Alert.alert('Bantuan', 'Cash-In menambah saldo dompet, Cash-Out mengurangi saldo dompet.')}
                    hitSlop={8}
                    className="mr-4"
                >
                    <Ionicons name="help-circle-outline" size={24} color="#1F2937" />
                </Pressable>
                <View className="w-9 h-9 rounded-full bg-indigo-700 items-center justify-center">
                    <Ionicons name="person-outline" size={18} color="#FFFFFF" />
                </View>
            </View>

            <ScrollView
                className="flex-1"
                contentContainerStyle={{ padding: 20, paddingBottom: 24 }}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                {/* Toggle Cash-In / Cash-Out */}
                <View className="flex-row bg-indigo-100 rounded-full p-1 mb-4">
                    {(['in', 'out'] as Jenis[]).map((j) => {
                        const active = jenis === j;
                        const warna = j === 'in' ? '#0F766E' : '#DC2626';
                        return (
                            <Pressable
                                key={j}
                                onPress={() => gantiJenis(j)}
                                className={`flex-1 flex-row items-center justify-center py-2.5 rounded-full ${active ? 'bg-white' : ''}`}
                            >
                                <Ionicons
                                    name="arrow-down"
                                    size={16}
                                    color={active ? warna : '#374151'}
                                    style={{ transform: [{ rotate: j === 'in' ? '45deg' : '-135deg' }] }}
                                />
                                <Text
                                    className="text-sm ml-1.5"
                                    style={{ color: active ? warna : '#374151', fontWeight: active ? '600' : '400' }}
                                >
                                    {j === 'in' ? 'Cash-In (Masuk)' : 'Cash-Out (Keluar)'}
                                </Text>
                            </Pressable>
                        );
                    })}
                </View>

                {/* Sumber / Tujuan Dana */}
                <View className="bg-white rounded-2xl p-4 mb-4">
                    <View className="flex-row items-center justify-between mb-3">
                        <View className="flex-row items-center">
                            <Text className="text-[11px] font-semibold tracking-wider text-gray-600 mr-2">
                                {keluar ? 'SUMBER DANA' : 'DOMPET TUJUAN'}
                            </Text>
                            {dompet && keluar && (
                                <View className={`flex-row items-center px-2 py-0.5 rounded-full ${saldoCukup ? 'bg-green-100' : 'bg-red-100'}`}>
                                    <View className={`w-1.5 h-1.5 rounded-full mr-1 ${saldoCukup ? 'bg-green-600' : 'bg-red-600'}`} />
                                    <Text className={`text-[10px] font-semibold ${saldoCukup ? 'text-green-800' : 'text-red-700'}`}>
                                        {saldoCukup ? 'Saldo Mencukupi' : 'Saldo Tidak Cukup'}
                                    </Text>
                                </View>
                            )}
                        </View>
                        {dompetList.length > 1 && (
                            <Pressable onPress={() => setShowPilihDompet((s) => !s)} hitSlop={8}>
                                <Text className="text-xs font-semibold text-indigo-700">
                                    {showPilihDompet ? 'Tutup' : 'Ganti ›'}
                                </Text>
                            </Pressable>
                        )}
                    </View>

                    {loadingData ? (
                        <ActivityIndicator color="#4338CA" style={{ marginVertical: 12 }} />
                    ) : dompet ? (
                        <View className="flex-row items-center">
                            <View
                                className="w-14 h-14 rounded-xl items-center justify-center mr-3"
                                style={{ backgroundColor: dompet.cardBackground }}
                            >
                                <Ionicons name="wallet-outline" size={24} color={dompet.cardColor} />
                            </View>
                            <View className="flex-1">
                                <View className="flex-row items-center">
                                    <Text className="text-lg font-semibold text-gray-900 mr-1" numberOfLines={1}>
                                        {dompet.name}
                                    </Text>
                                    <Ionicons name="checkmark-circle" size={16} color="#047857" />
                                </View>
                                <Text className="text-xs text-gray-600">
                                    Tersedia: <Text className="font-bold text-gray-900">Rp {formatRupiah(dompet.balance)}</Text>
                                </Text>
                            </View>
                            {dompetList.length > 1 && (
                                <Pressable
                                    onPress={() => setShowPilihDompet((s) => !s)}
                                    className="w-9 h-9 rounded-full bg-indigo-50 items-center justify-center"
                                >
                                    <Ionicons name="swap-vertical" size={18} color="#1F2937" />
                                </Pressable>
                            )}
                        </View>
                    ) : (
                        <Pressable onPress={() => router.push('/Tambah-Dompet')} className="py-2">
                            <Text className="text-sm text-gray-500">
                                Belum ada dompet. <Text className="font-semibold text-indigo-700">Tambah dompet</Text>
                            </Text>
                        </Pressable>
                    )}

                    {/* Daftar pilihan dompet */}
                    {showPilihDompet && (
                        <View className="mt-3 pt-3 border-t border-gray-100">
                            {dompetList.map((d) => {
                                const active = d.id === selectedId;
                                return (
                                    <Pressable
                                        key={d.id}
                                        onPress={() => {
                                            setSelectedId(d.id);
                                            setShowPilihDompet(false);
                                            setError('');
                                        }}
                                        className={`flex-row items-center p-2.5 rounded-xl mb-1 ${active ? 'bg-indigo-50' : ''}`}
                                    >
                                        <View className="w-6 h-6 rounded-md mr-3" style={{ backgroundColor: d.cardBackground }} />
                                        <Text className="flex-1 text-sm text-gray-800" numberOfLines={1}>{d.name}</Text>
                                        <Text className="text-xs text-gray-500">Rp {formatRupiah(d.balance)}</Text>
                                        {active && <Ionicons name="checkmark" size={16} color="#4338CA" style={{ marginLeft: 6 }} />}
                                    </Pressable>
                                );
                            })}
                        </View>
                    )}
                </View>

                {/* Nominal */}
                <View className="bg-white rounded-2xl p-4 mb-4">
                    <Text className="text-sm text-gray-700 mb-1">
                        {keluar ? 'Nominal Pengeluaran' : 'Nominal Pemasukan'}
                    </Text>
                    {/* Ketuk untuk membuka keypad nominal */}
                    <Pressable
                        onPress={() =>
                            router.push({
                                pathname: '/Masukkan-Nominal',
                                params: {
                                    jenis,
                                    nominal: String(nominal),
                                    saldo: dompet ? String(dompet.balance) : '',
                                    biaya: String(BIAYA[jenis]),
                                },
                            })
                        }
                        className="flex-row items-center border-b border-gray-300 py-2 mb-3"
                    >
                        <Text className="text-3xl font-bold text-gray-500 mr-2">Rp</Text>
                        <Text
                            className={`flex-1 text-3xl font-bold ${nominal ? 'text-gray-900' : 'text-gray-400'}`}
                            numberOfLines={1}
                        >
                            {formatRupiah(nominal)}
                        </Text>
                        <Ionicons name="keypad-outline" size={20} color="#6B7280" />
                    </Pressable>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                        {QUICK_AMOUNTS.map((value) => (
                            <TouchableOpacity
                                key={value}
                                onPress={() => {
                                    setNominal((prev) => prev + value);
                                    setError('');
                                }}
                                className="px-3 py-1.5 rounded-full bg-indigo-50 mr-2"
                            >
                                <Text className="text-xs font-semibold text-gray-800">+Rp {formatRupiah(value)}</Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </View>

                {/* Kategori, catatan, bukti */}
                <View className="bg-white rounded-2xl p-4 mb-4">
                    <Text className="text-sm text-gray-700 mb-2">
                        {keluar ? 'Kategori Pengeluaran' : 'Kategori Pemasukan'}
                    </Text>
                    <View className="flex-row flex-wrap mb-4">
                        {KATEGORI[jenis].map((k) => {
                            const active = kategori === k.label;
                            return (
                                <Pressable
                                    key={k.label}
                                    onPress={() => setKategori(k.label)}
                                    className={`flex-row items-center px-3 py-1.5 rounded-full mr-2 mb-2 ${active ? 'bg-indigo-700' : 'bg-indigo-50'}`}
                                >
                                    <Ionicons name={k.icon} size={14} color={active ? '#FFFFFF' : '#374151'} />
                                    <Text className={`text-xs font-semibold ml-1.5 ${active ? 'text-white' : 'text-gray-700'}`}>
                                        {k.label}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>

                    <Text className="text-sm text-gray-700 mb-2">Catatan Transaksi</Text>
                    <View className="flex-row bg-indigo-50 rounded-xl p-3 mb-4 min-h-[110px]">
                        <Ionicons name="create-outline" size={18} color="#374151" style={{ marginTop: 2 }} />
                        <TextInput
                            className="flex-1 ml-2 text-sm text-gray-800"
                            value={catatan}
                            onChangeText={setCatatan}
                            placeholder={keluar ? 'Contoh: Bayar makan siang kantor' : 'Contoh: Gaji bulan ini'}
                            placeholderTextColor="#9CA3AF"
                            multiline
                            textAlignVertical="top"
                            maxLength={200}
                        />
                    </View>

                    <View className="flex-row items-center justify-between mb-2">
                        <View className="flex-row items-center">
                            <Ionicons name="receipt-outline" size={16} color="#4338CA" />
                            <Text className="text-sm text-gray-700 ml-1.5">Bukti Pembayaran / Struk</Text>
                        </View>
                        <View className="px-2 py-0.5 rounded-full bg-gray-200">
                            <Text className="text-[10px] font-semibold text-gray-600">Opsional</Text>
                        </View>
                    </View>
                    <Pressable
                        onPress={segeraHadir}
                        className="border-2 border-dashed border-indigo-200 rounded-2xl p-5 items-center"
                    >
                        <View className="w-11 h-11 rounded-full bg-indigo-100 items-center justify-center mb-3">
                            <Ionicons name="document-attach-outline" size={20} color="#1F2937" />
                        </View>
                        <Text className="text-sm font-semibold text-gray-900 text-center">
                            Ketuk untuk foto struk atau unggah nota
                        </Text>
                        <Text className="text-xs text-gray-500 text-center mt-1 mb-3">
                            Format JPG, PNG, atau PDF (Maks. 5 MB)
                        </Text>
                        <View className="flex-row">
                            <TouchableOpacity onPress={segeraHadir} className="flex-row items-center px-3 py-1.5 rounded-full bg-white border border-gray-100 mr-2">
                                <Ionicons name="camera-outline" size={14} color="#4338CA" />
                                <Text className="text-xs font-semibold text-gray-800 ml-1">Kamera</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={segeraHadir} className="flex-row items-center px-3 py-1.5 rounded-full bg-white border border-gray-100">
                                <Ionicons name="images-outline" size={14} color="#4338CA" />
                                <Text className="text-xs font-semibold text-gray-800 ml-1">Pilih dari Galeri</Text>
                            </TouchableOpacity>
                        </View>
                    </Pressable>
                </View>

                {/* Rincian Transaksi */}
                <View className="bg-indigo-50 rounded-2xl p-4 mb-4">
                    <View className="flex-row items-center justify-between mb-3">
                        <Text className="text-base font-semibold text-gray-900">Rincian Transaksi</Text>
                        <View className="px-2 py-0.5 rounded-md bg-gray-200">
                            <Text className="text-[10px] text-gray-700">Estimasi Instan</Text>
                        </View>
                    </View>
                    <View className="flex-row justify-between mb-2">
                        <Text className="text-sm text-gray-700">{keluar ? 'Nominal Keluar' : 'Nominal Masuk'}</Text>
                        <Text className="text-sm text-gray-900">Rp {formatRupiah(nominal)}</Text>
                    </View>
                    <View className="flex-row justify-between mb-3">
                        <View className="flex-row items-center">
                            <Text className="text-sm text-gray-700 mr-1">Biaya Transaksi</Text>
                            <Ionicons name="information-circle-outline" size={14} color="#6B7280" />
                        </View>
                        <Text className="text-sm font-semibold text-gray-900">
                            {biaya > 0 ? `Rp ${formatRupiah(biaya)} ` : 'Gratis '}
                            {keluar && <Text className="text-xs font-normal text-teal-700">(BI-Fast)</Text>}
                        </Text>
                    </View>
                    <View className="flex-row justify-between items-center pt-3 border-t border-gray-200 mb-2">
                        <Text className="text-sm font-semibold text-gray-900">{keluar ? 'Total Dipotong' : 'Total Diterima'}</Text>
                        <Text className={`text-xl font-bold ${keluar ? 'text-red-700' : 'text-teal-700'}`}>
                            Rp {formatRupiah(keluar ? total : nominal)}
                        </Text>
                    </View>
                    <View className="flex-row justify-between">
                        <Text className="text-xs text-gray-600">{keluar ? 'Sisa Saldo Dompet' : 'Saldo Setelah Masuk'}</Text>
                        <Text className={`text-sm font-semibold ${saldoSetelah < 0 ? 'text-red-600' : 'text-teal-700'}`}>
                            {saldoSetelah < 0 ? '-' : ''}Rp {formatRupiah(Math.abs(saldoSetelah))}
                        </Text>
                    </View>
                </View>

                {error !== '' && <Text className="text-xs text-red-500 mb-3 ml-1">{error}</Text>}

                <View className="flex-row items-center justify-center">
                    <Ionicons name="lock-closed" size={13} color="#4338CA" />
                    <Text className="text-xs font-semibold text-gray-700 ml-1">
                        Dilindungi PIN 6-digit & Biometrik PayNex
                    </Text>
                </View>
            </ScrollView>

            {/* Tombol bawah */}
            <View className="flex-row bg-white px-5 pt-3" style={{ paddingBottom: insets.bottom + 12 }}>
                <TouchableOpacity
                    onPress={goBack}
                    disabled={saving}
                    className="flex-1 py-3.5 rounded-full bg-indigo-50 items-center mr-3"
                >
                    <Text className="text-base font-semibold text-gray-900">Batal</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    onPress={handleSubmit}
                    disabled={saving}
                    className={`flex-[2] flex-row py-3.5 rounded-full bg-indigo-700 items-center justify-center ${saving ? 'opacity-50' : ''}`}
                >
                    <Text className="text-base font-semibold text-white mr-1.5">
                        {saving ? 'Memproses...' : keluar ? 'Lanjutkan Cash-Out' : 'Lanjutkan Cash-In'}
                    </Text>
                    {!saving && <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />}
                </TouchableOpacity>
            </View>
        </View>
    );
}
