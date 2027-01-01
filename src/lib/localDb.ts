import type {
  Reaction,
  Subscription,
  UserChannel,
  VideoComment,
  VideoItem,
  WalletTransaction,
} from '../types';
import type { DatabaseSnapshot } from './monetization';

const DB_NAME = 'youtube_imran_hybrid_db';
const DB_VERSION = 1;

const STORES = {
  users: 'users',
  videos: 'videos',
  comments: 'comments',
  subscriptions: 'subscriptions',
  reactions: 'reactions',
  transactions: 'transactions',
  media: 'media',
} as const;

export const LOCAL_SESSION_KEY = 'yt_imran_active_user';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORES.users)) {
        db.createObjectStore(STORES.users, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.videos)) {
        db.createObjectStore(STORES.videos, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.comments)) {
        db.createObjectStore(STORES.comments, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.subscriptions)) {
        db.createObjectStore(STORES.subscriptions, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.reactions)) {
        db.createObjectStore(STORES.reactions, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.transactions)) {
        db.createObjectStore(STORES.transactions, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.media)) {
        db.createObjectStore(STORES.media);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return dbPromise;
}

function getAll<T>(storeName: string): Promise<T[]> {
  return openDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readonly');
        const req = tx.objectStore(storeName).getAll();
        req.onsuccess = () => resolve(req.result as T[]);
        req.onerror = () => reject(req.error);
      })
  );
}

function getByKey<T>(storeName: string, key: IDBValidKey): Promise<T | undefined> {
  return openDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readonly');
        const req = tx.objectStore(storeName).get(key);
        req.onsuccess = () => resolve(req.result as T | undefined);
        req.onerror = () => reject(req.error);
      })
  );
}

function putItem<T>(storeName: string, value: T, key?: IDBValidKey): Promise<void> {
  return openDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        if (key !== undefined) {
          store.put(value, key);
        } else {
          store.put(value);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      })
  );
}

function deleteItem(storeName: string, key: IDBValidKey): Promise<void> {
  return openDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      })
  );
}

export async function loadLocalSnapshot(): Promise<DatabaseSnapshot> {
  const [users, videos, comments, subscriptions, reactions, transactions] = await Promise.all([
    getAll<UserChannel>(STORES.users),
    getAll<VideoItem>(STORES.videos),
    getAll<VideoComment>(STORES.comments),
    getAll<Subscription>(STORES.subscriptions),
    getAll<Reaction>(STORES.reactions),
    getAll<WalletTransaction>(STORES.transactions),
  ]);

  return {
    users,
    videos: videos.sort((a, b) => b.createdAt - a.createdAt),
    comments: comments.sort((a, b) => b.createdAt - a.createdAt),
    subscriptions,
    reactions,
    transactions: transactions.sort((a, b) => b.createdAt - a.createdAt),
  };
}

export function getSavedLocalSessionUserId(): string | null {
  try {
    return localStorage.getItem(LOCAL_SESSION_KEY);
  } catch {
    return null;
  }
}

export function setSavedLocalSessionUserId(userId: string | null): void {
  try {
    if (userId) {
      localStorage.setItem(LOCAL_SESSION_KEY, userId);
    } else {
      localStorage.removeItem(LOCAL_SESSION_KEY);
    }
  } catch {
    // ignore storage quota errors
  }
}

export async function saveLocalUser(user: UserChannel): Promise<void> {
  await putItem(STORES.users, user);
}

export async function findLocalUserByEmail(email: string): Promise<UserChannel | undefined> {
  const all = await getAll<UserChannel>(STORES.users);
  const normalized = email.trim().toLowerCase();
  return all.find((u) => u.email.toLowerCase() === normalized);
}

export async function saveLocalVideo(video: VideoItem): Promise<void> {
  await putItem(STORES.videos, video);
}

export async function removeLocalVideo(videoId: string): Promise<void> {
  await Promise.all([
    deleteItem(STORES.videos, videoId),
    deleteItem(STORES.media, `vid_${videoId}`),
    deleteItem(STORES.media, `thumb_${videoId}`),
  ]);
}

export async function saveMediaBlob(key: string, blob: Blob): Promise<void> {
  await putItem(STORES.media, blob, key);
}

export async function getMediaBlob(key: string): Promise<Blob | undefined> {
  return getByKey<Blob>(STORES.media, key);
}

export async function saveLocalComment(comment: VideoComment): Promise<void> {
  await putItem(STORES.comments, comment);
}

export async function removeLocalComment(commentId: string): Promise<void> {
  await deleteItem(STORES.comments, commentId);
}

export async function saveLocalSubscription(sub: Subscription): Promise<void> {
  await putItem(STORES.subscriptions, sub);
}

export async function removeLocalSubscription(id: string): Promise<void> {
  await deleteItem(STORES.subscriptions, id);
}

export async function saveLocalReaction(reaction: Reaction): Promise<void> {
  await putItem(STORES.reactions, reaction);
}

export async function removeLocalReaction(id: string): Promise<void> {
  await deleteItem(STORES.reactions, id);
}

export async function saveLocalTransaction(tx: WalletTransaction): Promise<void> {
  await putItem(STORES.transactions, tx);
}
