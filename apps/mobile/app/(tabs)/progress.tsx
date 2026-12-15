import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, UI_TEXT_BASE } from '../../src/constants/theme';
import { listPrayersWithProgress } from '../../src/db/database';

export default function ProgressScreen() {
  const [stats, setStats] = useState({ totalPrayers: 0, totalSegments: 0, memorizedSegments: 0 });

  useFocusEffect(
    useCallback(() => {
      listPrayersWithProgress().then((rows) => {
        const totalSegments = rows.reduce((acc, r) => acc + r.total_segments, 0);
        const memorizedSegments = rows.reduce((acc, r) => acc + r.memorized_segments, 0);
        setStats({ totalPrayers: rows.length, totalSegments, memorizedSegments });
      });
    }, []),
  );

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <View style={styles.card}>
        <Text style={styles.label}>Total Doa Tersimpan</Text>
        <Text style={styles.value}>{stats.totalPrayers}</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.label}>Segmen Sudah Hafal</Text>
        <Text style={styles.value}>
          {stats.memorizedSegments} / {stats.totalSegments}
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgCanvas, padding: 16, gap: 12 },
  card: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: 12,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  label: { ...UI_TEXT_BASE, fontSize: 14, color: COLORS.textMuted, marginBottom: 6 },
  value: { ...UI_TEXT_BASE, fontSize: 28, fontWeight: '700', color: COLORS.brandPrimary },
});
