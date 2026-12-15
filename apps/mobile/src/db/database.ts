import * as SQLite from 'expo-sqlite';

export interface PrayerRow {
  id: string;
  title: string;
  source_image_uri: string | null;
  full_arabic_text: string;
  full_transliteration: string;
  full_translation: string;
  ocr_engine: string;
  created_at: number;
  updated_at: number;
}

export interface PrayerSegmentRow {
  id: string;
  prayer_id: string;
  order_index: number;
  arabic_text: string;
  translation_text: string;
  tts_language: string;
  tts_voice_id: string;
  audio_file_uri: string;
  duration_ms: number;
  default_repeat_count: number;
  is_memorized: number;
}

export interface MemorizationLogRow {
  id: string;
  prayer_id: string;
  segment_id: string;
  completed_loops: number;
  playback_rate: number;
  practiced_at: number;
}

let dbInstance: SQLite.SQLiteDatabase | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) return dbInstance;
  dbInstance = await SQLite.openDatabaseAsync('doa_memorizer.db');
  await dbInstance.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS prayers (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      source_image_uri TEXT,
      full_arabic_text TEXT NOT NULL,
      full_transliteration TEXT NOT NULL DEFAULT '',
      full_translation TEXT NOT NULL DEFAULT '',
      ocr_engine TEXT NOT NULL DEFAULT 'gemini-2.5-flash',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS prayer_segments (
      id TEXT PRIMARY KEY NOT NULL,
      prayer_id TEXT NOT NULL,
      order_index INTEGER NOT NULL,
      arabic_text TEXT NOT NULL,
      translation_text TEXT NOT NULL DEFAULT '',
      tts_language TEXT NOT NULL DEFAULT 'ar-XA',
      tts_voice_id TEXT NOT NULL DEFAULT 'ar-XA-Wavenet-B',
      audio_file_uri TEXT NOT NULL DEFAULT '',
      duration_ms INTEGER NOT NULL DEFAULT 0,
      default_repeat_count INTEGER NOT NULL DEFAULT 5,
      is_memorized INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (prayer_id) REFERENCES prayers(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS memorization_logs (
      id TEXT PRIMARY KEY NOT NULL,
      prayer_id TEXT NOT NULL,
      segment_id TEXT NOT NULL,
      completed_loops INTEGER NOT NULL DEFAULT 1,
      playback_rate REAL NOT NULL DEFAULT 1.0,
      practiced_at INTEGER NOT NULL,
      FOREIGN KEY (prayer_id) REFERENCES prayers(id) ON DELETE CASCADE,
      FOREIGN KEY (segment_id) REFERENCES prayer_segments(id) ON DELETE CASCADE
    );
  `);
  return dbInstance;
}

export async function listPrayersWithProgress(): Promise<
  Array<PrayerRow & { total_segments: number; memorized_segments: number }>
> {
  const db = await getDatabase();
  return db.getAllAsync(`
    SELECT p.*,
      COUNT(s.id) AS total_segments,
      COALESCE(SUM(CASE WHEN s.is_memorized = 1 THEN 1 ELSE 0 END), 0) AS memorized_segments
    FROM prayers p
    LEFT JOIN prayer_segments s ON s.prayer_id = p.id
    GROUP BY p.id
    ORDER BY p.updated_at DESC
  `);
}

export async function getPrayerWithSegments(prayerId: string): Promise<{
  prayer: PrayerRow | null;
  segments: PrayerSegmentRow[];
}> {
  const db = await getDatabase();
  const prayer = await db.getFirstAsync<PrayerRow>('SELECT * FROM prayers WHERE id = ?', [prayerId]);
  const segments = await db.getAllAsync<PrayerSegmentRow>(
    'SELECT * FROM prayer_segments WHERE prayer_id = ? ORDER BY order_index ASC',
    [prayerId],
  );
  return { prayer: prayer ?? null, segments };
}

export async function savePrayerWithSegments(
  prayer: PrayerRow,
  segments: PrayerSegmentRow[],
): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT OR REPLACE INTO prayers
       (id, title, source_image_uri, full_arabic_text, full_transliteration, full_translation, ocr_engine, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        prayer.id,
        prayer.title,
        prayer.source_image_uri,
        prayer.full_arabic_text,
        prayer.full_transliteration,
        prayer.full_translation,
        prayer.ocr_engine,
        prayer.created_at,
        prayer.updated_at,
      ],
    );
    await db.runAsync('DELETE FROM prayer_segments WHERE prayer_id = ?', [prayer.id]);
    for (const seg of segments) {
      await db.runAsync(
        `INSERT INTO prayer_segments
         (id, prayer_id, order_index, arabic_text, translation_text, tts_language, tts_voice_id, audio_file_uri, duration_ms, default_repeat_count, is_memorized)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          seg.id,
          seg.prayer_id,
          seg.order_index,
          seg.arabic_text,
          seg.translation_text,
          seg.tts_language,
          seg.tts_voice_id,
          seg.audio_file_uri,
          seg.duration_ms,
          seg.default_repeat_count,
          seg.is_memorized,
        ],
      );
    }
  });
}

export async function toggleSegmentMemorized(segmentId: string, isMemorized: boolean): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE prayer_segments SET is_memorized = ? WHERE id = ?', [
    isMemorized ? 1 : 0,
    segmentId,
  ]);
}

export async function logMemorizationSession(log: MemorizationLogRow): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO memorization_logs (id, prayer_id, segment_id, completed_loops, playback_rate, practiced_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [log.id, log.prayer_id, log.segment_id, log.completed_loops, log.playback_rate, log.practiced_at],
  );
}
