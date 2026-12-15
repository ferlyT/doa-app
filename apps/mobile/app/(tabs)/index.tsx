import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, getArabicTextStyle, UI_TEXT_BASE } from '../../src/constants/theme';
import { listPrayersWithProgress, PrayerRow } from '../../src/db/database';

type PrayerSummary = PrayerRow & { total_segments: number; memorized_segments: number };

export default function HomeLibraryScreen() {
  const router = useRouter();
  const [prayers, setPrayers] = useState<PrayerSummary[]>([]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      listPrayersWithProgress().then((rows) => {
        if (active) setPrayers(rows);
      });
      return () => {
        active = false;
      };
    }, []),
  );

  const handlePickFromGallery = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.9,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      router.push({ pathname: '/scan/crop', params: { uri: result.assets[0].uri } });
    }
  };

  const latestPrayer = prayers[0];

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <View style={styles.ctaCard}>
        <Text style={styles.ctaTitle}>+ Pindai Doa Baru</Text>
        <View style={styles.ctaRow}>
          <Pressable style={styles.primaryBtn} onPress={() => router.push('/scan/camera')}>
            <Text style={styles.primaryBtnText}>Kamera</Text>
          </Pressable>
          <Pressable style={styles.secondaryBtn} onPress={handlePickFromGallery}>
            <Text style={styles.secondaryBtnText}>Dari Galeri</Text>
          </Pressable>
        </View>
      </View>

      {latestPrayer ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Terakhir Dipelajari</Text>
          <Pressable
            style={styles.featuredCard}
            onPress={() => router.push({ pathname: '/player/[id]', params: { id: latestPrayer.id } })}
          >
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>{latestPrayer.title}</Text>
              <Text style={styles.badge}>Offline</Text>
            </View>
            <Text style={styles.progressText}>
              {latestPrayer.memorized_segments}/{latestPrayer.total_segments} Segmen Hafal
            </Text>
          </Pressable>
        </View>
      ) : null}

      <Text style={styles.sectionTitle}>Semua Doa ({prayers.length})</Text>
      <FlatList
        data={prayers}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            Belum ada doa tersimpan. Pindai doa dari buku atau galeri untuk memulai.
          </Text>
        }
        renderItem={({ item }) => (
          <Pressable
            style={styles.prayerCard}
            onPress={() => router.push({ pathname: '/player/[id]', params: { id: item.id } })}
          >
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.metaText}>{item.total_segments} Segmen</Text>
            </View>
            <Text numberOfLines={1} style={getArabicTextStyle(20)}>
              {item.full_arabic_text}
            </Text>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgCanvas, padding: 16 },
  ctaCard: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  ctaTitle: { ...UI_TEXT_BASE, fontSize: 16, fontWeight: '700', marginBottom: 12 },
  ctaRow: { flexDirection: 'row', gap: 12 },
  primaryBtn: {
    flex: 1,
    backgroundColor: COLORS.brandPrimary,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  primaryBtnText: { ...UI_TEXT_BASE, color: '#FFFFFF', fontWeight: '600' },
  secondaryBtn: {
    flex: 1,
    backgroundColor: COLORS.brandSoft,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  secondaryBtnText: { ...UI_TEXT_BASE, color: COLORS.brandPrimary, fontWeight: '600' },
  section: { marginBottom: 16 },
  sectionTitle: { ...UI_TEXT_BASE, fontSize: 14, fontWeight: '600', color: COLORS.textMuted, marginBottom: 8 },
  featuredCard: {
    backgroundColor: COLORS.brandSoft,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.brandPrimary,
  },
  prayerCard: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  cardTitle: { ...UI_TEXT_BASE, fontSize: 16, fontWeight: '600' },
  badge: {
    ...UI_TEXT_BASE,
    fontSize: 11,
    color: COLORS.brandPrimary,
    backgroundColor: COLORS.bgSurface,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  progressText: { ...UI_TEXT_BASE, fontSize: 13, color: COLORS.textMuted },
  metaText: { ...UI_TEXT_BASE, fontSize: 12, color: COLORS.textMuted },
  listContent: { paddingBottom: 24 },
  emptyText: { ...UI_TEXT_BASE, color: COLORS.textMuted, textAlign: 'center', marginTop: 24 },
});
