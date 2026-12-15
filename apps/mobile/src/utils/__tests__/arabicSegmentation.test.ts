import { describe, expect, it } from 'vitest';
import {
  autoSegmentByBreath,
  snapIndexHarakatSafe,
  splitArabicHarakatSafe,
} from '../arabicSegmentation';

describe('arabicSegmentation', () => {
  it('snaps past trailing harakat so base letter and diacritics stay together', () => {
    const sample = 'بِسْمِ اللَّهِ';
    // Index 1 is the kasra under ب
    const snapped = snapIndexHarakatSafe(sample, 1);
    expect(snapped).toBe(2);
  });

  it('splits Arabic text without detaching harakat', () => {
    const sample = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ';
    const [left, right] = splitArabicHarakatSafe(sample, 6);
    expect(left).toBe('بِسْمِ');
    expect(right).toBe('اللَّهِ الرَّحْمَٰنِ');
  });

  it('auto-segments by breath length without cutting words', () => {
    const sample = 'بِسْمِ اللَّهِ تَوَكَّلْتُ عَلَى اللَّهِ وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ';
    const segments = autoSegmentByBreath(sample, 30);
    expect(segments.length).toBeGreaterThan(1);
    expect(segments.join(' ')).toBe(sample);
  });
});
