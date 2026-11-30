// Contoh: 1500000 -> "1.500.000"
export function formatRupiah(angka: number) {
  return String(angka).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

const BULAN = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

// Contoh: "Hari ini, 14:20" / "Kemarin, 09:00" / "12 Mar 2025"
export function formatTanggal(iso: string) {
  const tanggal = new Date(iso);
  const jam = `${String(tanggal.getHours()).padStart(2, "0")}:${String(
    tanggal.getMinutes(),
  ).padStart(2, "0")}`;

  const awalHari = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const selisihHari = Math.round(
    (awalHari(new Date()) - awalHari(tanggal)) / 86_400_000,
  );

  if (selisihHari === 0) return `Hari ini, ${jam}`;
  if (selisihHari === 1) return `Kemarin, ${jam}`;
  return `${tanggal.getDate()} ${BULAN[tanggal.getMonth()]} ${tanggal.getFullYear()}`;
}
