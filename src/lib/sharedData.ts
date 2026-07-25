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
  updatedAt?: string;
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
  updatedAt?: string;
}

export interface SharedAppData {
  players: SharedPlayer[];
  matches: SharedMatch[];
  deletedPlayerIds?: string[];
  deletedMatchIds?: string[];
}

const DOC_PATH = 'appData/shared';

export const defaultPlayers: SharedPlayer[] = [];
export const defaultMatches: SharedMatch[] = [];

const sanitizePlayer = (player: Partial<SharedPlayer>): SharedPlayer => {
  const sanitized: SharedPlayer = {
    id: String(player.id ?? ''),
    name: String(player.name ?? ''),
    rating: Number(player.rating ?? 0),
    wins: Number(player.wins ?? 0),
    losses: Number(player.losses ?? 0),
  };

  if (player.photoURL) sanitized.photoURL = player.photoURL;
  if (player.status) sanitized.status = player.status;
  if (player.updatedAt) sanitized.updatedAt = player.updatedAt;

  return sanitized;
};

const sanitizeMatch = (match: Partial<SharedMatch>): SharedMatch => {
  const sanitized: SharedMatch = {
    id: String(match.id ?? ''),
    player1: String(match.player1 ?? ''),
    player2: String(match.player2 ?? ''),
    date: String(match.date ?? ''),
    status: (match.status as SharedMatch['status']) ?? 'in-progress',
  };

  if (match.score) sanitized.score = match.score;
  if (match.winner) sanitized.winner = match.winner;
  if (match.venue) sanitized.venue = match.venue;
  if (match.updatedAt) sanitized.updatedAt = match.updatedAt;

  return sanitized;
};

const normalizePlayers = (value: unknown): SharedPlayer[] => {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object' && 'id' in item))
    .map((item) => sanitizePlayer(item as Partial<SharedPlayer>));
};

const normalizeMatches = (value: unknown): SharedMatch[] => {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object' && 'id' in item))
    .map((item) => sanitizeMatch(item as Partial<SharedMatch>));
};

const normalizeStringArray = (value: unknown): string[] => {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string').filter(Boolean);
};

const normalizeSharedAppData = (value: Partial<SharedAppData> | undefined): SharedAppData => ({
  players: normalizePlayers(value?.players),
  matches: normalizeMatches(value?.matches),
  deletedPlayerIds: normalizeStringArray(value?.deletedPlayerIds),
  deletedMatchIds: normalizeStringArray(value?.deletedMatchIds),
});

export const createDefaultSharedAppData = (): SharedAppData => ({
  players: defaultPlayers,
  matches: defaultMatches,
});

const mergeSharedAppData = (remote: SharedAppData, local: SharedAppData): SharedAppData => {
  const deletedPlayerIds = Array.from(new Set([...(remote.deletedPlayerIds ?? []), ...(local.deletedPlayerIds ?? [])]));
  const deletedMatchIds = Array.from(new Set([...(remote.deletedMatchIds ?? []), ...(local.deletedMatchIds ?? [])]));

  const mergedPlayers = [...remote.players, ...local.players]
    .filter((player, index, all) => all.findIndex((candidate) => candidate.id === player.id) === index)
    .filter((player) => !deletedPlayerIds.includes(player.id))
    .map((player) => {
      const remotePlayer = remote.players.find((candidate) => candidate.id === player.id);
      const localPlayer = local.players.find((candidate) => candidate.id === player.id);
      if (!remotePlayer || !localPlayer) {
        return player;
      }

      const remoteTimestamp = remotePlayer.updatedAt ?? '';
      const localTimestamp = localPlayer.updatedAt ?? '';
      return localTimestamp >= remoteTimestamp ? localPlayer : remotePlayer;
    });

  const mergedMatches = [...remote.matches, ...local.matches]
    .filter((match, index, all) => all.findIndex((candidate) => candidate.id === match.id) === index)
    .filter((match) => !deletedMatchIds.includes(match.id))
    .map((match) => {
      const remoteMatch = remote.matches.find((candidate) => candidate.id === match.id);
      const localMatch = local.matches.find((candidate) => candidate.id === match.id);
      if (!remoteMatch || !localMatch) {
        return match;
      }

      const remoteTimestamp = remoteMatch.updatedAt ?? '';
      const localTimestamp = localMatch.updatedAt ?? '';
      return localTimestamp >= remoteTimestamp ? localMatch : remoteMatch;
    });

  return {
    players: mergedPlayers,
    matches: mergedMatches,
    deletedPlayerIds,
    deletedMatchIds,
  };
};

