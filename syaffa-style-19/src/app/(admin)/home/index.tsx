import { LinearGradient } from "expo-linear-gradient";
import { Stack, useRouter } from "expo-router";
import { supabase } from "../../../../lib/supabase";
import { Counter } from "@/features/counter/Counter";
import React from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

const STUDENT_NAME = "Syaffa Azzahra Safitri";
const STUDENT_CLASS = "MANAJEMEN INFORMATIKA 2024";

const CARD_DESIGNS = [
  { id: "indigo", label: "Indigo Royale", background: "#312E81", text: "#FFFFFF" },
  { id: "green", label: "Hijau", background: "#047857", text: "#FFFFFF" },
  { id: "orange", label: "Oranye", background: "#EA580C", text: "#FFFFFF" },
  { id: "dark", label: "Gelap", background: "#111827", text: "#FFFFFF" },
  { id: "blue", label: "Biru", background: "#2563EB", text: "#FFFFFF" },
] as const;

const TEXT_COLORS = [
  { id: "white", label: "Putih", value: "#FFFFFF" },
  { id: "gold", label: "Gold", value: "#FACC15" },
  { id: "silver", label: "Silver", value: "#E5E7EB" },
  { id: "cyan", label: "Cyan", value: "#22D3EE" },
] as const;

const CATEGORIES = ["Harian", "Tabungan", "Belanja", "Bisnis", "Darurat"] as const;

type CardDesign = (typeof CARD_DESIGNS)[number];
type TextColor = (typeof TEXT_COLORS)[number];

type Dompet = {
  id: number;
  name: string;
  balance: number;
  cardBackground: string;
  cardColor: string;
};

function showMessage(title: string, message: string) {
  if (Platform.OS === "web") {
    alert(message);
  } else {
    Alert.alert(title, message);
  }
}

function formatBalance(balance: number) {
  return `Rp ${balance.toLocaleString("id-ID")}`;
}

