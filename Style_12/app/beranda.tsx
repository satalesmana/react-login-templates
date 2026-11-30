import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Image, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { setUser } from '../lib/slices/authSlice';
import { DompetRow, setRows } from '../lib/slices/dompetSlice';
import { setTransaksi, TransaksiRow } from '../lib/slices/transaksiSlice';
import { useAppDispatch, useAppSelector } from '../lib/store';
import { supabase } from '../lib/supabase';

function formatRupiah(n: number) {
  return 'Rp ' + n.toLocaleString('id-ID');
}

type FilterTab = 'semua' | 'in' | 'out';

export default function BerandaScreen() {
  const dispatch = useAppDispatch();
  const userEmail = useAppSelector((state) => state.auth.email);
  const rows = useAppSelector((state) => state.dompet.rows);
  const transaksi = useAppSelector((state) => state.transaksi.rows);
  const [filter, setFilter] = useState<FilterTab>('semua');
  const [displayName, setDisplayName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [showBalance, setShowBalance] = useState(true);
  const dompetScrollRef = useRef<ScrollView>(null);
  const [dompetScrollX, setDompetScrollX] = useState(0);

  // Geser daftar dompet pakai tombol panah (geser sentuh di web kadang
  // ketangkep scroll vertikal, jadi tombol ini yang paling bisa diandelin).
  const scrollDompet = (dir: 1 | -1) => {
    dompetScrollRef.current?.scrollTo({
      x: Math.max(0, dompetScrollX + dir * 252),
      animated: true,
    });
  };

  const totalSaldo = rows.reduce((sum, r) => sum + (r.balance || 0), 0);
  const totalIn = transaksi
    .filter((t) => t.jenis === 'in')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalOut = transaksi
    .filter((t) => t.jenis === 'out')
    .reduce((sum, t) => sum + t.amount + (t.fee || 0), 0);
  const filteredTransaksi = transaksi.filter(
    (t) => filter === 'semua' || t.jenis === filter,
  );

  const loadRows = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { data, error } = await supabase
      .from('dompet')
      .select()
      .eq('userid', user.id)
      .order('created_at', { ascending: false });
    if (!error && data) dispatch(setRows(data as DompetRow[]));
  };

  const loadTransaksi = async (userId: string) => {
    const { data, error } = await supabase
      .from('transaksi_dompet')
      .select()
      .eq('userid', userId)
      .order('created_at', { ascending: false });
    if (!error && data) dispatch(setTransaksi(data as TransaksiRow[]));
  };

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) {
        router.replace('/sign-in');
        return;
      }
      if (data.user.email) dispatch(setUser(data.user.email));
      const meta = data.user.user_metadata as any;
      setDisplayName(meta?.full_name?.trim() || data.user.email || '');
      setAvatarUrl(meta?.avatar_url || '');
      loadRows();
      loadTransaksi(data.user.id);
    });
  }, [dispatch]);

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="flex-row items-center justify-between px-6 mt-2">
          <View className="flex-row items-center">
            <View className="w-10 h-10 rounded-full bg-[#eef2ff] items-center justify-center">
              <Ionicons name="wallet-outline" size={20} color="#4f46e5" />
            </View>
            <View className="ml-3">
              <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-gray-400 text-[10px] font-bold tracking-widest">
                PAYNEX WALLET
              </Text>
              <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold' }} className="text-black text-lg font-extrabold leading-5">
                Beranda
              </Text>
            </View>
          </View>
          <View className="flex-row items-center">
            <Ionicons name="notifications-outline" size={22} color="#374151" />
            <View className="w-9 h-9 rounded-full bg-[#1e1b4b] items-center justify-center ml-3">
              <Ionicons name="person" size={18} color="#ffffff" />
            </View>
          </View>
        </View>
        <View className="flex-row items-center px-6 mt-5">
          {avatarUrl ? (
            <Image
              source={{ uri: avatarUrl }}
              style={{ width: 56, height: 56, borderRadius: 28 }}
            />
          ) : (
            <View className="w-14 h-14 rounded-full bg-[#4f46e5] items-center justify-center">
              <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold' }} className="text-white text-xl font-extrabold">
                {(displayName || userEmail || '?').charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <View className="flex-1 ml-3">
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-black text-lg" numberOfLines={1}>
              <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400">Halo, </Text>
              <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold' }} className="font-extrabold">
                {displayName || 'Memuat...'}
              </Text>
              <Text> 👋</Text>
            </Text>
            <View className="flex-row items-center mt-1">
              <View className="bg-[#ede9fe] rounded-full px-2 py-1 flex-row items-center">
                <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-[#4f46e5] text-[10px] font-bold">
                  ◆ VIP Member
                </Text>
              </View>
              <View className="bg-[#dcfce7] rounded-full px-2 py-1 ml-2">
                <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-[#15803d] text-[10px] font-bold">
                  Tier Platinum
                </Text>
              </View>
            </View>
          </View>
          <View className="flex-row items-center ml-2">
            <View className="w-10 h-10 rounded-full bg-[#f3f4f6] items-center justify-center">
              <Ionicons name="qr-code-outline" size={20} color="#4f46e5" />
            </View>
            <View className="w-10 h-10 rounded-full bg-[#f3f4f6] items-center justify-center ml-2">
              <Ionicons name="notifications-outline" size={20} color="#374151" />
              <View className="absolute top-2 right-2 w-2 h-2 rounded-full bg-red-500" />
            </View>
          </View>
        </View>

        {/* Kartu total saldo — gradient indigo + lingkaran hiasan. */}
        <LinearGradient
          colors={['#6366f1', '#4f46e5', '#3730a3']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            borderRadius: 24,
            padding: 20,
            marginHorizontal: 24,
            marginTop: 16,
            overflow: 'hidden',
          }}
        >
          <View
            style={{
              position: 'absolute',
              width: 180,
              height: 180,
              borderRadius: 90,
              backgroundColor: 'rgba(255,255,255,0.08)',
              top: -70,
              right: -40,
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: 140,
              height: 140,
              borderRadius: 70,
              backgroundColor: 'rgba(255,255,255,0.06)',
              bottom: -60,
              left: -30,
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: 90,
              height: 90,
              borderRadius: 45,
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.15)',
              top: 24,
              right: 60,
            }}
          />
          <View className="flex-row items-center justify-between">
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-white/80 text-xs">
              <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-emerald-400">● </Text>
              TOTAL SALDO TERGABUNG
            </Text>
            <TouchableOpacity onPress={() => setShowBalance(!showBalance)}>
              <Ionicons
                name={showBalance ? 'eye-outline' : 'eye-off-outline'}
                size={20}
                color="#ffffff"
              />
            </TouchableOpacity>
          </View>
          <View className="flex-row items-baseline mt-2">
            <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-white text-lg font-bold">Rp </Text>
            <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold' }} className="text-white text-4xl font-extrabold">
              {showBalance ? totalSaldo.toLocaleString('id-ID') : '••••••••'}
            </Text>
          </View>
          {/* Kotak CI/CO berdampingan (layout awal) — teks nominal dikecilin
              (11px + adjustsFontSizeToFit) supaya angka panjang kayak
              "- Rp 1.880.500" muat di dalam kotak. */}
          <View className="flex-row mt-4 gap-3">
            <View
              className="flex-1 flex-row items-center bg-white/15 rounded-2xl px-2 py-2"
              style={{ borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' }}
            >
              <View className="w-7 h-7 rounded-lg bg-[#16a34a] items-center justify-center">
                <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-white text-sm font-bold">↓</Text>
              </View>
              <View className="ml-2 flex-1 min-w-0">
                <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-white/80 text-[9px]">Pemasukan (CI)</Text>
                <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-white font-bold text-[11px]" numberOfLines={1} adjustsFontSizeToFit>{'+ ' + formatRupiah(totalIn)}</Text>
              </View>
            </View>
            <View
              className="flex-1 flex-row items-center bg-white/15 rounded-2xl px-2 py-2"
              style={{ borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' }}
            >
              <View className="w-7 h-7 rounded-lg bg-[#dc2626] items-center justify-center">
                <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-white text-sm font-bold">↑</Text>
              </View>
              <View className="ml-2 flex-1 min-w-0">
                <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-white/80 text-[9px]">Pengeluaran (CO)</Text>
                <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-white font-bold text-[11px]" numberOfLines={1} adjustsFontSizeToFit>{'- ' + formatRupiah(totalOut)}</Text>
              </View>
            </View>
          </View>
        </LinearGradient>

        {/* Cash-In / Cash-Out — kartu putih + ikon lingkaran + chevron. */}
        <View className="flex-row gap-3 px-6 mt-4">
          <TouchableOpacity
            onPress={() =>
              router.push({ pathname: '/nominal', params: { mode: 'in' } })
            }
            activeOpacity={0.8}
            className="flex-1 bg-white rounded-2xl p-3 flex-row items-center border border-gray-100"
            style={{
              shadowColor: '#000',
              shadowOpacity: 0.06,
              shadowRadius: 8,
              shadowOffset: { width: 0, height: 2 },
              elevation: 2,
            }}
          >
            <View className="w-11 h-11 rounded-full bg-[#ecfdf5] items-center justify-center">
              <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-emerald-600 text-xl font-bold">↓</Text>
            </View>
            <View className="flex-1 ml-3">
              <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-black font-bold">Cash-In</Text>
              <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400 text-xs mt-0.5">Top Up</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#9ca3af" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() =>
              router.push({ pathname: '/nominal', params: { mode: 'out' } })
            }
            activeOpacity={0.8}
            className="flex-1 bg-white rounded-2xl p-3 flex-row items-center border border-gray-100"
            style={{
              shadowColor: '#000',
              shadowOpacity: 0.06,
              shadowRadius: 8,
              shadowOffset: { width: 0, height: 2 },
              elevation: 2,
            }}
          >
            <View className="w-11 h-11 rounded-full bg-[#fff1f2] items-center justify-center">
              <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-rose-600 text-xl font-bold">↑</Text>
            </View>
            <View className="flex-1 ml-3">
              <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-black font-bold">Cash-Out</Text>
              <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400 text-xs mt-0.5">Penarikan</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#9ca3af" />
          </TouchableOpacity>
        </View>

        {/* Dompet Saya */}
        <View className="flex-row justify-between items-center px-6 mt-6">
          <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="font-bold text-black text-lg">Dompet Saya</Text>
          <View className="flex-row items-center">
            <TouchableOpacity
              onPress={() => scrollDompet(-1)}
              disabled={dompetScrollX <= 0}
              activeOpacity={0.7}
              className="w-7 h-7 rounded-full bg-[#f3f4f6] items-center justify-center mr-1"
              style={{ opacity: dompetScrollX <= 0 ? 0.4 : 1 }}
            >
              <Ionicons name="chevron-back" size={16} color="#4f46e5" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => scrollDompet(1)}
              activeOpacity={0.7}
              className="w-7 h-7 rounded-full bg-[#f3f4f6] items-center justify-center mr-2"
            >
              <Ionicons name="chevron-forward" size={16} color="#4f46e5" />
            </TouchableOpacity>
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400 text-sm mr-3">
              {rows.length} Dompet
            </Text>
            <TouchableOpacity onPress={() => router.push('/dompet')}>
              <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-[#4f46e5] font-bold">+ Tambah</Text>
            </TouchableOpacity>
          </View>
        </View>
        <ScrollView
          ref={dompetScrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mt-3"
          contentContainerStyle={{ paddingHorizontal: 24, gap: 12 }}
          snapToInterval={252}
          snapToAlignment="start"
          decelerationRate="fast"
          scrollEventThrottle={16}
          onScroll={(e) => setDompetScrollX(e.nativeEvent.contentOffset.x)}
        >
          {rows.length === 0 ? (
            <View className="bg-[#f5f5f5] rounded-2xl p-5 w-64">
              <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-500">
                Belum ada dompet. Tambah dompet pertama lo.
              </Text>
            </View>
          ) : (
            rows.map((r) => {
              const isUtama = r.name === 'Dompet Utama';
              return (
                <View
                  key={r.id}
                  style={{
                    backgroundColor: r.cardbackground || '#3730a3',
                    borderRadius: 20,
                    padding: 16,
                    width: 240,
                  }}
                >
                  <View className="flex-row justify-between items-center">
                    <Text
                      style={{ fontFamily: 'PlusJakartaSans_700Bold',
                        color: r.cardcolor || '#ffffff',
                        fontSize: 11,
                        opacity: 0.85,
                      }}
                    >
                      {isUtama ? 'REKENING UTAMA' : (r.category || 'Dompet').toUpperCase()}
                    </Text>
                    <View className="flex-row items-center">
                      <Ionicons
                        name="card-outline"
                        size={12}
                        color={r.cardcolor || '#ffffff'}
                      />
                      <Text
                        style={{ fontFamily: 'PlusJakartaSans_400Regular',
                          color: r.cardcolor || '#ffffff',
                          fontSize: 10,
                          opacity: 0.8,
                          marginLeft: 4,
                        }}
                      >
                        PAYNEX
                      </Text>
                    </View>
                  </View>
                  <Text
                    style={{ fontFamily: 'PlusJakartaSans_700Bold',
                      color: r.cardcolor || '#ffffff',
                      fontWeight: 'bold',
                      fontSize: 17,
                      marginTop: 10,
                    }}
                  >
                    {r.name}
                  </Text>
                  <View className="flex-row items-center mt-3">
                    <View
                      style={{
                        width: 34,
                        height: 24,
                        borderRadius: 4,
                        backgroundColor: '#facc15',
                        padding: 3,
                      }}
                    >
                      <View
                        style={{
                          flex: 1,
                          borderWidth: 1,
                          borderColor: '#d97706',
                          borderRadius: 2,
                        }}
                      />
                    </View>
                    <Text
                      style={{ fontFamily: 'PlusJakartaSans_400Regular',
                        color: r.cardcolor || '#ffffff',
                        fontSize: 13,
                        marginLeft: 8,
                        letterSpacing: 2,
                      }}
                    >
                      **** 9021
                    </Text>
                  </View>
                  <View className="flex-row justify-between items-end mt-4">
                    <View>
                      <Text
                        style={{ fontFamily: 'PlusJakartaSans_400Regular',
                          color: r.cardcolor || '#ffffff',
                          fontSize: 11,
                          opacity: 0.7,
                        }}
                      >
                        Saldo Tersedia
                      </Text>
                      <Text
                        style={{ fontFamily: 'PlusJakartaSans_700Bold',
                          color: r.cardcolor || '#ffffff',
                          fontSize: 18,
                          fontWeight: 'bold',
                          marginTop: 2,
                        }}
                      >
                        {formatRupiah(r.balance)}
                      </Text>
                    </View>
                    {isUtama ? (
                      <View className="bg-white/25 rounded-full px-2 py-1">
                        <Text
                          style={{ fontFamily: 'PlusJakartaSans_700Bold',
                            color: r.cardcolor || '#ffffff',
                            fontSize: 10,
                            fontWeight: 'bold',
                          }}
                        >
                          Utama
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              );
            })
          )}
          <TouchableOpacity
            onPress={() => router.push('/dompet')}
            activeOpacity={0.8}
            className="bg-[#f5f5f5] rounded-2xl p-5 w-32 items-center justify-center"
          >
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-2xl text-gray-500">+</Text>
            <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-gray-500 font-bold mt-1">Tambah</Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Promo */}
        <View className="bg-[#ede9fe] rounded-2xl p-4 mx-6 mt-6 flex-row items-center">
          <View className="flex-1">
            <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="font-bold text-black">PROMO SPESIAL</Text>
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-600 text-sm mt-1">
              Cashback 20% Bayar Listrik &amp; QRIS. Maksimal pengembalian Rp
              50.000.
            </Text>
          </View>
          <View className="bg-[#4f46e5] rounded-full px-4 py-2 ml-3">
            <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-white text-xs font-bold">Klaim</Text>
          </View>
        </View>

        {/* Transaksi Terakhir */}
        <View className="px-6 mt-6 mb-6">
          <View className="flex-row justify-between items-center">
            <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="font-bold text-black text-lg">
              Transaksi Terakhir
            </Text>
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-[#4f46e5] text-sm">Lihat Semua</Text>
          </View>
          <View className="flex-row gap-2 mt-3">
            {(
              [
                { key: 'semua', label: 'Semua' },
                { key: 'in', label: 'Cash-In (Masuk)' },
                { key: 'out', label: 'Cash-Out (Keluar)' },
              ] as { key: FilterTab; label: string }[]
            ).map((t) => (
              <TouchableOpacity
                key={t.key}
                onPress={() => setFilter(t.key)}
                className={`px-3 py-2 rounded-full ${
                  filter === t.key ? 'bg-[#4f46e5]' : 'bg-[#f3f4f6]'
                }`}
              >
                <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }}
                  className={
                    filter === t.key ? 'text-white text-xs' : 'text-gray-600 text-xs'
                  }
                >
                  {t.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          {filteredTransaksi.length === 0 ? (
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400 mt-4">
              Belum ada transaksi. Transaksi Cash-In / Cash-Out akan muncul di
              sini.
            </Text>
          ) : (
            <View className="mt-3">
              {filteredTransaksi.slice(0, 5).map((t) => {
                const dompetName =
                  rows.find((r) => r.id === t.dompetid)?.name || 'Dompet';
                const isIn = t.jenis === 'in';
                const shown = isIn ? t.amount : t.amount + (t.fee || 0);
                const tanggal = new Date(t.created_at).toLocaleDateString(
                  'id-ID',
                  { day: 'numeric', month: 'short' },
                );
                return (
                  <View
                    key={t.id}
                    className="flex-row items-center py-3 border-b border-gray-100"
                  >
                    <View
                      className={`w-10 h-10 rounded-full items-center justify-center ${
                        isIn ? 'bg-[#ecfdf5]' : 'bg-[#fff1f2]'
                      }`}
                    >
                      <Text
                        style={{ fontFamily: 'PlusJakartaSans_700Bold' }}
                        className={isIn ? 'text-emerald-600' : 'text-rose-600'}
                      >
                        {isIn ? '↓' : '↑'}
                      </Text>
                    </View>
                    <View className="flex-1 ml-3">
                      <Text
                        style={{ fontFamily: 'PlusJakartaSans_700Bold' }}
                        className="text-black font-bold text-sm"
                        numberOfLines={1}
                      >
                        {t.note?.trim() ||
                          t.category ||
                          (isIn ? 'Cash-In' : 'Cash-Out')}
                      </Text>
                      <Text
                        style={{ fontFamily: 'PlusJakartaSans_400Regular' }}
                        className="text-gray-400 text-xs mt-1"
                      >
                        {t.category ? t.category + ' • ' : ''}
                        {dompetName} • {tanggal}
                      </Text>
                    </View>
                    <Text
                      style={{ fontFamily: 'PlusJakartaSans_700Bold' }}
                      className={`font-bold text-sm ${
                        isIn ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {isIn ? '+' : '-'} {formatRupiah(shown)}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Footer / bottom nav — ikon + label, tab aktif biru */}
      <View className="flex-row border-t border-gray-200 bg-white px-2 pt-2 pb-3">
        <View className="flex-1 items-center">
          <Ionicons name="grid-outline" size={22} color="#4f46e5" />
          <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-[#4f46e5] font-bold text-xs mt-1">Beranda</Text>
        </View>
        <TouchableOpacity
          onPress={() => router.push('/dompet')}
          className="flex-1 items-center"
        >
          <Ionicons name="wallet-outline" size={22} color="#9ca3af" />
          <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400 text-xs mt-1">Dompet</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => router.push('/nominal')}
          className="flex-1 items-center"
        >
          <Ionicons name="swap-horizontal-outline" size={22} color="#9ca3af" />
          <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400 text-xs mt-1">Transaksi</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => router.push('/profile')}
          className="flex-1 items-center"
        >
          <Ionicons name="person-outline" size={22} color="#9ca3af" />
          <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400 text-xs mt-1">Profil</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}