const stampSharedAppData = (data: SharedAppData, timestamp: string): SharedAppData => ({
  players: data.players.map((player) => sanitizePlayer({ ...player, updatedAt: player.updatedAt ?? timestamp })),
  matches: data.matches.map((match) => sanitizeMatch({ ...match, updatedAt: match.updatedAt ?? timestamp })),
  deletedPlayerIds: data.deletedPlayerIds ?? [],
  deletedMatchIds: data.deletedMatchIds ?? [],
});

const sanitizeForFirestore = <T>(value: T): T => {
  if (value === null || value === undefined) {
    return undefined as T;
  }

  if (Array.isArray(value)) {
    return value
      .map((item) => sanitizeForFirestore(item))
      .filter((item) => item !== undefined) as unknown as T;
  }

  if (typeof value === 'object') {
    const output: Record<string, unknown> = {};
    Object.entries(value as Record<string, unknown>).forEach(([key, child]) => {
      const cleaned = sanitizeForFirestore(child);
      if (cleaned !== undefined) {
        output[key] = cleaned;
      }
    });
    return output as T;
  }

  return value;
};

const refreshSharedAppDataFromFirestore = async (): Promise<SharedAppData> => {
  try {
    const snapshot = await getDoc(doc(db, DOC_PATH));
    if (snapshot.exists()) {
      return normalizeSharedAppData(snapshot.data() as Partial<SharedAppData> | undefined);
    }
  } catch (error) {
    console.warn('Unable to load shared app data from Firestore', error);
  }

  return createDefaultSharedAppData();
};

export const loadSharedAppData = async (): Promise<SharedAppData> => {
  return refreshSharedAppDataFromFirestore();
};

export const saveSharedAppData = async (data: SharedAppData, options?: { deletedPlayerIds?: string[]; deletedMatchIds?: string[] }): Promise<SharedAppData> => {
  const timestamp = new Date().toISOString();
  const stampedLocalData = stampSharedAppData(
    {
      ...data,
      deletedPlayerIds: options?.deletedPlayerIds ?? data.deletedPlayerIds ?? [],
      deletedMatchIds: options?.deletedMatchIds ?? data.deletedMatchIds ?? [],
    },
    timestamp
  );

  try {
    const ref = doc(db, DOC_PATH);
    const latestSnapshot = await getDoc(ref);
    const latestData = latestSnapshot.exists()
      ? normalizeSharedAppData(latestSnapshot.data() as Partial<SharedAppData> | undefined)
      : createDefaultSharedAppData();

    const mergedData = mergeSharedAppData(latestData, stampedLocalData);
    const payload = sanitizeForFirestore({
      players: mergedData.players,
      matches: mergedData.matches,
      updatedAt: timestamp,
    });

    await setDoc(ref, payload, { merge: true });
    return mergedData;
  } catch (error) {
    console.error('Unable to save shared app data to Firestore', error);
    throw error;
  }
};

export const subscribeToSharedAppData = (onNext: (data: SharedAppData) => void) => {
  return onSnapshot(
    doc(db, DOC_PATH),
    (snapshot) => {
      const next = snapshot.exists()
        ? normalizeSharedAppData(snapshot.data() as Partial<SharedAppData> | undefined)
        : createDefaultSharedAppData();
      onNext(next);
    },
    (error) => {
      console.warn('Unable to subscribe to shared app data', error);
      onNext(createDefaultSharedAppData());
    }
  );
};
