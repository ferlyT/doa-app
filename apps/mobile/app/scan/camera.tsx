import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, UI_TEXT_BASE } from '../../src/constants/theme';

export default function CameraScanScreen() {
  const router = useRouter();
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [flash, setFlash] = useState<'off' | 'on'>('off');

  if (!permission) {
    return <View style={styles.container} />;
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.permissionContainer}>
        <Text style={styles.permissionText}>
          Aplikasi membutuhkan izin kamera untuk memindai teks doa.
        </Text>
        <Pressable style={styles.primaryBtn} onPress={requestPermission}>
          <Text style={styles.primaryBtnText}>Izinkan Kamera</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const handleCapture = async () => {
    const photo = await cameraRef.current?.takePictureAsync({ quality: 0.9 });
    if (photo?.uri) {
      router.replace({ pathname: '/scan/crop', params: { uri: photo.uri } });
    }
  };

  const handlePickGallery = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.9,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      router.replace({ pathname: '/scan/crop', params: { uri: result.assets[0].uri } });
    }
  };

  return (
    <View style={styles.container}>
      <CameraView ref={cameraRef} style={styles.camera} flash={flash}>
        <SafeAreaView style={styles.overlay}>
          <View style={styles.topBar}>
            <Pressable onPress={() => router.back()} style={styles.iconBtn}>
              <Text style={styles.iconText}>✕</Text>
            </Pressable>
            <Text style={styles.headerTitle}>Pindai Teks Doa</Text>
            <Pressable
              onPress={() => setFlash((prev) => (prev === 'off' ? 'on' : 'off'))}
              style={styles.iconBtn}
            >
              <Text style={styles.iconText}>{flash === 'on' ? '⚡ ON' : '⚡'}</Text>
            </Pressable>
          </View>

          <View style={styles.focusFrame}>
            <Text style={styles.focusHint}>Arahkan teks doa Arab ke dalam bingkai ini</Text>
          </View>

          <View style={styles.bottomBar}>
            <Pressable onPress={handlePickGallery} style={styles.sideBtn}>
              <Text style={styles.sideBtnText}>Galeri</Text>
            </Pressable>
            <Pressable onPress={handleCapture} style={styles.shutterBtn} />
            <View style={styles.sideBtn} />
          </View>
        </SafeAreaView>
      </CameraView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1 },
  overlay: { flex: 1, justifyContent: 'space-between', padding: 16 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  iconBtn: { padding: 10, backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 20 },
  iconText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
  headerTitle: { color: '#FFF', fontSize: 16, fontWeight: '600' },
  focusFrame: {
    borderWidth: 2,
    borderColor: COLORS.brandPrimary,
    borderRadius: 12,
    height: '45%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  focusHint: { color: '#FFF', fontSize: 14, textAlign: 'center', paddingHorizontal: 20 },
  bottomBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 16 },
  sideBtn: { width: 72, alignItems: 'center' },
  sideBtnText: { color: '#FFF', fontSize: 15, fontWeight: '600' },
  shutterBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#FFF',
    borderWidth: 4,
    borderColor: COLORS.brandPrimary,
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: COLORS.bgCanvas,
  },
  permissionText: { ...UI_TEXT_BASE, textAlign: 'center', marginBottom: 16 },
  primaryBtn: { backgroundColor: COLORS.brandPrimary, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 10 },
  primaryBtnText: { color: '#FFF', fontWeight: '600' },
});
