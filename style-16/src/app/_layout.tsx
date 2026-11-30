import { Stack } from "expo-router";
import "../../global.css";

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* Keypad nominal muncul dari bawah dengan animasi native */}
      <Stack.Screen name="Masukkan-Nominal" options={{ animation: "slide_from_bottom" }} />
    </Stack>
  );
}
