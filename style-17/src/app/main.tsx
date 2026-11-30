// main.tsx — Beranda PayNex Wallet
// Menampilkan total saldo, ringkasan Cash-In/Cash-Out, daftar dompet,
// dan transaksi terakhir dari Supabase.

import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Icon, { type IconName } from "../components/Icon";
import { ikonKategori } from "../features/transaksi/kategori";
import {
  mulaiTransaksi,
  type JenisTransaksi,
} from "../features/transaksi/transaksiSlice";
import { formatRupiah, formatTanggal } from "../lib/format";
import { supabase } from "../lib/supabase";
import { useAppDispatch } from "../store/hooks";

type DompetItem = {
  id: number;
  name: string;
  balance: number;
  cardBackground: string;
  cardColor: string;
};

type TransaksiItem = {
  id: number;
  type: JenisTransaksi;
  amount: number;
  fee: number;
  category: string;
  note: string | null;
  created_at: string;
  dompet: { name: string } | null;
};

type Filter = "semua" | JenisTransaksi;

const FILTER: { key: Filter; label: string }[] = [
  { key: "semua", label: "Semua" },
  { key: "in", label: "Cash-In (Masuk)" },
  { key: "out", label: "Cash-Out (Keluar)" },
];

const JUMLAH_RINGKAS = 4;

