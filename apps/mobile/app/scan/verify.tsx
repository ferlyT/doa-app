import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, getArabicTextStyle, UI_TEXT_BASE } from '../../src/constants/theme';
import { PrayerRow, PrayerSegmentRow, savePrayerWithSegments } from '../../src/db/database';
import { downloadSegmentAudio, OcrResponse } from '../../src/services/audioCache';
import { splitArabicHarakatSafe } from '../../src/utils/arabicSegmentation';

interface EditableSegment {
  id: string;
  arabic_text: string;
  translation_text: string;
}

export default function VerifyAndSegmentScreen() {
  const { imageUri, ocrPayload } = useLocalSearchParams<{ imageUri: string; ocrPayload: string }>();
  const router = useRouter();

  const parsedOcr = useMemo<OcrResponse | null>(() => {
    if (!ocrPayload) return null;
    try {
      return JSON.parse(ocrPayload) as OcrResponse;
    } catch {
      return null;
    }
  }, [ocrPayload]);

  const [title, setTitle] = useState(parsedOcr?.title || 'Doa Baru');
  const [segments, setSegments] = useState<EditableSegment[]>(() => {
    if (parsedOcr?.suggested_segments?.length) {
      return parsedOcr.suggested_segments.map((seg, idx) => ({
        id: `seg-${Date.now()}-${idx}`,
        arabic_text: seg.arabic_text,
        translation_text: seg.translation_text,
      }));
    }
    return [
      {
        id: `seg-${Date.now()}-0`,
        arabic_text: parsedOcr?.arabic_text || '',
        translation_text: parsedOcr?.translation || '',
      },
    ];
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSplitSegment = (index: number) => {
    const target = segments[index];
    if (!target || target.arabic_text.trim().length < 4) return;
    const mid = Math.floor(target.arabic_text.length / 2);
    const spaceAfterMid = target.arabic_text.indexOf(' ', mid);
    const splitPoint = spaceAfterMid !== -1 ? spaceAfterMid : mid;
    const [left, right] = splitArabicHarakatSafe(target.arabic_text, splitPoint);
    if (!left || !right) return;

    const updated = [...segments];
    updated.splice(
      index,
      1,
      { id: `${target.id}-a`, arabic_text: left, translation_text: target.translation_text },
      { id: `${target.id}-b`, arabic_text: right, translation_text: '' },
    );
    setSegments(updated);
  };

  const handleMergeWithPrevious = (index: number) => {
    if (index <= 0) return;
    const prev = segments[index - 1];
    const curr = segments[index];
    const merged: EditableSegment = {
      id: prev.id,
      arabic_text: `${prev.arabic_text} ${curr.arabic_text}`.trim(),
      translation_text: `${prev.translation_text} ${curr.translation_text}`.trim(),
    };
    const updated = [...segments];
    updated.splice(index - 1, 2, merged);
    setSegments(updated);
  };

  const handleSaveAndGenerateAudio = async () => {
    setSaving(true);
    setError(null);
    try {
      const now = Date.now();
      const prayerId = `prayer-${now}`;
      const prayerRow: PrayerRow = {
        id: prayerId,
        title: title.trim() || 'Doa Tanpa Judul',
        source_image_uri: imageUri ?? null,
        full_arabic_text: segments.map((s) => s.arabic_text).join(' '),
        full_transliteration: parsedOcr?.transliteration ?? '',
        full_translation: segments.map((s) => s.translation_text).join(' '),
        ocr_engine: parsedOcr?.ocr_engine ?? 'gemini-2.5-flash',
        created_at: now,
        updated_at: now,
      };

      const segmentRows: PrayerSegmentRow[] = [];
      for (let i = 0; i < segments.length; i += 1) {
        const seg = segments[i];
        const audioUri = await downloadSegmentAudio(prayerId, seg.id, seg.arabic_text);
        segmentRows.push({
          id: seg.id,
          prayer_id: prayerId,
          order_index: i,
          arabic_text: seg.arabic_text,
          translation_text: seg.translation_text,
          tts_language: 'ar-XA',
          tts_voice_id: 'ar-XA-Wavenet-B',
          audio_file_uri: audioUri,
          duration_ms: 0,
          default_repeat_count: 5,
          is_memorized: 0,
        });
      }

      await savePrayerWithSegments(prayerRow, segmentRows);
      router.replace({ pathname: '/player/[id]', params: { id: prayerId } });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan doa & membuat audio');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      {imageUri ? (
        <View style={styles.stickyImagePanel}>
          <Image source={{ uri: imageUri }} style={styles.sourceImage} resizeMode="contain" />
        </View>
      ) : null}

      <ScrollView style={styles.editorScroll} contentContainerStyle={styles.editorContent}>
        <View style={styles.warningBanner}>
          <Text style={styles.warningText}>Periksa huruf & harakat sebelum membuat audio</Text>
        </View>

        <Text style={styles.fieldLabel}>Judul Doa</Text>
        <TextInput style={styles.titleInput} value={title} onChangeText={setTitle} />

        {segments.map((seg, idx) => (
          <View key={seg.id} style={styles.segmentCard}>
            <View style={styles.segmentHeader}>
              <Text style={styles.segmentTitle}>Segmen {idx + 1}</Text>
              <View style={styles.segmentActions}>
                <Pressable style={styles.smallBtn} onPress={() => handleSplitSegment(idx)}>
                  <Text style={styles.smallBtnText}>✂ Pisah</Text>
                </Pressable>
                {idx > 0 ? (
                  <Pressable style={styles.smallBtn} onPress={() => handleMergeWithPrevious(idx)}>
                    <Text style={styles.smallBtnText}>↑ Gabung</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>

            <TextInput
              multiline
              style={[styles.arabicInput, getArabicTextStyle(24)]}
              value={seg.arabic_text}
              onChangeText={(text) => {
                const updated = [...segments];
                updated[idx] = { ...seg, arabic_text: text };
                setSegments(updated);
              }}
            />

            <TextInput
              multiline
              placeholder="Arti / terjemahan..."
              style={styles.translationInput}
              value={seg.translation_text}
              onChangeText={(text) => {
                const updated = [...segments];
                updated[idx] = { ...seg, translation_text: text };
                setSegments(updated);
              }}
            />
          </View>
        ))}

        {error ? <Text style={styles.errorText}>{error}</Text> : null}
      </ScrollView>

      <View style={styles.footer}>
        <Pressable style={styles.saveBtn} onPress={handleSaveAndGenerateAudio} disabled={saving}>
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.saveBtnText}>Simpan & Buat Audio Segmen ▶</Text>
          )}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgCanvas },
  stickyImagePanel: { height: '28%', backgroundColor: '#111815', borderBottomWidth: 1, borderColor: COLORS.border },
  sourceImage: { width: '100%', height: '100%' },
  editorScroll: { flex: 1 },
  editorContent: { padding: 16, gap: 12 },
  warningBanner: { backgroundColor: COLORS.stateWarningBg, padding: 10, borderRadius: 8 },
  warningText: { ...UI_TEXT_BASE, color: COLORS.stateWarning, fontSize: 13, fontWeight: '600' },
  fieldLabel: { ...UI_TEXT_BASE, fontSize: 13, fontWeight: '600', color: COLORS.textMuted },
  titleInput: {
    ...UI_TEXT_BASE,
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
  },
  segmentCard: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  segmentHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  segmentTitle: { ...UI_TEXT_BASE, fontWeight: '700', color: COLORS.brandPrimary },
  segmentActions: { flexDirection: 'row', gap: 8 },
  smallBtn: { backgroundColor: COLORS.brandSoft, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  smallBtnText: { ...UI_TEXT_BASE, fontSize: 12, color: COLORS.brandPrimary, fontWeight: '600' },
  arabicInput: {
    backgroundColor: COLORS.bgCanvas,
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  translationInput: {
    ...UI_TEXT_BASE,
    fontSize: 14,
    backgroundColor: COLORS.bgCanvas,
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  errorText: { ...UI_TEXT_BASE, color: COLORS.stateWarning, textAlign: 'center' },
  footer: { padding: 16, backgroundColor: COLORS.bgSurface, borderTopWidth: 1, borderColor: COLORS.border },
  saveBtn: { backgroundColor: COLORS.brandPrimary, paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
  saveBtnText: { ...UI_TEXT_BASE, color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
});
