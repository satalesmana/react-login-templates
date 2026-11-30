// Penampung sementara nominal dari layar Masukkan-Nominal ke layar Transaksi.
// Diisi saat menekan "Lanjutkan", lalu diambil (dan dikosongkan) saat Transaksi tampil lagi.
let pendingNominal: number | null = null;

export const setPendingNominal = (value: number) => {
    pendingNominal = value;
};

export const takePendingNominal = () => {
    const value = pendingNominal;
    pendingNominal = null;
    return value;
};
