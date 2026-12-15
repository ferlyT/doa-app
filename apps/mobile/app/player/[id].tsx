import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, getArabicTextStyle, UI_TEXT_BASE } from '../../src/constants/theme';
import {
  getPrayerWithSegments,
  logMemorizationSession,
  PrayerRow,
  PrayerSegmentRow,
  toggleSegmentMemorized,
} from '../../src/db/database';
import { RepeatTarget, stepLoopState } from '../../src/utils/loopStateMachine';

const REPEAT_OPTIONS: RepeatTarget[] = [1, 3, 5, 10, 'infinite'];
const SPEED_OPTIONS = [0.75, 1.0, 1.25, 1.5];

export default function MemorizationPlayerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [prayer, setPrayer] = useState<PrayerRow | null>(null);
  const [segments, setSegments] = useState<PrayerSegmentRow[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [currentLoop, setCurrentLoop] = useState(1);
  const [repeatTarget, setRepeatTarget] = useState<RepeatTarget>(5);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [speedIndex, setSpeedIndex] = useState(1);
  const handledFinishRef = useRef(false);

  const activeSegment = segments[activeIndex];
  const player = useAudioPlayer(activeSegment?.audio_file_uri || null);
  const status = useAudioPlayerStatus(player);

  useEffect(() => {
    void setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    });
  }, []);

  useEffect(() => {
    if (!id) return;
    getPrayerWithSegments(id).then((res) => {
      setPrayer(res.prayer);
      setSegments(res.segments);
    });
  }, [id]);

  useEffect(() => {
    if (!activeSegment) return;
    player.setActiveForLockScreen(true, {
      title: prayer?.title ?? 'Penghafal Doa',
      artist: `Segmen ${activeIndex + 1}/${segments.length} • Putaran ${currentLoop}`,
    });
  }, [activeSegment, activeIndex, currentLoop, prayer?.title, segments.length, player]);

  useEffect(() => {
    if (!status.didJustFinish || handledFinishRef.current || !activeSegment) return;
    handledFinishRef.current = true;

    const transition = stepLoopState({
      segmentIndex: activeIndex,
      totalSegments: segments.length,
      currentLoop,
      repeatTarget,
      autoAdvance,
    });

    if (transition.action === 'replay_segment') {
      setCurrentLoop(transition.nextState.currentLoop);
      player.seekTo(0);
      player.play();
    } else if (transition.action === 'advance_segment') {
      if (prayer) {
        void logMemorizationSession({
          id: `log-${Date.now()}`,
          prayer_id: prayer.id,
          segment_id: activeSegment.id,
          completed_loops: currentLoop,
          playback_rate: SPEED_OPTIONS[speedIndex],
          practiced_at: Date.now(),
        });
      }
      setActiveIndex(transition.nextState.segmentIndex);
      setCurrentLoop(1);
    }
  }, [status.didJustFinish, activeIndex, segments.length, currentLoop, repeatTarget, autoAdvance, player, activeSegment, prayer, speedIndex]);

  useEffect(() => {
    if (status.playing) {
      handledFinishRef.current = false;
    }
  }, [status.playing]);

  const handleTogglePlay = () => {
    if (status.playing) {
      player.pause();
    } else {
      player.play();
    }
  };

  const handleCycleSpeed = () => {
    const nextIdx = (speedIndex + 1) % SPEED_OPTIONS.length;
    setSpeedIndex(nextIdx);
    player.setPlaybackRate(SPEED_OPTIONS[nextIdx], 'high');
  };

  const handleToggleMemorized = async () => {
    if (!activeSegment) return;
    const nextVal = activeSegment.is_memorized === 0;
    await toggleSegmentMemorized(activeSegment.id, nextVal);
    setSegments((prev) =>
      prev.map((s, i) => (i === activeIndex ? { ...s, is_memorized: nextVal ? 1 : 0 } : s)),
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.segmentStrip}>
        {segments.map((seg, idx) => (
          <Pressable
            key={seg.id}
            style={[styles.chip, idx === activeIndex && styles.chipActive]}
            onPress={() => {
              setActiveIndex(idx);
              setCurrentLoop(1);
            }}
          >
            <Text style={[styles.chipText, idx === activeIndex && styles.chipTextActive]}>
              {idx + 1} {seg.is_memorized ? '✓' : ''}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <View style={styles.activeCard}>
        <Text style={styles.loopMeta}>
          Putaran {currentLoop} dari {repeatTarget === 'infinite' ? '∞' : repeatTarget} • Segmen{' '}
          {activeIndex + 1}/{segments.length}
        </Text>
        <Text style={getArabicTextStyle(30)}>{activeSegment?.arabic_text ?? ''}</Text>
        {activeSegment?.translation_text ? (
          <Text style={styles.translationText}>{activeSegment.translation_text}</Text>
        ) : null}

        <Pressable style={styles.memorizedBtn} onPress={handleToggleMemorized}>
          <Text style={styles.memorizedBtnText}>
            {activeSegment?.is_memorized ? '✓ Sudah Hafal' : 'Tandai Segmen Sudah Hafal'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.controlsPanel}>
        <View style={styles.repeatRow}>
          {REPEAT_OPTIONS.map((opt) => (
            <Pressable
              key={String(opt)}
              style={[styles.optBtn, repeatTarget === opt && styles.optBtnActive]}
              onPress={() => setRepeatTarget(opt)}
            >
              <Text style={[styles.optText, repeatTarget === opt && styles.optTextActive]}>
                {opt === 'infinite' ? '∞' : `${opt}x`}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.transportRow}>
          <Pressable style={styles.speedBtn} onPress={handleCycleSpeed}>
            <Text style={styles.speedText}>{SPEED_OPTIONS[speedIndex]}x</Text>
          </Pressable>
          <Pressable
            style={styles.navBtn}
            onPress={() => {
              if (activeIndex > 0) {
                setActiveIndex(activeIndex - 1);
                setCurrentLoop(1);
              }
            }}
          >
            <Text style={styles.navText}>⏮</Text>
          </Pressable>
          <Pressable style={styles.playBtn} onPress={handleTogglePlay}>
            <Text style={styles.playText}>{status.playing ? '⏸' : '▶'}</Text>
          </Pressable>
          <Pressable
            style={styles.navBtn}
            onPress={() => {
              if (activeIndex + 1 < segments.length) {
                setActiveIndex(activeIndex + 1);
                setCurrentLoop(1);
              }
            }}
          >
            <Text style={styles.navText}>⏭</Text>
          </Pressable>
          <Pressable
            style={styles.speedBtn}
            onPress={() => setAutoAdvance((prev) => !prev)}
          >
            <Text style={styles.speedText}>{autoAdvance ? 'Auto ON' : 'Auto OFF'}</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgCanvas, padding: 16, justifyContent: 'space-between' },
  segmentStrip: { maxHeight: 44, marginBottom: 12 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  chipActive: { backgroundColor: COLORS.brandPrimary, borderColor: COLORS.brandPrimary },
  chipText: { ...UI_TEXT_BASE, fontWeight: '600' },
  chipTextActive: { color: '#FFFFFF' },
  activeCard: {
    flex: 1,
    backgroundColor: COLORS.brandSoft,
    borderRadius: 16,
    padding: 20,
    justifyContent: 'center',
    gap: 16,
    borderWidth: 1,
    borderColor: COLORS.brandPrimary,
  },
  loopMeta: { ...UI_TEXT_BASE, fontSize: 13, fontWeight: '600', color: COLORS.brandPrimary, textAlign: 'center' },
  translationText: { ...UI_TEXT_BASE, fontSize: 15, color: COLORS.textMuted, textAlign: 'center' },
  memorizedBtn: {
    alignSelf: 'center',
    backgroundColor: COLORS.bgSurface,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.brandPrimary,
  },
  memorizedBtnText: { ...UI_TEXT_BASE, color: COLORS.brandPrimary, fontWeight: '600' },
  controlsPanel: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: 16,
    padding: 14,
    marginTop: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  repeatRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  optBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: COLORS.bgCanvas,
    alignItems: 'center',
  },
  optBtnActive: { backgroundColor: COLORS.brandPrimary },
  optText: { ...UI_TEXT_BASE, fontSize: 13, fontWeight: '600' },
  optTextActive: { color: '#FFFFFF' },
  transportRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  speedBtn: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8, backgroundColor: COLORS.bgCanvas },
  speedText: { ...UI_TEXT_BASE, fontSize: 12, fontWeight: '700' },
  navBtn: { padding: 12 },
  navText: { fontSize: 22 },
  playBtn: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.brandPrimary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playText: { color: '#FFFFFF', fontSize: 22 },
});
