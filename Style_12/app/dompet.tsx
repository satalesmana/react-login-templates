// app/dompet.tsx — ganti file lama di Style_12/app/dompet.tsx dengan file ini.
// Perubahan versi Redux: daftar dompet (rows) sekarang dibaca dari Redux store
// pakai useAppSelector, bukan useState lokal. Habis fetch dari Supabase,
// hasilnya disimpan ke store pakai dispatch(setRows(...)); habis insert berhasil,
// baris barunya ditambah ke store pakai dispatch(addRow(...)).
// Isi form (nama, kategori, saldo, warna) tetap useState lokal, karena cuma
// dipakai di screen ini saja. Tampilan form TIDAK berubah.
// Layout ini mengikuti contoh Figma "Tambah Dompet" yang dikirim:
// kartu preview di atas, Nama Dompet, chip kategori, Saldo Awal + tombol cepat,
// Pilihan Desain Kartu, Warna Huruf & Aksen, info Integrasi Transaksi Otomatis,
// tombol Simpan Dompet dan Batal.
// Di bawah form ada Daftar Dompet Saya, supaya hasil simpan bisa langsung
// dicek di app (bukan cuma di Table Editor Supabase).
// MODE EDIT (2026-11-24): tap dompet di daftar -> form keisi data dompet itu,
// judul jadi "Edit Dompet", Simpan -> update (nama/kategori/warna) ke Supabase
// + Redux. Saldo TIDAK diubah di mode edit (berubah lewat transaksi).
// HAPUS (2026-11-24): tombol "Hapus Dompet" muncul di mode edit, 2x tap
// (Alert tidak muncul di web). Hapus dompet + semua riwayat transaksinya,
// update kedua slice Redux. Butuh policy delete (SQL sudah di-run).
//
// PENTING soal nama kolom:
// SQL blog ditulis tanpa tanda kutip, jadi Postgres menyimpan kolomnya
// jadi huruf kecil semua: userid, cardbackground, cardcolor.
// Karena itu insert/select di file ini pakai huruf kecil persis itu.
// Jangan diubah jadi userId / cardBackground di kode, nanti insert ditolak.
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  addRow,
  DompetRow,
  setRows,
} from '../lib/slices/dompetSlice';
import { setTransaksi } from '../lib/slices/transaksiSlice';
import { useAppDispatch, useAppSelector } from '../lib/store';
import { supabase } from '../lib/supabase';

const CATEGORIES = ['Harian', 'Tabungan', 'Belanja', 'Bisnis', 'Dari'];

const CARD_DESIGNS = [
  { label: 'Indigo Royale', value: '#3730a3' },
  { label: 'Hijau', value: '#16a34a' },
  { label: 'Oranye', value: '#f97316' },
  { label: 'Hitam', value: '#111827' },
  { label: 'Biru', value: '#2563eb' },
];

const TEXT_COLORS = [
  { label: 'Putih', value: '#ffffff' },
  { label: 'Gold', value: '#facc15' },
  { label: 'Silver', value: '#cbd5e1' },
  { label: 'Cyan', value: '#22d3ee' },
];

const QUICK_AMOUNTS = [
  { label: '+ 100 Rb', value: 100000 },
  { label: '+ 500 Rb', value: 500000 },
  { label: '+ 1 Juta', value: 1000000 },
];

function formatRupiah(n: number) {
  return 'Rp ' + n.toLocaleString('id-ID');
}

