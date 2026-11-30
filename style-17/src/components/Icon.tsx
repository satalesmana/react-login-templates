// components/Icon.tsx
// Ikon lintas platform memakai expo-symbols:
//   - Android & Web : Material Symbols
//   - iOS           : SF Symbols
// Pakai: <Icon name="wallet" size={20} color="#3B28CC" />

import { SymbolView, type AndroidSymbol, type SFSymbol } from "expo-symbols";

const IKON = {
  back: { ios: "chevron.left", android: "arrow_back" },
  help: { ios: "questionmark.circle", android: "help" },
  person: { ios: "person.fill", android: "person" },
  cashIn: { ios: "arrow.down.left", android: "south_west" },
  cashOut: { ios: "arrow.up.right", android: "north_east" },
  wallet: { ios: "wallet.pass.fill", android: "account_balance_wallet" },
  verified: { ios: "checkmark.seal.fill", android: "verified" },
  swap: { ios: "arrow.up.arrow.down", android: "swap_vert" },
  belanja: { ios: "bag", android: "shopping_bag" },
  makanan: { ios: "fork.knife", android: "restaurant" },
  tagihan: { ios: "bolt.fill", android: "bolt" },
  transportasi: { ios: "car.fill", android: "directions_car" },
  hiburan: { ios: "gamecontroller", android: "sports_esports" },
  gaji: { ios: "briefcase", android: "work" },
  transfer: { ios: "arrow.left.arrow.right", android: "sync_alt" },
  topup: { ios: "plus.circle", android: "add_card" },
  bonus: { ios: "gift", android: "redeem" },
  lainnya: { ios: "ellipsis.circle", android: "more_horiz" },
  catatan: { ios: "square.and.pencil", android: "edit_note" },
  struk: { ios: "doc.text", android: "receipt_long" },
  upload: { ios: "square.and.arrow.up", android: "upload_file" },
  camera: { ios: "camera", android: "photo_camera" },
  gallery: { ios: "photo.on.rectangle", android: "photo_library" },
  image: { ios: "photo", android: "image" },
  trash: { ios: "trash", android: "delete" },
  info: { ios: "info.circle", android: "info" },
  lock: { ios: "lock.fill", android: "lock" },
  arrowRight: { ios: "arrow.right", android: "arrow_forward" },
  chevronRight: { ios: "chevron.right", android: "chevron_right" },
  bell: { ios: "bell", android: "notifications" },
  qr: { ios: "qrcode.viewfinder", android: "qr_code_scanner" },
  eye: { ios: "eye", android: "visibility" },
  eyeOff: { ios: "eye.slash", android: "visibility_off" },
  addCircle: { ios: "plus.circle", android: "add_circle" },
  upCircle: { ios: "arrow.up.circle", android: "arrow_circle_up" },
  add: { ios: "plus", android: "add" },
  arrowDown: { ios: "arrow.down", android: "arrow_downward" },
  arrowUp: { ios: "arrow.up", android: "arrow_upward" },
  contactless: { ios: "wave.3.right", android: "contactless" },
  flash: { ios: "bolt.fill", android: "electric_bolt" },
  home: { ios: "square.grid.2x2", android: "grid_view" },
  card: { ios: "creditcard", android: "credit_card" },
  receipt: { ios: "doc.plaintext", android: "receipt" },
  coffee: { ios: "cup.and.saucer", android: "local_cafe" },
  payments: { ios: "banknote", android: "payments" },
  close: { ios: "xmark", android: "close" },
  backspace: { ios: "delete.left", android: "backspace" },
  checkCircle: { ios: "checkmark.circle", android: "check_circle" },
  errorCircle: { ios: "exclamationmark.circle", android: "error" },
  check: { ios: "checkmark", android: "check" },
} satisfies Record<string, { ios: SFSymbol; android: AndroidSymbol }>;

export type IconName = keyof typeof IKON;

type IconProps = {
  name: IconName;
  size?: number;
  color?: string;
};

export default function Icon({ name, size = 20, color = "#111827" }: IconProps) {
  const ikon = IKON[name];
  return (
    <SymbolView
      name={{ ios: ikon.ios, android: ikon.android, web: ikon.android }}
      size={size}
      tintColor={color}
    />
  );
}
