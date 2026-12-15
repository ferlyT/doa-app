import { TextStyle } from 'react-native';

export const COLORS = {
  bgCanvas: '#F8FAF8',
  bgSurface: '#FFFFFF',
  brandPrimary: '#0F6B4E',
  brandSoft: '#E6F4EE',
  accentGold: '#C88A1E',
  textArabic: '#111815',
  textPrimary: '#1A2420',
  textMuted: '#5C6B64',
  stateWarning: '#B45309',
  stateWarningBg: '#FEF3C7',
  border: '#DCE5E0',
} as const;

export const ARABIC_FONT_FAMILY = 'ScheherazadeNew-Regular';

export function getArabicTextStyle(fontSize = 26): TextStyle {
  return {
    fontFamily: ARABIC_FONT_FAMILY,
    fontSize,
    lineHeight: Math.round(fontSize * 1.75),
    letterSpacing: 0,
    writingDirection: 'rtl',
    textAlign: 'right',
    color: COLORS.textArabic,
  };
}

export const UI_TEXT_BASE: TextStyle = {
  includeFontPadding: false,
  writingDirection: 'ltr',
  color: COLORS.textPrimary,
};
