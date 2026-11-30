// app/sign-in.tsx
// Tampilan TIDAK diubah. Tambahan versi Redux: habis login Supabase berhasil,
// email user disimpan ke Redux store pakai dispatch(setUser(...)),
// terus langsung lempar ke /beranda (bukan /main lagi).
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Checkbox from '../components/Checkbox';
import InputField from '../components/InputField';
import PrimaryButton from '../components/PrimaryButton';
import { setUser } from '../lib/slices/authSlice';
import { useAppDispatch } from '../lib/store';
import { supabase } from '../lib/supabase';

export default function SignInScreen() {
  const dispatch = useAppDispatch();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);

  const handleNext = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Belum lengkap', 'Isi email dan password dulu ya.');
      return;
    }
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      Alert.alert('Login gagal', error.message);
      return;
    }
    dispatch(setUser(email.trim()));
    router.replace('/beranda');
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView
        className="flex-1 px-8"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="items-center mt-2">
          <Image
            source={require('../assets/images/signin.png')}
            style={{ width: 224, height: 208 }}
            resizeMode="contain"
          />
        </View>
        <Text className="text-3xl font-extrabold text-center text-black mt-2">
          Welcome back
        </Text>
        <Text className="text-gray-400 text-center text-sm mt-1 mb-8">
          sign in to access your account
        </Text>

        <InputField
          placeholder="Enter your email"
          icon="mail-outline"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <InputField
          placeholder="Password"
          icon="lock-closed-outline"
          secure
          value={password}
          onChangeText={setPassword}
        />

        <View className="flex-row items-center justify-between mb-4">
          <Checkbox
            checked={remember}
            onToggle={() => setRemember(!remember)}
            label="Remember me"
          />
          <TouchableOpacity
            onPress={() => Alert.alert('Lupa password', 'Fitur demo saja.')}
          >
            <Text className="text-[#f43f5e] text-sm">Forget password ?</Text>
          </TouchableOpacity>
        </View>

        <PrimaryButton label="Next " onPress={handleNext} />

        <View className="flex-row justify-center mt-8 mb-10">
          <Text className="text-gray-500">New Member? </Text>
          <TouchableOpacity onPress={() => router.push('/register')}>
            <Text className="text-[#f43f5e] font-semibold">Register now</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}