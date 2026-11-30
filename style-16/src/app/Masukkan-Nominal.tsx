import React, { useState } from 'react';
import { Pressable, Text, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { setPendingNominal } from '../lib/nominalStore';
import { formatRupiah } from '../utils/format';

// Batas kolom integer di PostgreSQL
const MAX_BALANCE = 2147483647;

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'del'];

export default function MasukkanNominalScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const params = useLocalSearchParams<{ jenis?: string; nominal?: string; saldo?: string; biaya?: string }>();

    const keluar = params.jenis !== 'in';
    const saldo = params.saldo ? Number(params.saldo) : null; // null = belum ada dompet
    const biaya = Number(params.biaya) || 0;
    const [value, setValue] = useState(Number(params.nominal) || 0);

    // Batas nominal: cash-out = saldo dikurangi biaya, cash-in = sisa ruang sampai batas maksimum
    const batas = keluar ? Math.max((saldo ?? 0) - biaya, 0) : MAX_BALANCE - (saldo ?? 0);
    const melebihi = value > batas;
    const bisaLanjut = value > 0 && !melebihi && saldo !== null;

    const quickPicks = [
        { label: '50.000', value: 50000 },
        { label: '100.000', value: 100000 },
        { label: '250.000', value: 250000 },
        { label: '500.000', value: 500000 },
        { label: '1.000.000', value: 1000000 },
        keluar ? { label: 'Semua Saldo', value: batas } : { label: '5.000.000', value: 5000000 },
    ];

    const tekan = (key: string) => {
        if (key === 'del') {
            setValue((v) => Math.floor(v / 10));
            return;
        }
        setValue((v) => {
            const next = Number(String(v) + key);
            // Abaikan input yang melewati batas integer
            return next > MAX_BALANCE ? v : next;
        });
    };

    const goBack = () => {
        if (router.canGoBack()) router.back();
        else router.replace('/Transaksi');
    };

    const handleLanjut = () => {
        setPendingNominal(value);
        goBack();
    };

    let status: { text: string; ok: boolean } | null = null;
    if (saldo === null) {
        status = { text: 'Pilih dompet terlebih dahulu', ok: false };
    } else if (value > 0 && melebihi) {
        status = keluar
            ? { text: `Saldo tidak mencukupi (maks. Rp ${formatRupiah(batas)})`, ok: false }
            : { text: 'Saldo dompet melebihi batas maksimum', ok: false };
    } else if (value > 0) {
        status = keluar
            ? { text: 'Saldo mencukupi untuk transaksi', ok: true }
            : { text: `Saldo menjadi Rp ${formatRupiah(saldo + value)}`, ok: true };
    }

    return (
        <View className="flex-1 bg-[#F5F6FB]">
            {/* Header */}
            <View className="flex-row items-center bg-white px-5 pb-4" style={{ paddingTop: insets.top + 12 }}>
                <Pressable onPress={goBack} hitSlop={10} className="mr-4">
                    <Ionicons name="arrow-back" size={24} color="#111827" />
                </Pressable>
                <Text className="text-lg font-bold text-gray-900">Masukkan Nominal</Text>
            </View>

            <View className="flex-1 px-5 pt-4" style={{ paddingBottom: insets.bottom + 16 }}>
                {/* Tampilan nominal */}
                <Text className="text-xs font-semibold tracking-widest text-gray-600 text-center">
                    {keluar ? 'NOMINAL CASH-OUT' : 'NOMINAL CASH-IN'}
                </Text>
                <View className="flex-row items-center justify-center mt-1">
                    <Text className="text-2xl font-bold text-indigo-700 mr-2">Rp</Text>
                    <Text
                        className={`text-4xl font-bold ${value ? 'text-gray-900' : 'text-gray-300'}`}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                    >
                        {formatRupiah(value)}
                    </Text>
                    {value > 0 && (
                        <Pressable
                            onPress={() => setValue(0)}
                            hitSlop={8}
                            className="w-7 h-7 rounded-full bg-indigo-100 items-center justify-center ml-3"
                        >
                            <Ionicons name="close" size={16} color="#374151" />
                        </Pressable>
                    )}
                </View>
                <View className="h-5 flex-row items-center justify-center mt-1 mb-4">
                    {status && (
                        <>
                            <Ionicons
                                name={status.ok ? 'checkmark-circle-outline' : 'alert-circle-outline'}
                                size={14}
                                color={status.ok ? '#047857' : '#DC2626'}
                            />
                            <Text className={`text-xs ml-1 ${status.ok ? 'text-green-700' : 'text-red-600'}`}>
                                {status.text}
                            </Text>
                        </>
                    )}
                </View>

                {/* Pilihan cepat */}
                <Text className="text-[11px] font-semibold tracking-wider text-gray-600 mb-2">PILIHAN CEPAT</Text>
                <View className="flex-row flex-wrap justify-between mb-6">
                    {quickPicks.map((item, index) => {
                        const spesial = index === quickPicks.length - 1 && keluar;
                        const active = value === item.value && value > 0;
                        return (
                            <TouchableOpacity
                                key={item.label}
                                onPress={() => setValue(Math.min(item.value, MAX_BALANCE))}
                                className={`w-[31.5%] py-2.5 rounded-lg items-center mb-2 ${active ? 'bg-indigo-700' : spesial ? 'bg-indigo-100' : 'bg-indigo-50'}`}
                            >
                                <Text
                                    className={`text-sm ${active ? 'text-white font-semibold' : spesial ? 'text-indigo-900 font-semibold' : 'text-gray-800'}`}
                                >
                                    {item.label}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                {/* Keypad angka */}
                <View className="flex-row flex-wrap justify-between bg-indigo-50/60 rounded-2xl p-2 mb-6">
                    {KEYS.map((key) => (
                        <TouchableOpacity
                            key={key}
                            onPress={() => tekan(key)}
                            onLongPress={key === 'del' ? () => setValue(0) : undefined}
                            activeOpacity={0.6}
                            className="w-[32%] h-12 rounded-lg bg-white items-center justify-center mb-1.5"
                        >
                            {key === 'del' ? (
                                <Ionicons name="backspace-outline" size={22} color="#111827" />
                            ) : (
                                <Text className={`${key === '000' ? 'text-base' : 'text-xl'} text-gray-900`}>{key}</Text>
                            )}
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Tombol lanjut */}
                <TouchableOpacity
                    onPress={handleLanjut}
                    disabled={!bisaLanjut}
                    className={`flex-row py-4 rounded-full bg-indigo-600 items-center justify-center ${bisaLanjut ? '' : 'opacity-40'}`}
                >
                    <Text className="text-base font-semibold text-white mr-1.5">Lanjutkan</Text>
                    <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                </TouchableOpacity>
            </View>
        </View>
    );
}
