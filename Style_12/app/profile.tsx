
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { clearUser, setUser } from '../lib/slices/authSlice';
import { clearRows } from '../lib/slices/dompetSlice';
import { clearTransaksi } from '../lib/slices/transaksiSlice';
import { useAppDispatch, useAppSelector } from '../lib/store';
import { supabase } from '../lib/supabase';

function formatRupiah(n: number) {
  return 'Rp ' + n.toLocaleString('id-ID');
}

export default function ProfilScreen() {
  const dispatch = useAppDispatch();
  const userEmail = useAppSelector((state) => state.auth.email);
  const rows = useAppSelector((state) => state.dompet.rows);
  const transaksi = useAppSelector((state) => state.transaksi.rows);
  const [displayName, setDisplayName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [photoMsg, setPhotoMsg] = useState('');

  const totalSaldo = rows.reduce((sum, r) => sum + (r.balance || 0), 0);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) {
        router.replace('/sign-in');
        return;
      }
      if (data.user.email) dispatch(setUser(data.user.email));
      const fullName = (data.user.user_metadata as any)?.full_name as
        | string
        | undefined;
      setDisplayName(fullName?.trim() || data.user.email || '');
      setAvatarUrl((data.user.user_metadata as any)?.avatar_url || '');
    });
  }, [dispatch]);

  // Pilih foto -> upload ke Storage 'avatars' -> simpan URL ke metadata.
  const pickImage = async () => {
    if (uploading) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    setUploading(true);
    setPhotoMsg('Mengupload foto...');
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setPhotoMsg('Sesi habis, login lagi.');
        return;
      }
      const response = await fetch(asset.uri);
      const blob = await response.blob();
      const ext = (asset.fileName?.split('.').pop() || 'jpg').toLowerCase();
      const path = `${user.id}/avatar-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from('avatars').upload(path, blob, {
        contentType: asset.mimeType || 'image/jpeg',
      });
      if (error) {
        setPhotoMsg('Gagal upload: ' + error.message);
        return;
      }
      const { data: urlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(path);
      await supabase.auth.updateUser({
        data: { avatar_url: urlData.publicUrl },
      });
      setAvatarUrl(urlData.publicUrl);
      setPhotoMsg('Foto profil diperbarui.');
    } catch (e: any) {
      setPhotoMsg('Gagal upload: ' + (e?.message || 'coba lagi.'));
    } finally {
      setUploading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    dispatch(clearUser());
    dispatch(clearRows());
    dispatch(clearTransaksi());
    router.replace('/sign-in');
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="bg-[#1e1b4b] items-center px-6 pt-6 pb-8 rounded-b-[32px]">
          <View className="relative">
            {avatarUrl ? (
              <Image
                source={{ uri: avatarUrl }}
                style={{
                  width: 80,
                  height: 80,
                  borderRadius: 40,
                  borderWidth: 2,
                  borderColor: '#facc15',
                }}
              />
            ) : (
              <View className="w-20 h-20 rounded-full bg-[#4f46e5] items-center justify-center border-2 border-[#facc15]">
                <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold' }} className="text-white text-3xl font-extrabold">
                  {(displayName || userEmail || '?').charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
            <TouchableOpacity
              onPress={pickImage}
              activeOpacity={0.8}
              className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-[#facc15] items-center justify-center"
            >
              <Ionicons name="camera" size={14} color="#1e1b4b" />
            </TouchableOpacity>
          </View>
          {photoMsg ? (
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-white/70 text-xs mt-3">
              {photoMsg}
            </Text>
          ) : null}
          <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold' }} className="text-white text-xl font-extrabold mt-4 text-center">
            {displayName || 'Memuat...'}
          </Text>
          <View className="bg-[#facc15] rounded-full px-4 py-1 mt-3">
            <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-[#1e1b4b] text-xs font-bold">
              VIP Member Tier Platinum
            </Text>
          </View>
          {userEmail ? (
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-white/70 text-sm mt-3">{userEmail}</Text>
          ) : null}
        </View>

        <View className="flex-row bg-white rounded-2xl mx-6 -mt-4 px-2 py-4 border border-gray-100">
          <View className="flex-1 items-center">
            <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold' }} className="text-black text-lg font-extrabold">
              {rows.length}
            </Text>
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400 text-xs mt-1">Dompet</Text>
          </View>
          <View className="flex-1 items-center border-l border-r border-gray-100">
            <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold' }} className="text-black text-lg font-extrabold">
              {formatRupiah(totalSaldo)}
            </Text>
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400 text-xs mt-1">Total Saldo</Text>
          </View>
          <View className="flex-1 items-center">
            <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold' }} className="text-black text-lg font-extrabold">{transaksi.length}</Text>
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400 text-xs mt-1">Transaksi</Text>
          </View>
        </View>

        <View className="px-6 mt-6">
          <TouchableOpacity
            onPress={() => router.push('/dompet')}
            activeOpacity={0.8}
            className="flex-row items-center bg-[#f5f5f5] rounded-2xl px-4 py-4 mb-3"
          >
            <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-black font-bold flex-1">Dompet Saya</Text>
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400">{'>'}</Text>
          </TouchableOpacity>
          <View className="flex-row items-center bg-[#f5f5f5] rounded-2xl px-4 py-4 mb-3">
            <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-black font-bold flex-1">Pengaturan</Text>
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400">{'>'}</Text>
          </View>
          <View className="flex-row items-center bg-[#f5f5f5] rounded-2xl px-4 py-4 mb-3">
            <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-black font-bold flex-1">Keamanan &amp; PIN</Text>
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400">{'>'}</Text>
          </View>
          <View className="flex-row items-center bg-[#f5f5f5] rounded-2xl px-4 py-4 mb-3">
            <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-black font-bold flex-1">Bantuan</Text>
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400">{'>'}</Text>
          </View>

          <TouchableOpacity
            onPress={handleLogout}
            activeOpacity={0.7}
            className="border border-red-300 rounded-2xl py-4 items-center mt-3 mb-6"
          >
            <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-[#f43f5e] font-bold">Keluar</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <View className="flex-row border-t border-gray-200 bg-white px-2 pt-2 pb-3">
        <TouchableOpacity
          onPress={() => router.push('/beranda')}
          className="flex-1 items-center"
        >
          <Ionicons name="grid-outline" size={22} color="#9ca3af" />
          <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400 text-xs mt-1">Beranda</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => router.push('/dompet')}
          className="flex-1 items-center"
        >
          <Ionicons name="wallet-outline" size={22} color="#9ca3af" />
          <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400 text-xs mt-1">Dompet</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => router.push('/transaksi')}
          className="flex-1 items-center"
        >
          <Ionicons name="swap-horizontal-outline" size={22} color="#9ca3af" />
          <Text style={{ fontFamily: 'PlusJakartaSans_400Regular' }} className="text-gray-400 text-xs mt-1">Transaksi</Text>
        </TouchableOpacity>
        <View className="flex-1 items-center">
          <Ionicons name="person-outline" size={22} color="#4f46e5" />
          <Text style={{ fontFamily: 'PlusJakartaSans_700Bold' }} className="text-[#4f46e5] font-bold text-xs mt-1">Profil</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}