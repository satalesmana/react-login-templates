// cash.tsx — Form Cash-In / Cash-Out
// Data form (jenis, dompet, nominal, kategori, catatan) disimpan di Redux
// (features/transaksi/transaksiSlice.ts) supaya bisa dipakai bersama
// dengan layar nominal.tsx.

import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Icon from "../components/Icon";
import { KATEGORI } from "../features/transaksi/kategori";
import {
  hitungBiaya,
  pilihDompet,
  resetTransaksi,
  setCategory,
  setNote,
  setType,
  tambahAmount,
  type DompetRingkas,
  type JenisTransaksi,
} from "../features/transaksi/transaksiSlice";
import { formatRupiah } from "../lib/format";
import { supabase } from "../lib/supabase";
import { useAppDispatch, useAppSelector } from "../store/hooks";

const TAMBAH_CEPAT = [50000, 100000, 200000, 500000];
const UKURAN_MAKS_STRUK = 5 * 1024 * 1024; // 5 MB

type Struk = { uri: string; nama: string; ukuran: number };

export default function Cash() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();

  // Membaca draft transaksi dari Redux store
  const { type, dompet, amount, category, note } = useAppSelector(
    (state) => state.transaksi,
  );

  const [daftarDompet, setDaftarDompet] = useState<DompetRingkas[]>([]);
  const [pilihTerbuka, setPilihTerbuka] = useState(false);
  const [struk, setStruk] = useState<Struk | null>(null);
  const [lihatStruk, setLihatStruk] = useState(false);
  const [loading, setLoading] = useState(false);

  const keluar = type === "out";
  const biaya = hitungBiaya(type);
  const total = amount + biaya;
  const saldo = dompet?.balance ?? 0;
  const saldoCukup = !keluar || total <= saldo;
  const saldoAkhir = keluar ? saldo - total : saldo + amount;

  // Ambil daftar dompet milik user saat layar dibuka
  useEffect(() => {
    const loadDompet = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.replace("/login");
        return;
      }

      const { data, error } = await supabase
        .from("dompet")
        .select("id, name, balance, cardBackground")
        .eq("userId", user.id)
        .order("created_at", { ascending: true });

      if (error) {
        Alert.alert("Gagal memuat dompet", error.message);
        return;
      }
      const list = data ?? [];
      setDaftarDompet(list);

      // Pilih dompet pertama, atau perbarui saldo dompet yang sudah dipilih
      const terpilih = list.find((d) => d.id === dompet?.id) ?? list[0];
      if (terpilih) dispatch(pilihDompet(terpilih));
    };

    loadDompet();
    // Hanya sekali saat layar dibuka
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleBatal = () => {
    dispatch(resetTransaksi());
    router.back();
  };

  const ambilStruk = async (sumber: "kamera" | "galeri") => {
    const izin =
      sumber === "kamera"
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!izin.granted) {
      Alert.alert(
        "Izin ditolak",
        `Izinkan akses ${sumber} untuk melampirkan struk.`,
      );
      return;
    }

    const opsi: ImagePicker.ImagePickerOptions = {
      mediaTypes: ["images"],
      quality: 0.7,
    };
    const hasil =
      sumber === "kamera"
        ? await ImagePicker.launchCameraAsync(opsi)
        : await ImagePicker.launchImageLibraryAsync(opsi);

    if (hasil.canceled) return;

    const asset = hasil.assets[0];
    if (asset.fileSize && asset.fileSize > UKURAN_MAKS_STRUK) {
      Alert.alert("File terlalu besar", "Ukuran maksimal struk 5 MB.");
      return;
    }
    setStruk({
      uri: asset.uri,
      nama: asset.fileName ?? `struk_${Date.now()}.jpg`,
      ukuran: asset.fileSize ?? 0,
    });
  };

  const handleSimpan = async () => {
    if (loading) return;

    if (!dompet) {
      Alert.alert("Pilih dompet", "Belum ada dompet yang dipilih.");
      return;
    }
    if (amount <= 0) {
      Alert.alert("Nominal kosong", "Masukkan nominal transaksi.");
      return;
    }
    if (category === "") {
      Alert.alert("Kategori kosong", "Pilih kategori transaksi.");
      return;
    }
    if (!saldoCukup) {
      Alert.alert(
        "Saldo tidak mencukupi",
        `Total dipotong Rp ${formatRupiah(total)}, saldo ${dompet.name} hanya Rp ${formatRupiah(saldo)}.`,
      );
      return;
    }

    setLoading(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setLoading(false);
      router.replace("/login");
      return;
    }

    // Simpan transaksi. Saldo dompet diperbarui otomatis oleh trigger
    // database (lihat supabase/transaksi.sql).
    const { error } = await supabase.from("transaksi").insert([
      {
        userId: user.id,
        dompetId: dompet.id,
        type,
        amount,
        fee: biaya,
        category,
        note: note.trim() || null,
      },
    ]);
    setLoading(false);

    if (error) {
      Alert.alert(
        "Gagal menyimpan",
        error.code === "PGRST205"
          ? "Tabel transaksi belum dibuat. Jalankan supabase/transaksi.sql di SQL Editor Supabase."
          : error.message,
      );
      return;
    }

    Alert.alert(
      "Berhasil",
      `${keluar ? "Cash-Out" : "Cash-In"} Rp ${formatRupiah(amount)} berhasil dicatat.`,
    );
    dispatch(resetTransaksi());
    router.back();
  };

  return (
    <View className="flex-1 bg-[#F7F7FD]">
      {/* Header */}
      <View
        className="flex-row items-center px-[16px] pb-[12px]"
        style={{ paddingTop: insets.top + 10 }}
      >
        <Pressable onPress={handleBatal} className="mr-3 p-2" hitSlop={8}>
          <Icon name="back" size={24} />
        </Pressable>
        <View className="flex-1">
          <Text className="text-[20px] font-bold">Transaksi Baru</Text>
          <View className="flex-row items-center">
            <Icon name="wallet" size={13} color="#3B28CC" />
            <Text className="ml-1 text-[12px] text-gray-600">
              Cash-In & Cash-Out Dompet
            </Text>
          </View>
        </View>
        <Pressable className="mr-3 p-1">
          <Icon name="help" size={24} />
        </Pressable>
        <View className="h-[36px] w-[36px] items-center justify-center rounded-full bg-[#3B28CC]">
          <Icon name="person" size={20} color="#FFFFFF" />
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-[16px] pb-[20px]"
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        {/* Tab Cash-In / Cash-Out */}
        <View className="flex-row rounded-full bg-[#E8E8F8] p-1">
          <TabJenis
            aktif={!keluar}
            label="Cash-In (Masuk)"
            onPress={() => dispatch(setType("in"))}
            jenis="in"
          />
          <TabJenis
            aktif={keluar}
            label="Cash-Out (Keluar)"
            onPress={() => dispatch(setType("out"))}
            jenis="out"
          />
        </View>

        {/* Sumber dana / dompet tujuan */}
        <View className="mt-4 rounded-[18px] bg-white p-4">
          <View className="flex-row items-center">
            <Text className="text-[11px] font-bold tracking-wider text-gray-700">
              {keluar ? "SUMBER DANA" : "DOMPET TUJUAN"}
            </Text>
            {keluar && dompet && (
              <View
                className={`ml-2 flex-row items-center rounded-full px-2 py-[2px] ${
                  saldoCukup ? "bg-[#D5F2E3]" : "bg-[#FDE2E2]"
                }`}
              >
                <View
                  className={`mr-1 h-[6px] w-[6px] rounded-full ${
                    saldoCukup ? "bg-[#047857]" : "bg-[#B91C1C]"
                  }`}
                />
                <Text
                  className={`text-[10px] font-semibold ${
                    saldoCukup ? "text-[#047857]" : "text-[#B91C1C]"
                  }`}
                >
                  {saldoCukup ? "Saldo Mencukupi" : "Saldo Kurang"}
                </Text>
              </View>
            )}
            <Pressable
              onPress={() => setPilihTerbuka(!pilihTerbuka)}
              className="ml-auto flex-row items-center"
              hitSlop={8}
            >
              <Text className="text-[12px] font-semibold text-[#3B28CC]">
                Ganti
              </Text>
              <Icon name="chevronRight" size={14} color="#3B28CC" />
            </Pressable>
          </View>

          <View className="mt-3 flex-row items-center">
            <View
              className="h-[48px] w-[48px] items-center justify-center rounded-[12px]"
              style={{ backgroundColor: dompet?.cardBackground ?? "#4F46E5" }}
            >
              <Icon name="wallet" size={24} color="#FFFFFF" />
            </View>
            <View className="ml-3 flex-1">
              <View className="flex-row items-center">
                <Text className="text-[17px] font-bold" numberOfLines={1}>
                  {dompet?.name ?? "Memuat dompet..."}
                </Text>
                {dompet && (
                  <View className="ml-1">
                    <Icon name="verified" size={16} color="#047857" />
                  </View>
                )}
              </View>
              <Text className="text-[13px] text-gray-600">
                Tersedia:{" "}
                <Text className="font-bold text-[#111827]">
                  Rp {formatRupiah(saldo)}
                </Text>
              </Text>
            </View>
            <Pressable
              onPress={() => setPilihTerbuka(!pilihTerbuka)}
              className="h-[36px] w-[36px] items-center justify-center rounded-full bg-[#E8E8F8]"
            >
              <Icon name="swap" size={18} color="#3B28CC" />
            </Pressable>
          </View>

          {/* Daftar dompet untuk dipilih */}
          {pilihTerbuka && (
            <View className="mt-3 border-t border-[#ECECF5] pt-2">
              {daftarDompet.map((d) => (
                <Pressable
                  key={d.id}
                  onPress={() => {
                    dispatch(pilihDompet(d));
                    setPilihTerbuka(false);
                  }}
                  className="flex-row items-center rounded-[10px] px-2 py-3 active:bg-[#F3F3FB]"
                >
                  <View
                    className="mr-3 h-[12px] w-[12px] rounded-full"
                    style={{ backgroundColor: d.cardBackground }}
                  />
                  <Text className="flex-1 text-[14px] font-semibold">
                    {d.name}
                  </Text>
                  <Text className="mr-2 text-[13px] text-gray-600">
                    Rp {formatRupiah(d.balance)}
                  </Text>
                  {d.id === dompet?.id && (
                    <Icon name="check" size={18} color="#3B28CC" />
                  )}
                </Pressable>
              ))}
            </View>
          )}
        </View>

        {/* Nominal — ketuk untuk membuka keypad (layar nominal.tsx) */}
        <View className="mt-4 rounded-[18px] bg-white p-4">
          <Pressable onPress={() => router.push("/nominal")}>
            <Text className="text-[14px] text-gray-700">
              {keluar ? "Nominal Pengeluaran" : "Nominal Pemasukan"}
            </Text>
            <Text
              className={`mt-3 text-[34px] font-bold ${
                amount > 0 ? "text-[#111827]" : "text-gray-400"
              }`}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              <Text className="font-semibold">Rp </Text>
              {formatRupiah(amount)}
            </Text>
            <View className="mt-3 h-[1px] bg-gray-300" />
          </Pressable>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mt-4"
            contentContainerClassName="gap-2"
          >
            {TAMBAH_CEPAT.map((nilai) => (
              <Pressable
                key={nilai}
                onPress={() => dispatch(tambahAmount(nilai))}
                className="rounded-full bg-[#E8E8F8] px-4 py-2 active:opacity-70"
              >
                <Text className="text-[13px] font-semibold text-[#111827]">
                  +Rp {formatRupiah(nilai)}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Kategori, catatan, struk */}
        <View className="mt-4 rounded-[18px] bg-white p-4">
          <Text className="text-[14px] text-gray-700">
            {keluar ? "Kategori Pengeluaran" : "Kategori Pemasukan"}
          </Text>
          <View className="mt-2 flex-row flex-wrap gap-2">
            {KATEGORI[type].map((k) => {
              const aktif = category === k.nama;
              return (
                <Pressable
                  key={k.nama}
                  onPress={() => dispatch(setCategory(k.nama))}
                  className={`flex-row items-center rounded-full px-3 py-[6px] ${
                    aktif ? "bg-[#3B28CC]" : "bg-[#E8E8F8]"
                  }`}
                >
                  <Icon
                    name={k.ikon}
                    size={14}
                    color={aktif ? "#FFFFFF" : "#374151"}
                  />
                  <Text
                    className={`ml-1 text-[12px] font-semibold ${
                      aktif ? "text-white" : "text-gray-700"
                    }`}
                  >
                    {k.nama}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text className="mt-5 text-[14px] text-gray-700">
            Catatan Transaksi
          </Text>
          <View className="mt-2 flex-row rounded-[14px] bg-[#EFEFF9] p-3">
            <View className="mt-[2px]">
              <Icon name="catatan" size={18} color="#374151" />
            </View>
            <TextInput
              className="ml-2 min-h-[100px] flex-1 text-[15px] text-black"
              placeholder={
                keluar ? "Contoh: Bayar makan siang kantor" : "Contoh: Gaji bulan ini"
              }
              placeholderTextColor="#9CA3AF"
              multiline
              textAlignVertical="top"
              maxLength={200}
              value={note}
              onChangeText={(text) => dispatch(setNote(text))}
            />
          </View>

          {/* Bukti pembayaran */}
          <View className="mt-5 flex-row items-center">
            <Icon name="struk" size={16} color="#3B28CC" />
            <Text className="ml-1 flex-1 text-[14px] text-gray-700">
              Bukti Pembayaran / Struk
            </Text>
            <View className="rounded-full bg-[#E8E8F8] px-2 py-[2px]">
              <Text className="text-[11px] font-semibold text-gray-600">
                Opsional
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => ambilStruk("galeri")}
            className="mt-2 items-center rounded-[14px] border-2 border-dashed border-[#C4C2E8] bg-[#F7F7FD] p-4"
          >
            <View className="h-[44px] w-[44px] items-center justify-center rounded-full bg-[#E8E8F8]">
              <Icon name="upload" size={22} color="#3B28CC" />
            </View>
            <Text className="mt-3 text-center text-[14px] font-semibold">
              Ketuk untuk foto struk atau unggah nota
            </Text>
            <Text className="mt-1 text-center text-[11px] text-gray-500">
              Format JPG atau PNG (Maks. 5 MB)
            </Text>
            <View className="mt-3 flex-row gap-2">
              <Pressable
                onPress={() => ambilStruk("kamera")}
                className="flex-row items-center rounded-full bg-white px-3 py-[6px]"
              >
                <Icon name="camera" size={14} color="#3B28CC" />
                <Text className="ml-1 text-[12px] font-semibold">Kamera</Text>
              </Pressable>
              <Pressable
                onPress={() => ambilStruk("galeri")}
                className="flex-row items-center rounded-full bg-white px-3 py-[6px]"
              >
                <Icon name="gallery" size={14} color="#3B28CC" />
                <Text className="ml-1 text-[12px] font-semibold">
                  Pilih dari Galeri
                </Text>
              </Pressable>
            </View>
          </Pressable>

          {struk && (
            <View className="mt-3 flex-row items-center rounded-[14px] border border-[#DADAF2] bg-[#EFEFF9] p-3">
              <Image
                source={{ uri: struk.uri }}
                className="h-[44px] w-[44px] rounded-[8px] bg-[#DADAF2]"
              />
              <View className="ml-3 flex-1">
                <View className="flex-row items-center">
                  <Text className="flex-shrink text-[14px] font-semibold" numberOfLines={1}>
                    {struk.nama}
                  </Text>
                  <View className="ml-2 rounded-full bg-[#D5F2E3] px-2 py-[1px]">
                    <Text className="text-[10px] font-semibold text-[#047857]">
                      Terlampir
                    </Text>
                  </View>
                </View>
                <Text className="text-[11px] text-gray-500">
                  {(struk.ukuran / 1024 / 1024).toFixed(1)} MB • Gambar Struk
                </Text>
              </View>
              <Pressable onPress={() => setLihatStruk(true)} className="px-2">
                <Text className="text-[12px] font-semibold text-[#3B28CC]">
                  Lihat
                </Text>
              </Pressable>
              <Pressable onPress={() => setStruk(null)} className="pl-2">
                <Icon name="trash" size={18} color="#DC2626" />
              </Pressable>
            </View>
          )}
        </View>

        {/* Rincian transaksi */}
        <View className="mt-4 rounded-[18px] bg-[#EFEFF9] p-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-[15px] font-semibold">Rincian Transaksi</Text>
            <View className="rounded-full bg-[#E0E0F0] px-2 py-[2px]">
              <Text className="text-[11px] text-gray-600">Estimasi Instan</Text>
            </View>
          </View>

          <BarisRincian
            label={keluar ? "Nominal Keluar" : "Nominal Masuk"}
            nilai={`Rp ${formatRupiah(amount)}`}
          />
          <View className="mt-2 flex-row items-center justify-between">
            <View className="flex-row items-center">
              <Text className="mr-1 text-[13px] text-gray-700">
                Biaya Transaksi
              </Text>
              <Icon name="info" size={13} color="#6B7280" />
            </View>
            <Text className="text-[13px] font-semibold">
              {biaya > 0 ? `Rp ${formatRupiah(biaya)}` : "Gratis"}
              {keluar && (
                <Text className="text-[11px] font-normal text-[#047857]">
                  {" "}
                  (BI-Fast)
                </Text>
              )}
            </Text>
          </View>

          <View className="my-3 h-[1px] bg-[#DADAF2]" />

          <View className="flex-row items-center justify-between">
            <Text className="text-[14px] font-semibold">
              {keluar ? "Total Dipotong" : "Total Diterima"}
            </Text>
            <Text
              className={`text-[20px] font-bold ${
                keluar ? "text-[#B91C1C]" : "text-[#047857]"
              }`}
            >
              Rp {formatRupiah(keluar ? total : amount)}
            </Text>
          </View>
          <View className="mt-2 flex-row items-center justify-between">
            <Text className="text-[12px] text-gray-600">
              {keluar ? "Sisa Saldo Dompet" : "Saldo Setelah Masuk"}
            </Text>
            <Text
              className={`text-[13px] font-semibold ${
                saldoAkhir < 0 ? "text-[#B91C1C]" : "text-[#047857]"
              }`}
            >
              {saldoAkhir < 0 ? "-" : ""}Rp {formatRupiah(Math.abs(saldoAkhir))}
            </Text>
          </View>
        </View>

        <View className="mt-4 flex-row items-center justify-center">
          <Icon name="lock" size={14} color="#3B28CC" />
          <Text className="ml-1 text-[11px] font-semibold text-gray-600">
            Dilindungi PIN 6-digit & Biometrik PayNex
          </Text>
        </View>
      </ScrollView>

      {/* Footer tombol */}
      <View
        className="flex-row gap-3 border-t border-[#ECECF5] bg-[#F7F7FD] px-[16px] pt-3"
        style={{ paddingBottom: insets.bottom + 12 }}
      >
        <Pressable
          onPress={handleBatal}
          className="h-[52px] w-[120px] items-center justify-center rounded-full bg-[#E8E8F8] active:opacity-70"
        >
          <Text className="text-[16px] font-semibold">Batal</Text>
        </Pressable>
        <Pressable
          onPress={handleSimpan}
          className={`h-[52px] flex-1 flex-row items-center justify-center rounded-full active:opacity-80 ${
            saldoCukup ? "bg-[#3B28CC]" : "bg-[#9CA3AF]"
          }`}
        >
          <Text className="mr-2 text-[16px] font-semibold text-white">
            {loading
              ? "Menyimpan..."
              : keluar
                ? "Lanjutkan Cash-Out"
                : "Lanjutkan Cash-In"}
          </Text>
          {!loading && <Icon name="arrowRight" size={18} color="#FFFFFF" />}
        </Pressable>
      </View>

      {/* Preview struk */}
      <Modal
        visible={lihatStruk}
        transparent
        animationType="fade"
        onRequestClose={() => setLihatStruk(false)}
      >
        <Pressable
          onPress={() => setLihatStruk(false)}
          className="flex-1 items-center justify-center bg-black/80 p-6"
        >
          {struk && (
            <Image
              source={{ uri: struk.uri }}
              className="h-[80%] w-full"
              resizeMode="contain"
            />
          )}
          <Text className="mt-4 text-[13px] text-white">
            Ketuk di mana saja untuk menutup
          </Text>
        </Pressable>
      </Modal>
    </View>
  );
}

function TabJenis(props: {
  aktif: boolean;
  label: string;
  jenis: JenisTransaksi;
  onPress: () => void;
}) {
  const warna = props.jenis === "in" ? "#047857" : "#B91C1C";
  return (
    <Pressable
      onPress={props.onPress}
      className={`flex-1 flex-row items-center justify-center rounded-full py-[10px] ${
        props.aktif ? "bg-white" : ""
      }`}
    >
      <Icon
        name={props.jenis === "in" ? "cashIn" : "cashOut"}
        size={16}
        color={props.aktif ? warna : "#374151"}
      />
      <Text
        className="ml-1 text-[13px] font-semibold"
        style={{ color: props.aktif ? warna : "#374151" }}
      >
        {props.label}
      </Text>
    </Pressable>
  );
}

function BarisRincian({ label, nilai }: { label: string; nilai: string }) {
  return (
    <View className="mt-3 flex-row items-center justify-between">
      <Text className="text-[13px] text-gray-700">{label}</Text>
      <Text className="text-[13px] font-semibold">{nilai}</Text>
    </View>
  );
}
