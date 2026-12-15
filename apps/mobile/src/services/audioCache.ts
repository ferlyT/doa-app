import { Directory, File, Paths } from 'expo-file-system';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:3001';

export interface OcrSegmentSuggestion {
  arabic_text: string;
  translation_text: string;
}

export interface OcrResponse {
  title: string;
  arabic_text: string;
  transliteration: string;
  translation: string;
  suggested_segments: OcrSegmentSuggestion[];
  ocr_engine: string;
}

export async function requestCloudOcr(
  imageBase64: string,
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' = 'image/jpeg',
): Promise<OcrResponse> {
  const res = await fetch(`${API_BASE_URL}/api/ocr`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageBase64, mimeType }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OCR failed (${res.status}): ${errText}`);
  }
  return res.json();
}

export async function downloadSegmentAudio(
  prayerId: string,
  segmentId: string,
  text: string,
  voiceName = 'ar-XA-Wavenet-B',
): Promise<string> {
  const audioDir = new Directory(Paths.document, 'doa-audio', prayerId);
  if (!audioDir.exists) {
    audioDir.create({ intermediates: true });
  }

  const targetFile = new File(audioDir, `${segmentId}.mp3`);
  if (targetFile.exists) {
    return targetFile.uri;
  }

  const res = await fetch(`${API_BASE_URL}/api/tts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text,
      languageCode: 'ar-XA',
      voiceName,
      speakingRate: 1.0,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`TTS failed (${res.status}): ${errText}`);
  }

  const arrayBuffer = await res.arrayBuffer();
  targetFile.write(new Uint8Array(arrayBuffer));
  return targetFile.uri;
}
