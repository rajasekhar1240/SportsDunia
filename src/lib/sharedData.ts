import { doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export interface SharedPlayer {
  id: string;
  name: string;
  rating: number;
  wins: number;
  losses: number;
  photoURL?: string;
  status?: 'active' | 'inactive';
}

export interface SharedMatch {
  id: string;
  player1: string;
  player2: string;
  score?: string;
  winner?: string;
  date: string;
  venue?: string;
  status: 'in-progress' | 'completed';
}

export interface SharedAppData {
  players: SharedPlayer[];
  matches: SharedMatch[];
}

const DOC_PATH = 'appData/shared';
const STORAGE_KEY = 'sd_shared_app_data_v2';

const clearLegacyStorage = () => {
  try {
    ['sd_players', 'sd_matches', 'sd_shared_app_data'].forEach((key) => localStorage.removeItem(key));
  } catch (error) {
    console.warn('Unable to clear stale local data', error);
  }
};

const readStoredAppData = (): SharedAppData | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SharedAppData> | undefined;
    return {
      players: normalizePlayers(parsed?.players),
      matches: normalizeMatches(parsed?.matches),
    };
  } catch (error) {
    console.warn('Unable to read cached shared app data', error);
    return null;
  }
};

const writeStoredAppData = (data: SharedAppData) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.warn('Unable to cache shared app data', error);
  }
};

export const defaultPlayers: SharedPlayer[] = [
  { id: '1', name: 'Rajesh Kumar', rating: 1850, wins: 15, losses: 5, status: 'active' },
  { id: '2', name: 'Priya Singh', rating: 1780, wins: 12, losses: 8, status: 'active' },
  { id: '3', name: 'Amit Patel', rating: 1920, wins: 18, losses: 3, status: 'active' },
  { id: '4', name: 'Neha Gupta', rating: 1650, wins: 8, losses: 12, status: 'active' },
];

export const defaultMatches: SharedMatch[] = [
  {
    id: '1',
    player1: 'Rajesh Kumar',
    player2: 'Priya Singh',
    winner: 'Rajesh Kumar',
    date: '2026-06-28',
    venue: 'Badminton Court A',
    status: 'completed',
  },
  {
    id: '2',
    player1: 'Amit Patel',
    player2: 'Neha Gupta',
    date: '2026-06-29',
    venue: 'Badminton Court B',
    status: 'in-progress',
  },
];

export const createDefaultSharedAppData = (): SharedAppData => ({
  players: defaultPlayers,
  matches: defaultMatches,
});

const normalizePlayers = (value: unknown): SharedPlayer[] => {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is SharedPlayer => Boolean(item && typeof item === 'object' && 'id' in item));
};

const normalizeMatches = (value: unknown): SharedMatch[] => {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is SharedMatch => Boolean(item && typeof item === 'object' && 'id' in item));
};

const refreshSharedAppDataFromFirestore = async (): Promise<SharedAppData | null> => {
  if (typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean' && !navigator.onLine) {
    return null;
  }

  try {
    const snapshot = await getDoc(doc(db, DOC_PATH));
    if (snapshot.exists()) {
      const data = snapshot.data() as Partial<SharedAppData> | undefined;
      const next = {
        players: normalizePlayers(data?.players),
        matches: normalizeMatches(data?.matches),
      };
      if (next.players.length > 0 || next.matches.length > 0) {
        writeStoredAppData(next);
        return next;
      }
    }
  } catch (error) {
    console.warn('Unable to load shared app data from Firestore', error);
  }

  return null;
};

export const loadSharedAppData = async (): Promise<SharedAppData> => {
  clearLegacyStorage();

  const cached = readStoredAppData();
  if (cached) {
    void refreshSharedAppDataFromFirestore().catch((error) => {
      console.warn('Background refresh failed', error);
    });
    return cached;
  }

  const fresh = await refreshSharedAppDataFromFirestore();
  if (fresh) {
    return fresh;
  }

  const defaults = createDefaultSharedAppData();
  writeStoredAppData(defaults);
  return defaults;
};

export const saveSharedAppData = async (data: SharedAppData): Promise<SharedAppData> => {
  const payload = {
    players: data.players,
    matches: data.matches,
    updatedAt: new Date().toISOString(),
  };

  writeStoredAppData(data);

  try {
    const ref = doc(db, DOC_PATH);
    await setDoc(ref, payload, { merge: false });
    return data;
  } catch (error) {
    console.warn('Unable to save shared app data to Firestore', error);
    return data;
  }
};

export const subscribeToSharedAppData = (onNext: (data: SharedAppData) => void) => {
  return onSnapshot(doc(db, DOC_PATH), (snapshot) => {
    if (snapshot.exists()) {
      const data = snapshot.data() as Partial<SharedAppData> | undefined;
      const next = {
        players: normalizePlayers(data?.players),
        matches: normalizeMatches(data?.matches),
      };
      writeStoredAppData(next);
      onNext(next);
      return;
    }

    const cached = readStoredAppData();
    onNext(cached ?? createDefaultSharedAppData());
  });
};