export default function AdminHomeScreen() {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [balance, setBalance] = React.useState("");
  const [selectedDesign, setSelectedDesign] =
    React.useState<CardDesign>(CARD_DESIGNS[0]);
  const [selectedTextColor, setSelectedTextColor] =
    React.useState<TextColor>(TEXT_COLORS[0]);
  const [selectedCategory, setSelectedCategory] =
    React.useState<string>(CATEGORIES[0]);
  const [dompetList, setDompetList] = React.useState<Dompet[]>([]);
  const [loadingDompet, setLoadingDompet] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [loggingOut, setLoggingOut] = React.useState(false);
  const logoutInProgress = React.useRef(false);
  const saveInProgress = React.useRef(false);
  const [loadError, setLoadError] = React.useState("");

  const loadDompet = React.useCallback(async () => {
    setLoadingDompet(true);
    setLoadError("");
    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError || !user) {
        throw new Error("Sesi tidak tersedia. Silakan login ulang.");
      }
      const { data, error } = await supabase
        .from("dompet")
        .select("id, name, balance, cardBackground, cardColor")
        .eq("userId", user.id)
        .order("created_at", { ascending: false });
      if (error) {
        throw error;
      }
      setDompetList((data ?? []) as Dompet[]);
    } catch (error) {
      setDompetList([]);
      const message =
        error instanceof Error
          ? error.message
          : "Gagal mengambil data dompet.";
      setLoadError(message);
    } finally {
      setLoadingDompet(false);
    }
  }, []);

  React.useEffect(() => {
    void loadDompet();
  }, [loadDompet]);

  const totalBalance = dompetList.reduce(
    (sum, dompet) => sum + dompet.balance,
    0
  );
  const biggestDompet = dompetList.reduce<Dompet | null>(
    (biggest, dompet) =>
      !biggest || dompet.balance > biggest.balance ? dompet : biggest,
    null
  );
  const previewBalance = Number(balance) || 0;

  const onQuickAdd = (amount: number) => {
    const current = Number(balance) || 0;
    setBalance(String(current + amount));
  };

  const onSaveDompet = async () => {
    if (saveInProgress.current) return;
    const cleanName = name.trim();
    const cleanBalance = balance.trim();
    if (!cleanName) {
      showMessage("Validasi", "Nama dompet wajib diisi.");
      return;
    }
    if (cleanName.length > 60) {
      showMessage("Validasi", "Nama dompet maksimal 60 karakter.");
      return;
    }
    if (!/^\d+$/.test(cleanBalance)) {
      showMessage("Validasi", "Saldo harus berupa angka bulat positif atau nol.");
      return;
    }
    const numericBalance = Number(cleanBalance);
    if (
      !Number.isSafeInteger(numericBalance) ||
      numericBalance > 2147483647
    ) {
      showMessage("Validasi", "Saldo melebihi batas angka yang didukung.");
      return;
    }
    saveInProgress.current = true;
    setSaving(true);
    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError || !user) {
        showMessage("Sesi tidak tersedia", "Silakan login ulang.");
        return;
      }
      const { error } = await supabase.from("dompet").insert({
        userId: user.id,
        name: cleanName,
        balance: numericBalance,
        cardBackground: selectedDesign.background,
        cardColor: selectedTextColor.value,
      });
      if (error) {
        throw error;
      }
      setName("");
      setBalance("");
      setSelectedDesign(CARD_DESIGNS[0]);
      setSelectedTextColor(TEXT_COLORS[0]);
      setSelectedCategory(CATEGORIES[0]);
      await loadDompet();
      showMessage("Berhasil", "Dompet berhasil disimpan ke Supabase.");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal menyimpan dompet.";
      showMessage("Gagal menyimpan", message);
    } finally {
      saveInProgress.current = false;
      setSaving(false);
    }
  };

  const onLogoutPress = async () => {
    if (logoutInProgress.current) return;
    logoutInProgress.current = true;
    setLoggingOut(true);
    try {
      const { error } = await supabase.auth.signOut({
        scope: "local",
      });
      if (error) {
        throw error;
      }
      router.replace("/login");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal logout. Silakan coba lagi.";
      showMessage("Logout gagal", message);
    } finally {
      logoutInProgress.current = false;
      setLoggingOut(false);
    }
  };

  return (
    <>
      <StatusBar barStyle="dark-content" />
      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.container}>
          <View style={styles.header}>
            <View>
              <Text style={styles.brandText}>PAYNEX WALLET</Text>
              <Text style={styles.pageTitle}>Beranda</Text>
            </View>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>SA</Text>
            </View>
          </View>

          <Text style={styles.greeting}>Halo, {STUDENT_NAME}</Text>
          <View style={styles.badgeRow}>
            <Text style={styles.badgeVip}>VIP Member</Text>
            <Text style={styles.badgeTier}>Tier Platinum</Text>
          </View>

          <LinearGradient
            colors={["#6366F1", "#312E81"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.balanceCard}
          >
            <Text style={styles.balanceLabel}>TOTAL SALDO TERGABUNG</Text>
            <Text style={styles.balanceValue}>
              {formatBalance(totalBalance)}
            </Text>
            <View style={styles.balanceRow}>
              <View style={styles.balancePill}>
                <Text style={styles.balancePillText}>
                  {dompetList.length} Dompet
                </Text>
              </View>
              <View style={styles.balancePill}>
                <Text style={styles.balancePillText}>
                  Terbesar: {biggestDompet ? biggestDompet.name : "-"}
                </Text>
              </View>
            </View>
          </LinearGradient>

          <View style={styles.quickRow}>
            <Pressable
              style={styles.quickCard}
              onPress={() =>
                showMessage(
                  "Cash-In",
                  "Cash-In belum tersedia di tugas ini. Pakai Tambah Dompet di bawah."
                )
              }
            >
              <Text style={styles.quickTitle}>Cash-In</Text>
              <Text style={styles.quickSub}>Masuk / Top Up</Text>
            </Pressable>
            <Pressable
              style={styles.quickCard}
              onPress={() =>
                showMessage(
                  "Cash-Out",
                  "Cash-Out belum tersedia di tugas ini."
                )
              }
            >
              <Text style={styles.quickTitle}>Cash-Out</Text>
              <Text style={styles.quickSub}>Keluar / Tarik</Text>
            </Pressable>
          </View>

          <View style={styles.section}>
            <Counter />
          </View>

          <View style={styles.section}>
            <View style={styles.listHeader}>
              <Text style={styles.sectionTitle}>
                Dompet Saya ({dompetList.length} Dompet)
              </Text>
              <Pressable
                onPress={() => void loadDompet()}
                disabled={loadingDompet || saving}
                accessibilityRole="button"
              >
                <Text style={styles.refreshText}>Refresh</Text>
              </Pressable>
            </View>
            {loadingDompet ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator color="#4F46E5" size="small" />
                <Text style={styles.loadingText}>Memuat data dompet...</Text>
              </View>
            ) : loadError ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>{loadError}</Text>
              </View>
            ) : dompetList.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>
                  Belum ada dompet tersimpan.
                </Text>
              </View>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {dompetList.map((dompet) => (
                  <View
                    key={dompet.id}
                    style={[
                      styles.walletCard,
                      { backgroundColor: dompet.cardBackground },
                    ]}
                  >
                    <Text
                      style={[
                        styles.walletLabel,
                        { color: dompet.cardColor },
                      ]}
                    >
                      PAYNEX
                    </Text>
                    <Text
                      style={[
                        styles.walletName,
                        { color: dompet.cardColor },
                      ]}
                    >
                      {dompet.name}
                    </Text>
                    <Text
                      style={[
                        styles.walletNumber,
                        { color: dompet.cardColor },
                      ]}
                    >
                      .... 9021
                    </Text>
                    <Text
                      style={[
                        styles.walletLabel,
                        { color: dompet.cardColor },
                      ]}
                    >
                      Saldo Tersedia
                    </Text>
                    <Text
                      style={[
                        styles.walletBalance,
                        { color: dompet.cardColor },
                      ]}
                    >
                      {formatBalance(dompet.balance)}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tambah Dompet</Text>
            <Text style={styles.sectionDescription}>
              Isi data dompet untuk disimpan ke Supabase.
            </Text>

            <View
              style={[
                styles.previewCard,
                { backgroundColor: selectedDesign.background },
              ]}
            >
              <Text
                style={[
                  styles.previewBadge,
                  { color: selectedTextColor.value },
                ]}
              >
                PAYNEX E-WALLET
              </Text>
              <Text
                style={[
                  styles.previewLabel,
                  { color: selectedTextColor.value },
                ]}
              >
                SALDO TERSEDIA
              </Text>
              <Text
                style={[
                  styles.previewBalance,
                  { color: selectedTextColor.value },
                ]}
              >
                {formatBalance(previewBalance)}
              </Text>
              <Text
                style={[
                  styles.previewLabel,
                  { color: selectedTextColor.value },
                ]}
              >
                NAMA DOMPET
              </Text>
              <Text
                style={[
                  styles.previewName,
                  { color: selectedTextColor.value },
                ]}
              >
                {name.trim() || "Dompet Utama"}
              </Text>
              <Text
                style={[
                  styles.previewNumber,
                  { color: selectedTextColor.value },
                ]}
              >
                .... 9021  VALID THRU 12/29
              </Text>
            </View>

            <View style={styles.formCard}>
              <Text style={styles.inputLabel}>Nama Dompet</Text>
              <TextInput
                style={styles.input}
                placeholder="Contoh: Dompet Utama"
                placeholderTextColor="#777777"
                value={name}
                onChangeText={setName}
                maxLength={60}
                autoCapitalize="words"
              />
              <Text style={styles.inputLabel}>Kategori</Text>
              <View style={styles.chipRow}>
                {CATEGORIES.map((category) => {
                  const selected = selectedCategory === category;
                  return (
                    <Pressable
                      key={category}
                      onPress={() => setSelectedCategory(category)}
                      style={[
                        styles.chip,
                        selected && styles.chipSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          selected && styles.chipTextSelected,
                        ]}
                      >
                        {category}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={styles.inputLabel}>Saldo Awal</Text>
              <TextInput
                style={styles.input}
                placeholder="Contoh: 18000"
                placeholderTextColor="#777777"
                value={balance}
                onChangeText={setBalance}
                keyboardType="numeric"
              />
              <Text style={styles.helperText}>
                Saldo saat dompet baru ini dibuat (default Rp 0).
              </Text>
              <View style={styles.chipRow}>
                <Pressable
                  style={styles.chip}
                  onPress={() => onQuickAdd(100000)}
                >
                  <Text style={styles.chipText}>+ 100 Rb</Text>
                </Pressable>
                <Pressable
                  style={styles.chip}
                  onPress={() => onQuickAdd(500000)}
                >
                  <Text style={styles.chipText}>+ 500 Rb</Text>
                </Pressable>
                <Pressable
                  style={styles.chip}
                  onPress={() => onQuickAdd(1000000)}
                >
                  <Text style={styles.chipText}>+ 1 Juta</Text>
                </Pressable>
              </View>
              <Text style={styles.inputLabel}>Pilihan Desain Kartu</Text>
              <View style={styles.swatchRow}>
                {CARD_DESIGNS.map((design) => {
                  const selected = selectedDesign.id === design.id;
                  return (
                    <Pressable
                      key={design.id}
                      onPress={() => setSelectedDesign(design)}
                      accessibilityRole="button"
                      accessibilityLabel={design.label}
                      accessibilityState={{ selected }}
                      style={[
                        styles.swatch,
                        { backgroundColor: design.background },
                        selected && styles.swatchSelected,
                      ]}
                    >
                      {selected ? (
                        <Text style={styles.swatchCheck}>✓</Text>
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
              <Text style={styles.swatchName}>{selectedDesign.label}</Text>
              <Text style={styles.inputLabel}>Warna Huruf dan Aksen</Text>
              <View style={styles.chipRow}>
                {TEXT_COLORS.map((color) => {
                  const selected = selectedTextColor.id === color.id;
                  return (
                    <Pressable
                      key={color.id}
                      onPress={() => setSelectedTextColor(color)}
                      style={[
                        styles.chip,
                        selected && styles.chipSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          selected && styles.chipTextSelected,
                        ]}
                      >
                        {color.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <View style={styles.infoCard}>
                <Text style={styles.infoTitle}>
                  Integrasi Transaksi Otomatis
                </Text>
                <Text style={styles.infoText}>
                  Dompet ini siap ditautkan ke akun Anda untuk pencatatan
                  riwayat Cash-In (CI) dan Cash-Out (CO) secara real-time.
                </Text>
              </View>
              <Pressable
                style={[styles.saveButton, saving && styles.buttonDisabled]}
                onPress={onSaveDompet}
                disabled={saving}
                accessibilityRole="button"
              >
                <Text style={styles.saveButtonText}>
                  {saving ? "Menyimpan..." : "Simpan Dompet"}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setName("");
                  setBalance("");
                  setSelectedDesign(CARD_DESIGNS[0]);
                  setSelectedTextColor(TEXT_COLORS[0]);
                  setSelectedCategory(CATEGORIES[0]);
                }}
              >
                <Text style={styles.cancelText}>Batal</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Transaksi Terakhir</Text>
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                Belum ada transaksi tersimpan.
              </Text>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Student Information</Text>
            <View style={styles.studentCard}>
              <Text style={styles.infoLabel}>Nama</Text>
              <Text style={styles.infoValue}>{STUDENT_NAME}</Text>
              <Text style={styles.infoLabel}>Kelas</Text>
              <Text style={styles.infoValue}>{STUDENT_CLASS}</Text>
              <Text style={styles.infoLabel}>Project</Text>
              <Text style={styles.infoValue}>
                Mobile Programming - Style 19
              </Text>
            </View>
          </View>

          <Pressable
            style={[styles.logoutButton, loggingOut && styles.buttonDisabled]}
            onPress={onLogoutPress}
            disabled={loggingOut}
            accessibilityRole="button"
          >
            <Text style={styles.logoutText}>
              {loggingOut ? "Logging out..." : "Log out"}
            </Text>
          </Pressable>
          <Text style={styles.footerText}>PAYNEX Wallet - Style 19</Text>
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, backgroundColor: "#FFFFFF" },
  scrollContent: {
    flexGrow: 1,
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 36,
    paddingBottom: 40,
  },
  container: { width: "100%", maxWidth: 400 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  brandText: { color: "#4F46E5", fontSize: 11, fontWeight: "700", letterSpacing: 2 },
  pageTitle: { fontSize: 26, color: "#171717", fontWeight: "700", marginTop: 4 },
  avatar: {
    width: 38,
    height: 38,
    backgroundColor: "#4F46E5",
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
  greeting: { color: "#171717", fontSize: 18, fontWeight: "700" },
  badgeRow: { flexDirection: "row", gap: 8, marginTop: 8, marginBottom: 16 },
  badgeVip: {
    backgroundColor: "#EEF2FF",
    color: "#4F46E5",
    fontSize: 12,
    fontWeight: "700",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeTier: {
    backgroundColor: "#DCFCE7",
    color: "#166534",
    fontSize: 12,
    fontWeight: "700",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  balanceCard: { borderRadius: 16, padding: 20, marginBottom: 16 },
  balanceLabel: { color: "#E0E7FF", fontSize: 11, fontWeight: "700", letterSpacing: 1 },
  balanceValue: { color: "#FFFFFF", fontSize: 32, fontWeight: "700", marginTop: 8 },
  balanceRow: { flexDirection: "row", gap: 8, marginTop: 16, flexWrap: "wrap" },
  balancePill: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  balancePillText: { color: "#FFFFFF", fontSize: 12, fontWeight: "600" },
  quickRow: { flexDirection: "row", gap: 12, marginBottom: 8 },
  quickCard: {
    flex: 1,
    backgroundColor: "#F7F8FA",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E6E8EC",
    padding: 16,
  },
  quickTitle: { color: "#171717", fontSize: 16, fontWeight: "700" },
  quickSub: { color: "#4F46E5", fontSize: 12, marginTop: 4 },
  section: { width: "100%", marginBottom: 30 },
  sectionTitle: { color: "#171717", fontSize: 18, fontWeight: "700", marginBottom: 8 },
  sectionDescription: { color: "#949BA3", fontSize: 12, lineHeight: 19, marginBottom: 16 },
  listHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  refreshText: { color: "#4F46E5", fontSize: 14, fontWeight: "600" },
  loadingContainer: { alignItems: "center", padding: 20 },
  loadingText: { color: "#949BA3", fontSize: 12, marginTop: 8 },
  emptyCard: {
    backgroundColor: "#F7F8FA",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E6E8EC",
    padding: 20,
    alignItems: "center",
  },
  emptyText: { color: "#949BA3", fontSize: 14, textAlign: "center" },
  walletCard: {
    width: 260,
    borderRadius: 16,
    padding: 18,
    marginRight: 12,
    minHeight: 160,
  },
  walletLabel: { fontSize: 11, fontWeight: "700", letterSpacing: 1 },
  walletName: { fontSize: 20, fontWeight: "700", marginTop: 8 },
  walletNumber: { fontSize: 14, marginTop: 16, letterSpacing: 2 },
  walletBalance: { fontSize: 18, fontWeight: "700", marginTop: 4 },
  previewCard: { borderRadius: 16, padding: 20, marginBottom: 16, minHeight: 180 },
  previewBadge: { fontSize: 11, fontWeight: "700", letterSpacing: 1, textAlign: "right" },
  previewLabel: { fontSize: 11, fontWeight: "700", letterSpacing: 1, marginTop: 16 },
  previewBalance: { fontSize: 28, fontWeight: "700", marginTop: 4 },
  previewName: { fontSize: 20, fontWeight: "700", marginTop: 4 },
  previewNumber: { fontSize: 12, marginTop: 12, letterSpacing: 1 },
  formCard: {
    padding: 20,
    backgroundColor: "#F7F8FA",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E6E8EC",
  },
  inputLabel: { color: "#171717", fontSize: 14, fontWeight: "600", marginTop: 16 },
  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E6E8EC",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 8,
    fontSize: 16,
    color: "#171717",
  },
  helperText: { color: "#949BA3", fontSize: 12, marginTop: 8 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  chip: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E6E8EC",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipSelected: { backgroundColor: "#4F46E5", borderColor: "#4F46E5" },
  chipText: { color: "#171717", fontSize: 13, fontWeight: "600" },
  chipTextSelected: { color: "#FFFFFF" },
  swatchRow: { flexDirection: "row", gap: 12, marginTop: 12 },
  swatch: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "transparent",
  },
  swatchSelected: { borderColor: "#171717" },
  swatchCheck: { color: "#FFFFFF", fontSize: 20, fontWeight: "700" },
  swatchName: { color: "#949BA3", fontSize: 12, marginTop: 8 },
  infoCard: {
    backgroundColor: "#EEF2FF",
    borderRadius: 12,
    padding: 16,
    marginTop: 20,
  },
  infoTitle: { color: "#171717", fontSize: 14, fontWeight: "700" },
  infoText: { color: "#4B5563", fontSize: 12, lineHeight: 18, marginTop: 6 },
  saveButton: {
    backgroundColor: "#4F46E5",
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 20,
  },
  saveButtonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  buttonDisabled: { opacity: 0.6 },
  cancelText: { color: "#171717", fontSize: 14, textAlign: "center", marginTop: 16 },
  studentCard: {
    backgroundColor: "#F7F8FA",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E6E8EC",
    padding: 20,
  },
  infoLabel: { color: "#949BA3", fontSize: 12, marginTop: 14 },
  infoValue: { color: "#171717", fontSize: 16, fontWeight: "600", marginTop: 5 },
  logoutButton: {
    backgroundColor: "#4F46E5",
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: "center",
  },
  logoutText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  footerText: { color: "#949BA3", fontSize: 12, textAlign: "center", marginTop: 16 },
});
