import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, UI_TEXT_BASE } from '../../src/constants/theme';
import { requestCloudOcr } from '../../src/services/audioCache';

export default function CropAndOcrScreen() {
  const { uri } = useLocalSearchParams<{ uri: string }>();
  const router = useRouter();
  const [rotation, setRotation] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleProcessOcr = async () => {
    if (!uri) return;
    setLoading(true);
    setError(null);
    try {
      const context = ImageManipulator.manipulate(uri);
      if (rotation !== 0) {
        context.rotate(rotation);
      }
      context.resize({ width: 1000 });
      const rendered = await context.renderAsync();
      const saved = await rendered.saveAsync({
        compress: 0.8,
        format: SaveFormat.JPEG,
        base64: true,
      });

      if (!saved.base64) {
        throw new Error('Gagal mengonversi gambar ke base64');
      }

      const ocrResult = await requestCloudOcr(saved.base64, 'image/jpeg');
      router.replace({
        pathname: '/scan/verify',
        params: {
          imageUri: saved.uri,
          ocrPayload: JSON.stringify(ocrResult),
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses OCR');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <View style={styles.previewBox}>
        {uri ? (
          <Image
            source={{ uri }}
            style={[styles.image, { transform: [{ rotate: `${rotation}deg` }] }]}
            resizeMode="contain"
          />
        ) : null}
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <View style={styles.actions}>
        <Pressable
          style={styles.secondaryBtn}
          onPress={() => setRotation((prev) => (prev + 90) % 360)}
          disabled={loading}
        >
          <Text style={styles.secondaryBtnText}>Putar 90°</Text>
        </Pressable>

        <Pressable style={styles.primaryBtn} onPress={handleProcessOcr} disabled={loading}>
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryBtnText}>Proses OCR</Text>
          )}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgCanvas, padding: 16 },
  previewBox: {
    flex: 1,
    backgroundColor: '#111815',
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 16,
  },
  image: { width: '100%', height: '100%' },
  errorText: { ...UI_TEXT_BASE, color: COLORS.stateWarning, marginBottom: 12, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 12 },
  secondaryBtn: {
    flex: 1,
    backgroundColor: COLORS.brandSoft,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  secondaryBtnText: { ...UI_TEXT_BASE, color: COLORS.brandPrimary, fontWeight: '600' },
  primaryBtn: {
    flex: 2,
    backgroundColor: COLORS.brandPrimary,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  primaryBtnText: { ...UI_TEXT_BASE, color: '#FFFFFF', fontWeight: '700' },
});
