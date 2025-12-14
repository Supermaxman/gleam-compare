import Dexie, { type EntityTable } from 'dexie';
import type { ComparisonSession, GenerationResult } from '../types';

// Database schema
interface HistoryDB extends Dexie {
  sessions: EntityTable<ComparisonSession, 'id'>;
  images: EntityTable<StoredImage, 'id'>;
}

interface StoredImage {
  id: string;
  sessionId: string;
  resultId: string;
  imageData: Blob;
  timestamp: number;
}

// Initialize database
const db = new Dexie('gleam-compare-history') as HistoryDB;

db.version(1).stores({
  sessions: 'id, timestamp, mode',
  images: 'id, sessionId, resultId, timestamp',
});

// Session operations
export async function saveSession(session: ComparisonSession): Promise<void> {
  // Save the session without image data first
  const sessionToStore = {
    ...session,
    results: session.results.map(r => ({
      ...r,
      imageBase64: undefined, // Don't store base64 in the session
    })),
  };
  
  await db.sessions.put(sessionToStore);
  
  // Save images separately as blobs
  for (const result of session.results) {
    if (result.imageBase64) {
      const blob = base64ToBlob(result.imageBase64);
      await db.images.put({
        id: `${session.id}-${result.id}`,
        sessionId: session.id,
        resultId: result.id,
        imageData: blob,
        timestamp: Date.now(),
      });
    }
  }
}

export async function getSession(id: string): Promise<ComparisonSession | undefined> {
  const session = await db.sessions.get(id);
  if (!session) return undefined;
  
  // Load images for this session
  const images = await db.images.where('sessionId').equals(id).toArray();
  const imageMap = new Map(images.map(img => [img.resultId, img]));
  
  // Reconstruct results with image data
  const results: GenerationResult[] = [];
  for (const result of session.results) {
    const storedImage = imageMap.get(result.id);
    if (storedImage) {
      const base64 = await blobToBase64(storedImage.imageData);
      results.push({ ...result, imageBase64: base64 });
    } else {
      results.push(result);
    }
  }
  
  return { ...session, results };
}

export async function getAllSessions(): Promise<ComparisonSession[]> {
  const sessions = await db.sessions.orderBy('timestamp').reverse().toArray();
  return sessions;
}

export async function getRecentSessions(limit: number = 20): Promise<ComparisonSession[]> {
  const sessions = await db.sessions
    .orderBy('timestamp')
    .reverse()
    .limit(limit)
    .toArray();
  return sessions;
}

export async function deleteSession(id: string): Promise<void> {
  await db.images.where('sessionId').equals(id).delete();
  await db.sessions.delete(id);
}

export async function clearAllHistory(): Promise<void> {
  await db.images.clear();
  await db.sessions.clear();
}

export async function getHistoryStats(): Promise<{
  totalSessions: number;
  totalImages: number;
  oldestSession: number | null;
}> {
  const totalSessions = await db.sessions.count();
  const totalImages = await db.images.count();
  const oldest = await db.sessions.orderBy('timestamp').first();
  
  return {
    totalSessions,
    totalImages,
    oldestSession: oldest?.timestamp || null,
  };
}

// Helper functions
function base64ToBlob(base64: string): Blob {
  const base64Data = base64.replace(/^data:image\/\w+;base64,/, '');
  const byteCharacters = atob(base64Data);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);
  return new Blob([byteArray], { type: 'image/png' });
}

async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export { db };