export default function DompetScreen() {
  const dispatch = useAppDispatch();
  const rows = useAppSelector((state) => state.dompet.rows);
  const transaksi = useAppSelector((state) => state.transaksi.rows);
  const scrollRef = useRef<ScrollView>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [name, setName] = useState('Dompet Utama');
  const [category, setCategory] = useState('Harian');
  const [balanceText, setBalanceText] = useState('0');
  const [cardBackground, setCardBackground] = useState('#3730a3');
  const [cardColor, setCardColor] = useState('#ffffff');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const balance = parseInt(balanceText.replace(/[^0-9]/g, ''), 10) || 0;
  const selectedDesign =
    CARD_DESIGNS.find((d) => d.value === cardBackground)?.label ?? 'Indigo Royale';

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

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) router.replace('/sign-in');
      else loadRows();
    });
  }, []);

  const handleSave = async () => {
    setErrorMsg('');
    if (!name.trim()) {
      setErrorMsg('Nama dompet wajib diisi.');
      return;
    }
    setSaving(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setSaving(false);
      router.replace('/sign-in');
      return;
    }
    // Mode edit: update dompet yang ada (saldo TIDAK diubah di sini,
    // saldo berubah lewat transaksi Cash-In / Cash-Out).
    if (editingId) {
      const { data: updated, error } = await supabase
        .from('dompet')
        .update({
          name: name.trim(),
          category,
          cardbackground: cardBackground,
          cardcolor: cardColor,
        })
        .eq('id', editingId)
        .select()
        .single();
      setSaving(false);
      if (error) {
        setErrorMsg(error.message);
        Alert.alert('Gagal menyimpan', error.message);
        return;
      }
      Alert.alert('Berhasil', 'Dompet berhasil diperbarui.');
      if (updated) {
        dispatch(
          setRows(
            rows.map((r) =>
              r.id === editingId ? (updated as DompetRow) : r,
            ),
          ),
        );
      } else {
        loadRows();
      }
      resetForm();
      return;
    }
    const { data: inserted, error } = await supabase
      .from('dompet')
      .insert([
        {
          userid: user.id,
          name: name.trim(),
          balance,
          cardbackground: cardBackground,
          cardcolor: cardColor,
          category,
        },
      ])
      .select()
      .single();
    setSaving(false);
    if (error) {
      // Pesan error ditampilkan di layar juga, bukan cuma Alert,
      // supaya tidak terlewat kalau Alert web tidak muncul.
      setErrorMsg(error.message);
      Alert.alert('Gagal menyimpan', error.message);
      return;
    }
    Alert.alert('Berhasil', 'Dompet berhasil disimpan.');
    if (inserted) dispatch(addRow(inserted as DompetRow));
    else loadRows();
    resetForm();
  };

  // Hapus dompet + semua riwayat transaksinya.
  // Tap 1 = minta konfirmasi, tap 2 = beneran hapus
  // (Alert tidak muncul di web, jadi pakai 2x tap).
  const handleDelete = async () => {
    if (!editingId) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setSaving(true);
    const { error: txError } = await supabase
      .from('transaksi_dompet')
      .delete()
      .eq('dompetid', editingId);
    if (txError) {
      setSaving(false);
      setErrorMsg('Gagal hapus riwayat: ' + txError.message);
      return;
    }
    const { error } = await supabase
      .from('dompet')
      .delete()
      .eq('id', editingId);
    setSaving(false);
    if (error) {
      setErrorMsg('Gagal hapus dompet: ' + error.message);
      return;
    }
    dispatch(setRows(rows.filter((r) => r.id !== editingId)));
    dispatch(
      setTransaksi(transaksi.filter((t) => t.dompetid !== editingId)),
    );
    Alert.alert('Berhasil', 'Dompet berhasil dihapus.');
    resetForm();
  };

  // Tap dompet di daftar -> isi form dengan data dompet itu (mode edit).
  const startEdit = (r: DompetRow) => {
    setEditingId(r.id);
    setName(r.name);
    setCategory(r.category || 'Harian');
    setBalanceText(String(r.balance));
    setCardBackground(r.cardbackground || '#3730a3');
    setCardColor(r.cardcolor || '#ffffff');
    setErrorMsg('');
    setConfirmDelete(false);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const resetForm = () => {
    setEditingId(null);
    setConfirmDelete(false);
    setName('Dompet Utama');
    setCategory('Harian');
    setBalanceText('0');
    setCardBackground('#3730a3');
    setCardColor('#ffffff');
    setErrorMsg('');
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView
        ref={scrollRef}
        className="flex-1 px-6"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-center mt-4 mb-4">
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-2xl text-black">{'<'}</Text>
          </TouchableOpacity>
          <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-lg font-bold text-black ml-3">{editingId ? 'Edit Dompet' : 'Tambah Dompet'}</Text>
        </View>
        {editingId ? (
          <View className="bg-[#eef2ff] rounded-2xl px-4 py-3 mb-2">
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-[#4f46e5] text-sm">
              Mengedit dompet ini — ubah warna/nama/kategori, lalu Simpan Perubahan.
            </Text>
          </View>
        ) : null}

        <View
          style={{ backgroundColor: cardBackground, borderRadius: 20, padding: 20 }}
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center">
              <View
                style={{
                  width: 20,
                  height: 14,
                  backgroundColor: '#facc15',
                  borderRadius: 3,
                }}
              />
              <Text style={{ fontFamily: 'PlusJakartaSans_400Regular',  color: cardColor, fontSize: 10, marginLeft: 8 }}>
                PAYNEX E-WALLET
              </Text>
            </View>
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular',  color: cardColor, fontSize: 10 }}>●</Text>
          </View>
          <Text style={{ fontFamily: 'PlusJakartaSans_400Regular',  color: cardColor, fontSize: 11, marginTop: 20, opacity: 0.8 }}>
            SALDO TERSEDIA
          </Text>
          <Text style={{ fontFamily: 'PlusJakartaSans_700Bold',  color: cardColor, fontSize: 24, fontWeight: 'bold' }}>
            {formatRupiah(balance)}
          </Text>
          <View className="flex-row justify-between mt-6">
            <View>
              <Text style={{ fontFamily: 'PlusJakartaSans_400Regular',  color: cardColor, fontSize: 10, opacity: 0.8 }}>
                NAMA DOMPET
              </Text>
              <Text style={{ fontFamily: 'PlusJakartaSans_700Bold',  color: cardColor, fontWeight: 'bold' }}>
                {name.trim() || 'Dompet Utama'}
              </Text>
            </View>
            <View>
              <Text style={{ fontFamily: 'PlusJakartaSans_400Regular',  color: cardColor, fontSize: 10, opacity: 0.8 }}>
                **** 8821
              </Text>
              <Text style={{ fontFamily: 'PlusJakartaSans_400Regular',  color: cardColor, fontSize: 10 }}>
                VALID THRU 12/29
              </Text>
            </View>
          </View>
        </View>

        <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="font-bold text-black mt-6">Nama Dompet</Text>
        <View className="flex-row items-center bg-[#f5f5f5] rounded-2xl px-4 py-4 mt-2">
          <TextInput
            style={{ fontFamily: 'PlusJakartaSans_400Regular' }}
            className="flex-1 text-base text-gray-800"
            placeholder="Dompet Utama"
            value={name}
            onChangeText={setName}
          />
          <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400 text-xs">Wajib diisi</Text>
        </View>

        <View className="flex-row flex-wrap gap-2 mt-4">
          {CATEGORIES.map((c) => (
            <TouchableOpacity
              key={c}
              onPress={() => setCategory(c)}
              className={`px-4 py-2 rounded-full ${
                category === c ? 'bg-[#4f46e5]' : 'bg-[#f3f4f6]'
              }`}
            >
              <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className={category === c ? 'text-white' : 'text-gray-600'}>
                {c}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="font-bold text-black mt-6">Saldo Awal</Text>
        {editingId ? (
          <View className="bg-[#f5f5f5] rounded-2xl px-4 py-4 mt-2">
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-base text-gray-800">
              {formatRupiah(balance)}
            </Text>
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400 text-xs mt-1">
              Saldo tidak bisa diubah di sini — berubah lewat transaksi Cash-In / Cash-Out.
            </Text>
          </View>
        ) : (
          <>
            <View className="flex-row items-center bg-[#f5f5f5] rounded-2xl px-4 py-4 mt-2">
              <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-base text-gray-800">Rp </Text>
              <TextInput
                style={{ fontFamily: 'PlusJakartaSans_400Regular' }}
                className="flex-1 text-base text-gray-800"
                placeholder="0"
                keyboardType="numeric"
                value={balanceText}
                onChangeText={(t) => setBalanceText(t.replace(/[^0-9]/g, ''))}
              />
            </View>
            <View className="flex-row gap-2 mt-3">
              {QUICK_AMOUNTS.map((q) => (
                <TouchableOpacity
                  key={q.label}
                  onPress={() => setBalanceText(String(balance + q.value))}
                  className="bg-[#f3f4f6] px-4 py-2 rounded-full"
                >
                  <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-700">{q.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400 text-xs mt-2">
              Saldo saat dompet baru ini dibuat (default Rp 0). Bebas Biaya Admin.
            </Text>
          </>
        )}

        <View className="flex-row justify-between items-center mt-6">
          <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="font-bold text-black">Pilihan Desain Kartu</Text>
          <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400 text-xs">{selectedDesign}</Text>
        </View>
        <View className="flex-row gap-3 mt-3">
          {CARD_DESIGNS.map((d) => (
            <TouchableOpacity
              key={d.value}
              onPress={() => setCardBackground(d.value)}
              style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                backgroundColor: d.value,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {cardBackground === d.value ? (
                <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-white font-bold">✓</Text>
              ) : null}
            </TouchableOpacity>
          ))}
        </View>

        <View className="flex-row justify-between items-center mt-6">
          <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="font-bold text-black">Warna Huruf &amp; Aksen</Text>
          <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400 text-xs">Putih Cerah</Text>
        </View>
        <View className="flex-row gap-3 mt-3">
          {TEXT_COLORS.map((c) => (
            <TouchableOpacity
              key={c.value}
              onPress={() => setCardColor(c.value)}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: c.value,
                borderWidth: 1,
                borderColor: '#d1d5db',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {cardColor === c.value ? (
                <Text
                  style={{ fontFamily: 'PlusJakartaSans_700Bold',
                    color:
                      c.value === '#ffffff' ||
                      c.value === '#cbd5e1' ||
                      c.value === '#facc15'
                        ? '#111827'
                        : '#ffffff',
                    fontWeight: 'bold',
                  }}
                >
                  ✓
                </Text>
              ) : null}
            </TouchableOpacity>
          ))}
        </View>
        <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400 text-xs mt-2">
          {TEXT_COLORS.find((c) => c.value === cardColor)?.label}
        </Text>

        <View className="bg-[#ecfdf5] rounded-2xl p-4 mt-6">
          <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="font-bold text-black">Integrasi Transaksi Otomatis</Text>
          <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-500 text-sm mt-1">
            Dompet ini siap digunakan untuk pencatatan riwayat Cash-In (CI) dan
            Cash-Out (CO) secara real-time.
          </Text>
        </View>

        {errorMsg ? (
          <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-red-500 mt-4">{errorMsg}</Text>
        ) : null}

        <TouchableOpacity
          onPress={handleSave}
          activeOpacity={0.8}
          className="bg-[#6d28d9] rounded-2xl py-4 items-center mt-6"
        >
          <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-white font-bold">
            {saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Simpan Dompet'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => (editingId ? resetForm() : router.back())}
          className="items-center py-3"
        >
          <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-500">{editingId ? 'Batalkan Edit' : 'Batal'}</Text>
        </TouchableOpacity>
        {editingId ? (
          <>
            <TouchableOpacity
              onPress={handleDelete}
              activeOpacity={0.7}
              className={`border rounded-2xl py-4 items-center mt-2 ${
                confirmDelete ? 'bg-[#f43f5e] border-[#f43f5e]' : 'border-red-300'
              }`}
            >
              <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className={`font-bold ${confirmDelete ? 'text-white' : 'text-[#f43f5e]'}`}>
                {saving
                  ? 'Menghapus...'
                  : confirmDelete
                    ? 'Tap lagi untuk hapus permanen'
                    : 'Hapus Dompet'}
              </Text>
            </TouchableOpacity>
            {confirmDelete ? (
              <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-red-500 text-xs text-center mt-2">
                Dompet ini + semua riwayat transaksinya akan ikut terhapus.
              </Text>
            ) : null}
          </>
        ) : null}

        <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="font-bold text-black text-lg mt-6 mb-3">
          Daftar Dompet Saya
        </Text>
        {rows.length === 0 ? (
          <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400 mb-10">
            Belum ada dompet. Simpan dompet pertama lo di atas.
          </Text>
        ) : (
          rows.map((r) => (
            <TouchableOpacity
              key={r.id}
              onPress={() => startEdit(r)}
              activeOpacity={0.8}
              className="flex-row items-center bg-[#f5f5f5] rounded-2xl px-4 py-4 mb-3"
            >
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  backgroundColor: r.cardbackground || '#3730a3',
                }}
              />
              <View className="ml-3 flex-1">
                <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="font-bold text-black">{r.name}</Text>
                <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-500 text-sm">
                  {r.category ? r.category + ' • ' : ''}
                  {formatRupiah(r.balance)}
                </Text>
              </View>
              <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-[#4f46e5] text-xs font-bold">✎ Edit</Text>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}