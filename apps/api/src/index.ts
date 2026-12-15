import 'dotenv/config';
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { z } from 'zod';
import { GoogleGenAI, Type } from '@google/genai';
import textToSpeech from '@google-cloud/text-to-speech';

const app = new Hono();
app.use('*', cors());

const ocrRequestSchema = z.object({
  imageBase64: z.string().min(1),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']).default('image/jpeg'),
});

const ttsRequestSchema = z.object({
  text: z.string().min(1).max(2000),
  languageCode: z.string().default('ar-XA'),
  voiceName: z.string().default('ar-XA-Wavenet-B'),
  speakingRate: z.number().min(0.25).max(2.0).default(1.0),
});

app.get('/health', (c) => {
  return c.json({ status: 'ok', service: 'doa-api' });
});

app.post('/api/ocr', async (c) => {
  try {
    const body = await c.req.json();
    const parsed = ocrRequestSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: 'Invalid OCR request', details: parsed.error.flatten() }, 400);
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return c.json({ error: 'GEMINI_API_KEY is not configured on server' }, 500);
    }

    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          role: 'user',
          parts: [
            {
              inlineData: {
                mimeType: parsed.data.mimeType,
                data: parsed.data.imageBase64,
              },
            },
            {
              text: [
                'Ekstrak doa dari gambar ini secara akurat.',
                'Pertahankan seluruh harakat (fatha, damma, kasra, shadda, sukun, tanwin) pada teks Arab.',
                'Jika ada transliterasi Latin atau terjemahan bahasa Indonesia di gambar, ekstrak juga; jika tidak ada, buatkan transliterasi Latin dan terjemahan bahasa Indonesia yang akurat.',
                'Bagi teks Arab menjadi segmen-segmen pendek sesuai panjang napas (suggested_segments).',
              ].join(' '),
            },
          ],
        },
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            arabic_text: { type: Type.STRING },
            transliteration: { type: Type.STRING },
            translation: { type: Type.STRING },
            suggested_segments: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  arabic_text: { type: Type.STRING },
                  translation_text: { type: Type.STRING },
                },
                required: ['arabic_text', 'translation_text'],
              },
            },
          },
          required: ['title', 'arabic_text', 'transliteration', 'translation', 'suggested_segments'],
        },
      },
    });

    const rawText = response.text;
    if (!rawText) {
      return c.json({ error: 'Empty response from Gemini OCR' }, 502);
    }

    const result = JSON.parse(rawText);
    return c.json({ ...result, ocr_engine: 'gemini-2.5-flash' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown OCR error';
    return c.json({ error: message }, 500);
  }
});

app.post('/api/tts', async (c) => {
  try {
    const body = await c.req.json();
    const parsed = ttsRequestSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: 'Invalid TTS request', details: parsed.error.flatten() }, 400);
    }

    const client = new textToSpeech.TextToSpeechClient();
    const [response] = await client.synthesizeSpeech({
      input: { text: parsed.data.text },
      voice: {
        languageCode: parsed.data.languageCode,
        name: parsed.data.voiceName,
      },
      audioConfig: {
        audioEncoding: 'MP3',
        speakingRate: parsed.data.speakingRate,
      },
    });

    if (!response.audioContent) {
      return c.json({ error: 'Empty audioContent from Google Cloud TTS' }, 502);
    }

    const audioBuffer =
      typeof response.audioContent === 'string'
        ? Buffer.from(response.audioContent, 'base64')
        : Buffer.from(response.audioContent);

    return new Response(audioBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown TTS error';
    return c.json({ error: message }, 500);
  }
});

const port = Number(process.env.PORT) || 3001;
serve({ fetch: app.fetch, port }, (info) => {
  console.log(`DOA API proxy listening on http://localhost:${info.port}`);
});
