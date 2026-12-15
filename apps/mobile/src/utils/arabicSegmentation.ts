const COMBINING_MARK_REGEX = /\p{Mn}/u;
const TATWEEL = '\u0640';
const ZWJ = '\u200D';
const ZWNJ = '\u200C';

function isTrailingMark(char: string): boolean {
  return (
    COMBINING_MARK_REGEX.test(char) ||
    char === TATWEEL ||
    char === ZWJ ||
    char === ZWNJ
  );
}

/**
 * Advances a character index past any trailing Arabic harakat (Unicode Mn),
 * tatweel, or ZWJ/ZWNJ so a split never detaches diacritics from their base letter.
 */
export function snapIndexHarakatSafe(text: string, rawIndex: number): number {
  let idx = Math.max(0, Math.min(rawIndex, text.length));
  while (idx < text.length && isTrailingMark(text[idx])) {
    idx += 1;
  }
  return idx;
}

export function splitArabicHarakatSafe(text: string, rawIndex: number): [string, string] {
  const safeIdx = snapIndexHarakatSafe(text, rawIndex);
  const left = text.slice(0, safeIdx).trim();
  const right = text.slice(safeIdx).trim();
  return [left, right];
}

/**
 * Splits Arabic text into breath-sized segments at spaces or waqaf/punctuation,
 * preserving all harakat on their base letters.
 */
export function autoSegmentByBreath(text: string, maxCharsPerSegment = 48): string[] {
  const normalized = text.trim().replace(/\s+/g, ' ');
  if (!normalized) return [];

  const words = normalized.split(' ');
  const segments: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > maxCharsPerSegment && current) {
      segments.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) {
    segments.push(current);
  }
  return segments;
}
