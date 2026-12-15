import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { getDatabase } from '../src/db/database';
import { COLORS } from '../src/constants/theme';

export default function RootLayout() {
  useEffect(() => {
    void getDatabase();
  }, []);

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: COLORS.bgSurface },
          headerTintColor: COLORS.textPrimary,
          contentStyle: { backgroundColor: COLORS.bgCanvas },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="scan/camera" options={{ title: 'Pindai Teks Doa', headerShown: false }} />
        <Stack.Screen name="scan/crop" options={{ title: 'Pratinjau & Crop' }} />
        <Stack.Screen name="scan/verify" options={{ title: 'Verifikasi & Bagi Segmen' }} />
        <Stack.Screen name="player/[id]" options={{ title: 'Pemutar Hafalan' }} />
      </Stack>
    </>
  );
}
