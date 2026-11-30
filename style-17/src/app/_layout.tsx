import { Stack } from "expo-router";
import "../../global.css";
// [BARU] Import Provider dari react-redux untuk menyediakan Redux store ke seluruh aplikasi
import { Provider } from "react-redux";
// [BARU] Import store yang sudah dibuat di store/store.ts
import store from "../store/store";

export default function RootLayout() {
  return (
    // [BARU] Membungkus seluruh aplikasi dengan Provider dan melempar store sebagai prop
    // Ini membuat semua komponen di dalam aplikasi bisa mengakses Redux store
    <Provider store={store}>
      <Stack screenOptions={{ headerShown: false }} />
    </Provider>
  );
}