export default function Main() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const posisiTransaksi = useRef(0);

  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [dompets, setDompets] = useState<DompetItem[]>([]);
  const [transaksi, setTransaksi] = useState<TransaksiItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [errorTransaksi, setErrorTransaksi] = useState("");
  const [sembunyikan, setSembunyikan] = useState(false);
  const [filter, setFilter] = useState<Filter>("semua");
  const [lihatSemua, setLihatSemua] = useState(false);

  // Jalan setiap kali halaman ini tampil,
  // termasuk setelah kembali dari Tambah Dompet / Cash-In / Cash-Out
  useFocusEffect(
    useCallback(() => {
      const loadData = async () => {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          router.replace("/login");
          return;
        }
        setEmail(user.email ?? "");
        setFullName(user.user_metadata.full_name ?? "");

        // Ambil dompet & transaksi secara bersamaan
        const [hasilDompet, hasilTransaksi] = await Promise.all([
          supabase
            .from("dompet")
            .select("id, name, balance, cardBackground, cardColor")
            .eq("userId", user.id)
            .order("created_at", { ascending: true }),
          supabase
            .from("transaksi")
            .select(
              "id, type, amount, fee, category, note, created_at, dompet(name)",
            )
            .eq("userId", user.id)
            .order("created_at", { ascending: false }),
        ]);

        if (hasilDompet.error) {
          setErrorMsg(hasilDompet.error.message);
        } else {
          setErrorMsg("");
          setDompets(hasilDompet.data ?? []);
        }

        if (hasilTransaksi.error) {
          setErrorTransaksi(
            hasilTransaksi.error.code === "PGRST205"
              ? "Tabel transaksi belum dibuat. Jalankan supabase/transaksi.sql di SQL Editor Supabase."
              : hasilTransaksi.error.message,
          );
        } else {
          setErrorTransaksi("");
          setTransaksi(
            (hasilTransaksi.data ?? []) as unknown as TransaksiItem[],
          );
        }
        setLoading(false);
      };

      loadData();
    }, [router]),
  );

  const handleLogout = () => {
    Alert.alert("Keluar", "Yakin ingin keluar dari akun?", [
      { text: "Batal", style: "cancel" },
      {
        text: "Keluar",
        style: "destructive",
        onPress: async () => {
          await supabase.auth.signOut();
          router.replace("/login");
        },
      },
    ]);
  };

  // Simpan jenis transaksi ke Redux, lalu buka layar Cash
  const bukaTransaksi = (type: JenisTransaksi) => {
    if (dompets.length === 0) {
      Alert.alert("Belum ada dompet", "Tambahkan dompet terlebih dahulu.");
      return;
    }
    dispatch(mulaiTransaksi(type));
    router.push("/cash");
  };

  const namaTampil = fullName || email;
  const namaDepan = namaTampil.split(" ")[0];
  const totalSaldo = dompets.reduce((total, item) => total + item.balance, 0);
  const totalMasuk = transaksi
    .filter((t) => t.type === "in")
    .reduce((total, t) => total + t.amount, 0);
  const totalKeluar = transaksi
    .filter((t) => t.type === "out")
    .reduce((total, t) => total + t.amount + t.fee, 0);

  const transaksiTampil = transaksi
    .filter((t) => filter === "semua" || t.type === filter)
    .slice(0, lihatSemua ? undefined : JUMLAH_RINGKAS);

  const rupiah = (angka: number) =>
    sembunyikan ? "Rp ••••••" : `Rp ${formatRupiah(angka)}`;

  return (
    <View className="flex-1 bg-[#F7F7FD]">
      {/* Top bar */}
      <View
        className="flex-row items-center bg-[#F7F7FD] px-[20px] pb-[12px]"
        style={{ paddingTop: insets.top + 12 }}
      >
        <View className="h-[44px] w-[44px] items-center justify-center rounded-[12px] bg-[#E8E8F8]">
          <Icon name="wallet" size={22} color="#3B28CC" />
        </View>
        <View className="ml-3 flex-1">
          <Text className="text-[11px] font-semibold tracking-wider text-gray-500">
            PAYNEX WALLET
          </Text>
          <Text className="text-[20px] font-bold text-[#111827]">Beranda</Text>
        </View>
        <Pressable className="mr-4 p-1" hitSlop={8}>
          <Icon name="bell" size={22} />
        </Pressable>
        <Pressable
          onPress={handleLogout}
          className="h-[36px] w-[36px] items-center justify-center rounded-full bg-[#3B28CC]"
        >
          <Icon name="person" size={20} color="#FFFFFF" />
        </Pressable>
      </View>

      <ScrollView
        ref={scrollRef}
        className="flex-1"
        contentContainerClassName="px-[20px] pb-[110px]"
      >
        {/* Sapaan */}
        <View className="mt-2 flex-row items-center">
          <View className="h-[52px] w-[52px] items-center justify-center rounded-[14px] bg-[#3B28CC]">
            <Text className="text-[22px] font-bold text-white">
              {namaTampil.charAt(0).toUpperCase()}
            </Text>
            <View className="absolute -bottom-[2px] -right-[2px] h-[14px] w-[14px] rounded-full border-2 border-[#F7F7FD] bg-[#22C55E]" />
          </View>
          <View className="ml-3 flex-1">
            <Text className="text-[18px] font-bold" numberOfLines={1}>
              Halo, {namaDepan} 👋
            </Text>
            <View className="mt-1 flex-row gap-2">
              <View className="flex-row items-center rounded-full bg-[#E0E3FA] px-2 py-[2px]">
                <Icon name="verified" size={12} color="#3B28CC" />
                <Text className="ml-1 text-[11px] font-semibold text-[#3B28CC]">
                  VIP Member
                </Text>
              </View>
              <View className="rounded-full bg-[#D5F2E3] px-2 py-[2px]">
                <Text className="text-[11px] font-semibold text-[#047857]">
                  Tier Platinum
                </Text>
              </View>
            </View>
          </View>
          <Pressable className="mr-2 h-[44px] w-[44px] items-center justify-center rounded-full bg-[#E8E8F8]">
            <Icon name="qr" size={20} color="#3B28CC" />
          </Pressable>
          <Pressable className="h-[44px] w-[44px] items-center justify-center rounded-full bg-[#E8E8F8]">
            <Icon name="bell" size={20} />
            <View className="absolute right-[8px] top-[8px] h-[9px] w-[9px] rounded-full bg-[#DC2626]" />
          </Pressable>
        </View>

        {/* Kartu total saldo */}
        <View className="mt-5 overflow-hidden rounded-[22px] bg-[#4F46E5] p-5">
          <View className="absolute -right-[40px] -top-[40px] h-[160px] w-[160px] rounded-full bg-white/10" />
          <View className="absolute -bottom-[60px] left-[60px] h-[140px] w-[140px] rounded-full bg-[#3B28CC]/40" />

          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center">
              <View className="mr-2 h-[8px] w-[8px] rounded-full bg-[#4ADE80]" />
              <Text className="text-[12px] font-semibold tracking-wider text-white/90">
                TOTAL SALDO TERGABUNG
              </Text>
            </View>
            <Pressable onPress={() => setSembunyikan(!sembunyikan)} hitSlop={10}>
              <Icon
                name={sembunyikan ? "eyeOff" : "eye"}
                size={20}
                color="#FFFFFF"
              />
            </Pressable>
          </View>

          <View className="mt-3 flex-row items-end">
            <Text className="mb-[5px] mr-2 text-[16px] font-semibold text-white">
              Rp
            </Text>
            <Text className="text-[32px] font-bold text-white">
              {sembunyikan ? "••••••" : formatRupiah(totalSaldo)}
            </Text>
          </View>

          <View className="mt-4 flex-row gap-3">
            <RingkasanArus
              ikon="arrowDown"
              warnaIkon="#0F766E"
              label="Pemasukan (CI)"
              nilai={sembunyikan ? "••••••" : `+Rp ${formatRupiah(totalMasuk)}`}
              warnaNilai="#86EFAC"
            />
            <RingkasanArus
              ikon="arrowUp"
              warnaIkon="#B91C1C"
              label="Pengeluaran (CO)"
              nilai={sembunyikan ? "••••••" : `-Rp ${formatRupiah(totalKeluar)}`}
              warnaNilai="#FCA5A5"
            />
          </View>
        </View>

        {/* Tombol Cash-In / Cash-Out */}
        <View className="mt-4 flex-row gap-3">
          <TombolAksi
            ikon="addCircle"
            bgIkon="#D5ECE6"
            warnaIkon="#0F766E"
            judul="Cash-In"
            sub="Masuk / Top Up"
            warnaSub="#047857"
            onPress={() => bukaTransaksi("in")}
          />
          <TombolAksi
            ikon="upCircle"
            bgIkon="#F8E1E3"
            warnaIkon="#B91C1C"
            judul="Cash-Out"
            sub="Keluar / Tarik"
            warnaSub="#B91C1C"
            onPress={() => bukaTransaksi("out")}
          />
        </View>

        {/* Dompet Saya */}
        <View className="mt-7 flex-row items-center justify-between">
          <View className="flex-row items-center">
            <Text className="text-[18px] font-bold">Dompet Saya</Text>
            <View className="ml-2 rounded-full bg-[#E8E8F8] px-2 py-[2px]">
              <Text className="text-[11px] font-semibold text-gray-600">
                {dompets.length} Dompet
              </Text>
            </View>
          </View>
          <Pressable
            onPress={() => router.push("/dompet")}
            className="flex-row items-center"
            hitSlop={8}
          >
            <Icon name="add" size={16} color="#3B28CC" />
            <Text className="ml-1 text-[14px] font-semibold text-[#3B28CC]">
              Tambah
            </Text>
          </Pressable>
        </View>

        {loading && (
          <Text className="mt-4 text-[14px] text-gray-500">
            Memuat dompet...
          </Text>
        )}

        {!loading && errorMsg !== "" && (
          <Text className="mt-4 text-[13px] text-[#E57373]">{errorMsg}</Text>
        )}

        {!loading && errorMsg === "" && dompets.length === 0 && (
          <Pressable
            onPress={() => router.push("/dompet")}
            className="mt-4 items-center rounded-[16px] border border-dashed border-[#9CA3AF] p-6"
          >
            <Text className="text-[15px] font-semibold">Belum ada dompet</Text>
            <Text className="mt-1 text-center text-[13px] text-gray-500">
              Ketuk untuk menambahkan dompet pertamamu.
            </Text>
          </Pressable>
        )}

        {dompets.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="-mx-[20px] mt-4"
            contentContainerClassName="gap-3 px-[20px]"
          >
            {dompets.map((item, index) => (
              <KartuDompet key={item.id} item={item} utama={index === 0} sembunyikan={sembunyikan} />
            ))}
          </ScrollView>
        )}

        {/* Promo */}
        <View className="mt-6 flex-row items-center rounded-[18px] bg-[#E8E8F8] p-4">
          <View className="h-[48px] w-[48px] items-center justify-center rounded-[14px] bg-[#4F46E5]">
            <Icon name="flash" size={24} color="#FFFFFF" />
          </View>
          <View className="ml-3 flex-1">
            <View className="flex-row items-center">
              <View className="rounded-[4px] bg-[#A5F3FC] px-2 py-[1px]">
                <Text className="text-[10px] font-bold text-[#0E7490]">
                  PROMO SPESIAL
                </Text>
              </View>
              <Text className="ml-2 text-[11px] font-semibold text-[#3B28CC]">
                S/d 31 Mar
              </Text>
            </View>
            <Text className="mt-1 text-[14px] font-bold">
              Cashback 20% Bayar Listrik & QRIS
            </Text>
            <Text className="mt-[2px] text-[11px] text-gray-600">
              Maksimal pengembalian Rp 50.000
            </Text>
          </View>
          <Pressable className="ml-2 rounded-full bg-[#3B28CC] px-3 py-[6px]">
            <Text className="text-[12px] font-semibold text-white">Klaim</Text>
          </Pressable>
        </View>

        {/* Transaksi Terakhir */}
        <View
          className="mt-7 flex-row items-center justify-between"
          onLayout={(e) => (posisiTransaksi.current = e.nativeEvent.layout.y)}
        >
          <Text className="text-[18px] font-bold">Transaksi Terakhir</Text>
          <Pressable onPress={() => setLihatSemua(!lihatSemua)} hitSlop={8}>
            <Text className="text-[13px] font-semibold text-[#3B28CC]">
              {lihatSemua ? "Ringkas" : "Lihat Semua"}
            </Text>
          </Pressable>
        </View>

        <View className="mt-3 flex-row gap-2">
          {FILTER.map((f) => {
            const aktif = filter === f.key;
            return (
              <Pressable
                key={f.key}
                onPress={() => setFilter(f.key)}
                className={`rounded-full px-4 py-[6px] ${
                  aktif ? "bg-[#3B28CC]" : "bg-[#E8E8F8]"
                }`}
              >
                <Text
                  className={`text-[12px] font-semibold ${
                    aktif ? "text-white" : "text-gray-700"
                  }`}
                >
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {errorTransaksi !== "" && (
          <Text className="mt-4 text-[13px] text-[#E57373]">
            {errorTransaksi}
          </Text>
        )}

        {!loading && errorTransaksi === "" && transaksiTampil.length === 0 && (
          <Text className="mt-4 text-center text-[13px] text-gray-500">
            Belum ada transaksi.
          </Text>
        )}

        {transaksiTampil.map((item) => (
          <BarisTransaksi key={item.id} item={item} sembunyikan={sembunyikan} />
        ))}
      </ScrollView>

      {/* Bottom navigation */}
      <View
        className="absolute bottom-0 left-0 right-0 flex-row border-t border-[#ECECF5] bg-white pt-3"
        style={{ paddingBottom: insets.bottom + 10 }}
      >
        <NavItem ikon="home" label="Beranda" aktif />
        <NavItem ikon="card" label="Dompet" onPress={() => router.push("/dompet")} />
        <NavItem
          ikon="receipt"
          label="Transaksi"
          onPress={() =>
            scrollRef.current?.scrollTo({ y: posisiTransaksi.current - 12 })
          }
        />
        <NavItem ikon="person" label="Profil" onPress={handleLogout} />
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------
// Komponen kecil yang hanya dipakai di Beranda
// ---------------------------------------------------------------------

function RingkasanArus(props: {
  ikon: IconName;
  warnaIkon: string;
  label: string;
  nilai: string;
  warnaNilai: string;
}) {
  return (
    <View className="flex-1 flex-row items-center rounded-[14px] bg-white/15 p-3">
      <View
        className="h-[34px] w-[34px] items-center justify-center rounded-[10px]"
        style={{ backgroundColor: props.warnaIkon }}
      >
        <Icon name={props.ikon} size={18} color="#FFFFFF" />
      </View>
      <View className="ml-2 flex-1">
        <Text className="text-[11px] text-white/80" numberOfLines={1}>
          {props.label}
        </Text>
        <Text
          className="text-[13px] font-bold"
          style={{ color: props.warnaNilai }}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {props.nilai}
        </Text>
      </View>
    </View>
  );
}

function TombolAksi(props: {
  ikon: IconName;
  bgIkon: string;
  warnaIkon: string;
  judul: string;
  sub: string;
  warnaSub: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={props.onPress}
      className="flex-1 flex-row items-center rounded-[18px] bg-[#E8E8F8] p-3 active:opacity-70"
    >
      <View
        className="h-[48px] w-[48px] items-center justify-center rounded-[14px]"
        style={{ backgroundColor: props.bgIkon }}
      >
        <Icon name={props.ikon} size={26} color={props.warnaIkon} />
      </View>
      <View className="ml-3 flex-1">
        <Text className="text-[16px] font-bold">{props.judul}</Text>
        <Text
          className="text-[11px] font-semibold"
          style={{ color: props.warnaSub }}
          numberOfLines={1}
        >
          {props.sub}
        </Text>
      </View>
    </Pressable>
  );
}

function KartuDompet({
  item,
  utama,
  sembunyikan,
}: {
  item: DompetItem;
  utama: boolean;
  sembunyikan: boolean;
}) {
  const warna = { color: item.cardColor };
  return (
    <View
      className="w-[280px] overflow-hidden rounded-[18px] p-4"
      style={{ backgroundColor: item.cardBackground }}
    >
      <View className="absolute -right-[30px] -top-[30px] h-[120px] w-[120px] rounded-full bg-white/10" />

      <View className="flex-row items-start justify-between">
        <View className="flex-1">
          <Text className="text-[11px] font-semibold opacity-80" style={warna}>
            {utama ? "REKENING UTAMA" : "DOMPET"}
          </Text>
          <Text className="mt-1 text-[18px] font-bold" style={warna} numberOfLines={1}>
            {item.name}
          </Text>
        </View>
        <View className="flex-row items-center">
          <Icon name="contactless" size={18} color={item.cardColor} />
          <View className="ml-2 rounded-[6px] bg-white/20 px-2 py-[2px]">
            <Text className="text-[10px] font-bold" style={warna}>
              PAYNEX
            </Text>
          </View>
        </View>
      </View>

      <View className="mt-4 flex-row items-center">
        <View className="h-[20px] w-[28px] rounded-[4px] bg-[#FACC15]" />
        <Text className="ml-3 text-[13px] font-semibold tracking-widest" style={warna}>
          •••• {String(item.id).padStart(4, "0")}
        </Text>
      </View>

      <View className="mt-4 flex-row items-end justify-between">
        <View>
          <Text className="text-[11px] opacity-80" style={warna}>
            Saldo Tersedia
          </Text>
          <Text className="mt-[2px] text-[18px] font-bold" style={warna}>
            {sembunyikan ? "Rp ••••••" : `Rp ${formatRupiah(item.balance)}`}
          </Text>
        </View>
        {utama && (
          <View className="rounded-[6px] bg-white/20 px-3 py-1">
            <Text className="text-[11px] font-semibold" style={warna}>
              Utama
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

function BarisTransaksi({
  item,
  sembunyikan,
}: {
  item: TransaksiItem;
  sembunyikan: boolean;
}) {
  const masuk = item.type === "in";
  const total = masuk ? item.amount : item.amount + item.fee;
  return (
    <View className="mt-3 flex-row items-center rounded-[18px] bg-[#EFEFF9] p-4">
      <View
        className={`h-[44px] w-[44px] items-center justify-center rounded-[12px] ${
          masuk ? "bg-[#D5ECE6]" : "bg-[#F8E1E3]"
        }`}
      >
        <Icon
          name={ikonKategori(item.category, item.type)}
          size={22}
          color={masuk ? "#0F766E" : "#B91C1C"}
        />
      </View>

      <View className="ml-3 flex-1">
        <Text className="text-[14px] font-semibold" numberOfLines={1}>
          {item.note || item.category}
        </Text>
        <View className="mt-1 flex-row items-center">
          <View className="rounded-[4px] bg-[#E0E3FA] px-[6px] py-[1px]">
            <Text className="text-[10px] font-semibold text-gray-700" numberOfLines={1}>
              {item.dompet?.name ?? "-"}
            </Text>
          </View>
          <Text className="ml-2 text-[11px] text-gray-500">
            • {formatTanggal(item.created_at)}
          </Text>
        </View>
      </View>

      <View className="ml-2 items-end">
        <Text
          className={`text-[15px] font-bold ${
            masuk ? "text-[#047857]" : "text-[#111827]"
          }`}
        >
          {sembunyikan ? "••••" : `${masuk ? "+" : "-"}Rp ${formatRupiah(total)}`}
        </Text>
        <Text className="mt-[2px] text-[10px] font-semibold text-gray-500">
          {item.category}
        </Text>
      </View>
    </View>
  );
}

function NavItem(props: {
  ikon: IconName;
  label: string;
  aktif?: boolean;
  onPress?: () => void;
}) {
  const warna = props.aktif ? "#3B28CC" : "#374151";
  return (
    <Pressable onPress={props.onPress} className="flex-1 items-center">
      <Icon name={props.ikon} size={24} color={warna} />
      <Text className="mt-1 text-[11px] font-semibold" style={{ color: warna }}>
        {props.label}
      </Text>
    </Pressable>
  );
}
