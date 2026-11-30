import React, { useCallback, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Pressable,
    RefreshControl,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../lib/supabase';
import { formatRupiah } from '../utils/format';

const PROFILE = {
    nama: 'Laura Meisya Wijaya',
    prodi: 'Manajemen Informatika',
    nim: '240444020024',
};

interface Dompet {
    id: number;
    name: string;
    balance: number;
    cardBackground: string;
    cardColor: string;
}

type IconName = React.ComponentProps<typeof Ionicons>['name'];
type JenisTransaksi = 'in' | 'out';

interface Transaksi {
    id: number;
    title: string;
    dompet: string;
    waktu: string;
    amount: number;
    jenis: JenisTransaksi;
    keterangan: string;
    icon: IconName;
}

// Contoh data transaksi (belum ada tabel transaksi di Supabase)
const TRANSAKSI: Transaksi[] = [
    { id: 1, title: 'Transfer dari BCA', dompet: 'Dompet Utama', waktu: 'Hari ini, 14:20', amount: 2000000, jenis: 'in', keterangan: 'Berhasil', icon: 'arrow-down' },
    { id: 2, title: 'Kopi Kenangan (QRIS)', dompet: 'Belanja Harian', waktu: 'Hari ini, 10:15', amount: 38000, jenis: 'out', keterangan: 'QRIS Merchant', icon: 'cafe-outline' },
    { id: 3, title: 'Gaji Bulanan - PT Digital', dompet: 'Tabungan Masa Depan', waktu: 'Kemarin, 09:00', amount: 10000000, jenis: 'in', keterangan: 'Payroll', icon: 'cash-outline' },
    { id: 4, title: 'Tagihan Listrik PLN', dompet: 'Dompet Utama', waktu: '12 Mar 2025', amount: 450000, jenis: 'out', keterangan: 'Utilitas', icon: 'flash-outline' },
];

const FILTERS: { key: 'all' | JenisTransaksi; label: string }[] = [
    { key: 'all', label: 'Semua' },
    { key: 'in', label: 'Cash-In (Masuk)' },
    { key: 'out', label: 'Cash-Out (Keluar)' },
];

const NAV_ITEMS: { label: string; icon: IconName }[] = [
    { label: 'Beranda', icon: 'grid-outline' },
    { label: 'Dompet', icon: 'card-outline' },
    { label: 'Transaksi', icon: 'receipt-outline' },
    { label: 'Profil', icon: 'person-outline' },
];

const initials = (name: string) =>
    name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

/* Tombol ikon bulat di header */
const IconCircle = ({ icon, onPress, dot }: { icon: IconName; onPress?: () => void; dot?: boolean }) => (
    <TouchableOpacity
        onPress={onPress}
        className="w-11 h-11 rounded-full bg-indigo-50 items-center justify-center ml-2"
    >
        <Ionicons name={icon} size={20} color="#1F2937" />
        {dot && <View className="absolute top-2 right-2.5 w-2.5 h-2.5 rounded-full bg-red-500 border border-white" />}
    </TouchableOpacity>
);

/* Kartu satu dompet (scroll horizontal) */
const DompetCard = ({ dompet, utama }: { dompet: Dompet; utama: boolean }) => (
    <View
        className="w-72 rounded-2xl p-4 mr-3"
        style={{ backgroundColor: dompet.cardBackground }}
    >
        <View className="flex-row items-start justify-between">
            <View className="flex-1 mr-2">
                <Text className="text-[10px] tracking-widest opacity-80" style={{ color: dompet.cardColor }}>
                    {utama ? 'REKENING UTAMA' : 'DOMPET PAYNEX'}
                </Text>
                <Text className="text-lg font-bold" style={{ color: dompet.cardColor }} numberOfLines={1}>
                    {dompet.name}
                </Text>
            </View>
            <View className="flex-row items-center">
                <Ionicons name="wifi" size={16} color={dompet.cardColor} style={{ transform: [{ rotate: '90deg' }], marginRight: 6 }} />
                <View className="px-2 py-0.5 rounded-md bg-white/20">
                    <Text className="text-[10px] font-bold" style={{ color: dompet.cardColor }}>PAYNEX</Text>
                </View>
            </View>
        </View>

        <View className="flex-row items-center my-4">
            <View className="w-9 h-6 rounded-md bg-yellow-300 mr-3" />
            <Text className="text-sm tracking-widest" style={{ color: dompet.cardColor }}>
                •••• {String(dompet.id).padStart(4, '0').slice(-4)}
            </Text>
        </View>

        <View className="flex-row items-end justify-between">
            <View>
                <Text className="text-xs opacity-80" style={{ color: dompet.cardColor }}>Saldo Tersedia</Text>
                <Text className="text-lg font-bold" style={{ color: dompet.cardColor }}>
                    Rp {formatRupiah(dompet.balance)}
                </Text>
            </View>
            {utama && (
                <View className="px-3 py-1 rounded-md bg-white/20">
                    <Text className="text-xs font-semibold" style={{ color: dompet.cardColor }}>Utama</Text>
                </View>
            )}
        </View>
    </View>
);

/* Satu baris transaksi */
const TransaksiRow = ({ item }: { item: Transaksi }) => {
    const masuk = item.jenis === 'in';
    return (
        <View className="flex-row items-center bg-white rounded-2xl p-4 mb-3">
            <View className={`w-11 h-11 rounded-xl items-center justify-center mr-3 ${masuk ? 'bg-teal-100' : 'bg-red-50'}`}>
                <Ionicons
                    name={item.icon}
                    size={20}
                    color={masuk ? '#0F766E' : '#DC2626'}
                    style={item.icon === 'arrow-down' ? { transform: [{ rotate: '45deg' }] } : undefined}
                />
            </View>
            <View className="flex-1 mr-2">
                <Text className="text-sm font-semibold text-gray-900" numberOfLines={1}>{item.title}</Text>
                <View className="flex-row items-center mt-1">
                    <View className="px-1.5 py-0.5 rounded bg-indigo-50 mr-1.5 flex-shrink">
                        <Text className="text-[10px] text-gray-600" numberOfLines={1}>{item.dompet}</Text>
                    </View>
                    <Text className="text-[10px] text-gray-500">• {item.waktu}</Text>
                </View>
            </View>
            <View className="items-end">
                <Text className={`text-sm font-bold ${masuk ? 'text-teal-700' : 'text-gray-900'}`}>
                    {masuk ? '+' : '-'}Rp {formatRupiah(item.amount)}
                </Text>
                <Text className="text-[10px] font-semibold text-gray-600 mt-0.5">{item.keterangan}</Text>
            </View>
        </View>
    );
};

export default function MainScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const [email, setEmail] = useState('');
    const [nama, setNama] = useState(PROFILE.nama);
    const [dompetList, setDompetList] = useState<Dompet[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState('');
    const [hideSaldo, setHideSaldo] = useState(false);
    const [filter, setFilter] = useState<'all' | JenisTransaksi>('all');

    const totalSaldo = dompetList.reduce((sum, d) => sum + d.balance, 0);
    const totalMasuk = TRANSAKSI.filter((t) => t.jenis === 'in').reduce((s, t) => s + t.amount, 0);
    const totalKeluar = TRANSAKSI.filter((t) => t.jenis === 'out').reduce((s, t) => s + t.amount, 0);
    const transaksiTampil = filter === 'all' ? TRANSAKSI : TRANSAKSI.filter((t) => t.jenis === filter);

    // Ambil user login + semua dompet miliknya dari Supabase
    const loadData = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            router.replace('/SignIn-Screen');
            return;
        }
        setEmail(user.email ?? '');
        setNama(user.user_metadata?.name || PROFILE.nama);

        const { data, error } = await supabase
            .from('dompet')
            .select('id, name, balance, cardBackground, cardColor')
            .eq('userId', user.id)
            .order('created_at', { ascending: true });

        if (error) {
            setError(error.message);
        } else {
            setError('');
            setDompetList((data ?? []) as Dompet[]);
        }
        setLoading(false);
    };

    // Dimuat ulang setiap layar tampil (termasuk setelah kembali dari Tambah Dompet)
    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [])
    );

    const handleRefresh = async () => {
        setRefreshing(true);
        await loadData();
        setRefreshing(false);
    };

    const handleSignOut = async () => {
        await supabase.auth.signOut();
        router.replace('/SignIn-Screen');
    };

    // Data diri + tombol sign out
    const showProfile = () => {
        Alert.alert(
            nama,
            `NIM: ${PROFILE.nim}\nProgram Studi: ${PROFILE.prodi}\nEmail: ${email || '-'}`,
            [
                { text: 'Tutup', style: 'cancel' },
                { text: 'Sign out', style: 'destructive', onPress: handleSignOut },
            ]
        );
    };

    const comingSoon = () => Alert.alert('Segera hadir', 'Fitur ini belum tersedia.');

    const saldoText = (value: number) => (hideSaldo ? '••••••' : formatRupiah(value));

    return (
        <View className="flex-1 bg-[#F5F6FB]">
            {/* Header atas */}
            <View
                className="flex-row items-center bg-white px-5 pb-3"
                style={{ paddingTop: insets.top + 10 }}
            >
                <View className="w-10 h-10 rounded-xl bg-indigo-50 items-center justify-center mr-3">
                    <Ionicons name="wallet-outline" size={20} color="#3730A3" />
                </View>
                <View className="flex-1">
                    <Text className="text-[10px] font-semibold tracking-widest text-gray-500">PAYNEX WALLET</Text>
                    <Text className="text-lg font-bold text-gray-900">Beranda</Text>
                </View>
                <Pressable onPress={comingSoon} hitSlop={8} className="mr-4">
                    <Ionicons name="notifications-outline" size={22} color="#1F2937" />
                </Pressable>
                <Pressable onPress={showProfile} className="w-9 h-9 rounded-full bg-indigo-700 items-center justify-center">
                    <Ionicons name="person-outline" size={18} color="#FFFFFF" />
                </Pressable>
            </View>

            <ScrollView
                className="flex-1"
                contentContainerStyle={{ paddingTop: 16, paddingBottom: 24 }}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
                showsVerticalScrollIndicator={false}
            >
                {/* Sapaan */}
                <View className="flex-row items-center px-5 mb-4">
                    <View className="w-14 h-14 rounded-xl bg-indigo-600 items-center justify-center mr-3">
                        <Text className="text-lg font-bold text-white">{initials(nama)}</Text>
                        <View className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-green-500 border-2 border-white" />
                    </View>
                    <View className="flex-1">
                        <Text className="text-lg font-bold text-gray-900" numberOfLines={1}>
                            Halo, {nama.split(' ').slice(0, 2).join(' ')} 👋
                        </Text>
                        <View className="flex-row mt-1">
                            <View className="flex-row items-center px-2 py-0.5 rounded-md bg-indigo-100 mr-1.5">
                                <Ionicons name="checkmark-circle" size={12} color="#4338CA" />
                                <Text className="text-[10px] font-semibold text-indigo-700 ml-1">VIP Member</Text>
                            </View>
                            <View className="px-2 py-0.5 rounded-md bg-teal-100">
                                <Text className="text-[10px] font-semibold text-teal-700">Tier Platinum</Text>
                            </View>
                        </View>
                    </View>
                    <IconCircle icon="scan-outline" onPress={comingSoon} />
                    <IconCircle icon="notifications-outline" onPress={comingSoon} dot />
                </View>

                {/* Kartu total saldo */}
                <View className="mx-5 rounded-3xl bg-indigo-600 p-5 mb-5 overflow-hidden">
                    <View className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/10" />
                    <View className="absolute -bottom-16 -left-10 w-44 h-44 rounded-full bg-indigo-800/40" />

                    <View className="flex-row items-center justify-between mb-3">
                        <View className="flex-row items-center">
                            <View className="w-2 h-2 rounded-full bg-green-400 mr-2" />
                            <Text className="text-[11px] font-semibold tracking-wider text-indigo-100">
                                TOTAL SALDO TERGABUNG
                            </Text>
                        </View>
                        <Pressable onPress={() => setHideSaldo((h) => !h)} hitSlop={10}>
                            <Ionicons name={hideSaldo ? 'eye-off-outline' : 'eye-outline'} size={20} color="#E0E7FF" />
                        </Pressable>
                    </View>

                    {loading ? (
                        <ActivityIndicator color="#FFFFFF" style={{ alignSelf: 'flex-start', marginVertical: 12 }} />
                    ) : (
                        <View className="flex-row items-end mb-5">
                            <Text className="text-base text-indigo-100 mr-1.5 mb-1">Rp</Text>
                            <Text className="text-3xl font-bold text-white" numberOfLines={1} adjustsFontSizeToFit>
                                {saldoText(totalSaldo)}
                            </Text>
                        </View>
                    )}

                    <View className="flex-row">
                        <View className="flex-1 flex-row items-center bg-white/15 rounded-xl p-2.5 mr-2">
                            <View className="w-8 h-8 rounded-lg bg-teal-700 items-center justify-center mr-2">
                                <Ionicons name="arrow-down" size={16} color="#FFFFFF" />
                            </View>
                            <View className="flex-1">
                                <Text className="text-[10px] text-indigo-100" numberOfLines={1}>Pemasukan (CI)</Text>
                                <Text className="text-xs font-bold text-green-300" numberOfLines={1}>
                                    +Rp {saldoText(totalMasuk)}
                                </Text>
                            </View>
                        </View>
                        <View className="flex-1 flex-row items-center bg-white/15 rounded-xl p-2.5">
                            <View className="w-8 h-8 rounded-lg bg-red-700 items-center justify-center mr-2">
                                <Ionicons name="arrow-up" size={16} color="#FFFFFF" />
                            </View>
                            <View className="flex-1">
                                <Text className="text-[10px] text-indigo-100" numberOfLines={1}>Pengeluaran (CO)</Text>
                                <Text className="text-xs font-bold text-red-200" numberOfLines={1}>
                                    -Rp {saldoText(totalKeluar)}
                                </Text>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Tombol Cash-In / Cash-Out */}
                <View className="flex-row px-5 mb-6">
                    <TouchableOpacity
                        onPress={() => router.push({ pathname: '/Transaksi', params: { jenis: 'in' } })}
                        className="flex-1 flex-row items-center bg-white rounded-2xl p-3 mr-3"
                    >
                        <View className="w-11 h-11 rounded-xl bg-teal-100 items-center justify-center mr-3">
                            <Ionicons name="add-circle-outline" size={24} color="#0F766E" />
                        </View>
                        <View>
                            <Text className="text-sm font-bold text-gray-900">Cash-In</Text>
                            <Text className="text-[10px] font-semibold text-teal-700">Masuk / Top Up</Text>
                        </View>
                    </TouchableOpacity>
                    <TouchableOpacity
                        onPress={() => router.push({ pathname: '/Transaksi', params: { jenis: 'out' } })}
                        className="flex-1 flex-row items-center bg-white rounded-2xl p-3"
                    >
                        <View className="w-11 h-11 rounded-xl bg-red-50 items-center justify-center mr-3">
                            <Ionicons name="arrow-up-circle-outline" size={24} color="#DC2626" />
                        </View>
                        <View>
                            <Text className="text-sm font-bold text-gray-900">Cash-Out</Text>
                            <Text className="text-[10px] font-semibold text-red-600">Keluar / Tarik</Text>
                        </View>
                    </TouchableOpacity>
                </View>

                {/* Dompet Saya */}
                <View className="flex-row items-center justify-between px-5 mb-3">
                    <View className="flex-row items-center">
                        <Text className="text-lg font-bold text-gray-900 mr-2">Dompet Saya</Text>
                        <View className="px-2 py-0.5 rounded-md bg-gray-200">
                            <Text className="text-[10px] font-semibold text-gray-600">{dompetList.length} Dompet</Text>
                        </View>
                    </View>
                    <Pressable onPress={() => router.push('/Tambah-Dompet')} hitSlop={8}>
                        <Text className="text-sm font-semibold text-indigo-700">+ Tambah</Text>
                    </Pressable>
                </View>

                {error !== '' && (
                    <Text className="text-xs text-red-500 mb-3 mx-5">{error}</Text>
                )}

                {!loading && dompetList.length === 0 && error === '' ? (
                    <Pressable
                        onPress={() => router.push('/Tambah-Dompet')}
                        className="mx-5 mb-6 border border-dashed border-gray-300 rounded-2xl p-6 items-center"
                    >
                        <Ionicons name="wallet-outline" size={28} color="#9CA3AF" />
                        <Text className="text-sm text-gray-500 mt-2 text-center">
                            Belum ada dompet. Ketuk untuk menambahkan dompet pertama Anda.
                        </Text>
                    </Pressable>
                ) : (
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={{ paddingHorizontal: 20 }}
                        className="mb-6"
                    >
                        {dompetList.map((dompet, index) => (
                            <DompetCard key={dompet.id} dompet={dompet} utama={index === 0} />
                        ))}
                    </ScrollView>
                )}

                {/* Promo */}
                <View className="mx-5 flex-row items-center bg-white rounded-2xl p-4 mb-6">
                    <View className="w-12 h-12 rounded-xl bg-indigo-600 items-center justify-center mr-3">
                        <Ionicons name="flash-outline" size={22} color="#FFFFFF" />
                    </View>
                    <View className="flex-1 mr-2">
                        <View className="flex-row items-center mb-1">
                            <View className="px-1.5 py-0.5 rounded bg-cyan-200 mr-2">
                                <Text className="text-[10px] font-bold text-gray-900">PROMO SPESIAL</Text>
                            </View>
                            <Text className="text-[10px] font-semibold text-indigo-700">S/d 31 Mar</Text>
                        </View>
                        <Text className="text-sm font-bold text-gray-900">Cashback 20% Bayar Listrik & QRIS</Text>
                        <Text className="text-[10px] text-gray-500 mt-0.5">Maksimal pengembalian Rp 50.000</Text>
                    </View>
                    <TouchableOpacity onPress={comingSoon} className="px-3 py-1.5 rounded-full bg-indigo-700">
                        <Text className="text-xs font-semibold text-white">Klaim</Text>
                    </TouchableOpacity>
                </View>

                {/* Transaksi Terakhir */}
                <View className="flex-row items-center justify-between px-5 mb-3">
                    <Text className="text-lg font-bold text-gray-900">Transaksi Terakhir</Text>
                    <Pressable onPress={comingSoon} hitSlop={8}>
                        <Text className="text-sm font-semibold text-indigo-700">Lihat Semua</Text>
                    </Pressable>
                </View>

                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ paddingHorizontal: 20 }}
                    className="mb-4"
                >
                    {FILTERS.map((f) => {
                        const active = filter === f.key;
                        return (
                            <TouchableOpacity
                                key={f.key}
                                onPress={() => setFilter(f.key)}
                                className={`px-4 py-1.5 rounded-full mr-2 ${active ? 'bg-indigo-700' : 'bg-indigo-50'}`}
                            >
                                <Text className={`text-xs font-semibold ${active ? 'text-white' : 'text-gray-600'}`}>
                                    {f.label}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>

                <View className="px-5">
                    {transaksiTampil.map((item) => (
                        <TransaksiRow key={item.id} item={item} />
                    ))}
                </View>
            </ScrollView>

            {/* Navigasi bawah */}
            <View
                className="flex-row bg-white border-t border-gray-100 pt-2.5"
                style={{ paddingBottom: insets.bottom + 8 }}
            >
                {NAV_ITEMS.map((item, index) => {
                    const active = index === 0;
                    return (
                        <Pressable
                            key={item.label}
                            onPress={() => {
                                if (item.label === 'Dompet') router.push('/Tambah-Dompet');
                                else if (item.label === 'Transaksi') router.push('/Transaksi');
                                else if (item.label === 'Profil') showProfile();
                                else if (!active) comingSoon();
                            }}
                            className="flex-1 items-center"
                        >
                            <Ionicons name={item.icon} size={22} color={active ? '#3730A3' : '#374151'} />
                            <Text className={`text-[11px] font-semibold mt-0.5 ${active ? 'text-indigo-800' : 'text-gray-700'}`}>
                                {item.label}
                            </Text>
                        </Pressable>
                    );
                })}
            </View>
        </View>
    );
}
