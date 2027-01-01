import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from 'firebase/storage';
import type {
  Reaction,
  Subscription,
  UserChannel,
  VideoComment,
  VideoItem,
  WalletTransaction,
} from '../types';
import { auth, db, googleProvider, handleFirestoreError, OperationType, storage } from './firebase';
import type { DatabaseSnapshot } from './monetization';

const COLLECTIONS = {
  users: 'users',
  videos: 'videos',
  comments: 'comments',
  subscriptions: 'subscriptions',
  reactions: 'reactions',
  transactions: 'transactions',
} as const;

export function subscribeAuthState(cb: (user: FirebaseUser | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

export async function cloudSignUpWithEmail(
  email: string,
  password: string
): Promise<FirebaseUser> {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  return cred.user;
}

export async function cloudSignInWithEmail(
  email: string,
  password: string
): Promise<FirebaseUser> {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

export async function cloudSignInWithGoogle(): Promise<FirebaseUser> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function cloudSignOut(): Promise<void> {
  await signOut(auth);
}

export async function uploadFileToStorage(
  storagePath: string,
  file: Blob,
  onProgress?: (percent: number) => void
): Promise<string> {
  const fileRef = ref(storage, storagePath);
  const task = uploadBytesResumable(fileRef, file);

  return new Promise<string>((resolve, reject) => {
    task.on(
      'state_changed',
      (snapshot) => {
        if (onProgress && snapshot.totalBytes > 0) {
          const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          onProgress(pct);
        }
      },
      (err) => reject(err),
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve(url);
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

export async function deleteStorageObjectSafe(urlOrPath: string | undefined): Promise<void> {
  if (!urlOrPath) return;
  if (!urlOrPath.includes('firebasestorage.googleapis.com') && urlOrPath.startsWith('http')) {
    return;
  }
  try {
    await deleteObject(ref(storage, urlOrPath));
  } catch {
    // Ignore missing object errors on cleanup
  }
}

export async function loadCloudUserById(uid: string): Promise<UserChannel | null> {
  const path = `${COLLECTIONS.users}/${uid}`;
  try {
    const snap = await getDoc(doc(db, COLLECTIONS.users, uid));
    return snap.exists() ? (snap.data() as UserChannel) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function loadCloudSnapshot(currentUid?: string | null): Promise<DatabaseSnapshot> {
  const readCollection = async <T>(
    colName: string,
    constraints: Parameters<typeof query>[1][]
  ): Promise<T[]> => {
    try {
      const q = query(collection(db, colName), ...constraints);
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ ...(d.data() as T), id: d.id }));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, colName);
    }
  };

  // Avoid composite index requirement on transactions by sorting client-side
  const [users, videos, comments, subscriptions, reactions, rawTransactions] = await Promise.all([
    readCollection<UserChannel>(COLLECTIONS.users, [limit(100)]),
    readCollection<VideoItem>(COLLECTIONS.videos, [orderBy('createdAt', 'desc'), limit(100)]),
    readCollection<VideoComment>(COLLECTIONS.comments, [orderBy('createdAt', 'desc'), limit(200)]),
    currentUid
      ? readCollection<Subscription>(COLLECTIONS.subscriptions, [
          where('subscriberId', '==', currentUid),
          limit(100),
        ])
      : Promise.resolve([]),
    currentUid
      ? readCollection<Reaction>(COLLECTIONS.reactions, [
          where('userId', '==', currentUid),
          limit(200),
        ])
      : Promise.resolve([]),
    currentUid
      ? readCollection<WalletTransaction>(COLLECTIONS.transactions, [
          where('channelId', '==', currentUid),
          limit(100),
        ])
      : Promise.resolve([]),
  ]);

  return {
    users,
    videos,
    comments,
    subscriptions,
    reactions,
    transactions: rawTransactions.sort((a, b) => b.createdAt - a.createdAt),
  };
}

export async function saveCloudUser(user: UserChannel): Promise<void> {
  const path = `${COLLECTIONS.users}/${user.id}`;
  try {
    const cleanUser: UserChannel = { ...user, passwordHash: '' };
    await setDoc(doc(db, COLLECTIONS.users, user.id), cleanUser, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateCloudUserStats(
  userId: string,
  deltas: {
    subscribersDelta?: number;
    watchTimeDelta?: number;
    walletDelta?: number;
    totalEarnedDelta?: number;
    monetizationStatus?: UserChannel['monetizationStatus'];
    isVerified?: boolean;
    monetizedAt?: number;
  }
): Promise<void> {
  const path = `${COLLECTIONS.users}/${userId}`;
  const payload: Record<string, unknown> = {};
  if (deltas.subscribersDelta) payload.subscribersCount = increment(deltas.subscribersDelta);
  if (deltas.watchTimeDelta) payload.watchTimeSeconds = increment(deltas.watchTimeDelta);
  if (deltas.walletDelta) payload.walletBalance = increment(deltas.walletDelta);
  if (deltas.totalEarnedDelta) payload.totalEarned = increment(deltas.totalEarnedDelta);
  if (deltas.monetizationStatus !== undefined) {
    payload.monetizationStatus = deltas.monetizationStatus;
  }
  if (deltas.isVerified !== undefined) payload.isVerified = deltas.isVerified;
  if (deltas.monetizedAt !== undefined) payload.monetizedAt = deltas.monetizedAt;

  if (Object.keys(payload).length === 0) return;

  try {
    await updateDoc(doc(db, COLLECTIONS.users, userId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveCloudVideo(video: VideoItem): Promise<void> {
  const path = `${COLLECTIONS.videos}/${video.id}`;
  try {
    const clean: VideoItem = {
      ...video,
      hasVideoBlob: false,
      hasThumbnailBlob: false,
    };
    await setDoc(doc(db, COLLECTIONS.videos, video.id), clean, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateCloudVideoCounters(
  videoId: string,
  deltas: {
    viewsDelta?: number;
    likesDelta?: number;
    dislikesDelta?: number;
    watchTimeDelta?: number;
    adRevenueDelta?: number;
  }
): Promise<void> {
  const path = `${COLLECTIONS.videos}/${videoId}`;
  const payload: Record<string, unknown> = {};
  if (deltas.viewsDelta) payload.views = increment(deltas.viewsDelta);
  if (deltas.likesDelta) payload.likes = increment(deltas.likesDelta);
  if (deltas.dislikesDelta) payload.dislikes = increment(deltas.dislikesDelta);
  if (deltas.watchTimeDelta) payload.watchTimeSeconds = increment(deltas.watchTimeDelta);
  if (deltas.adRevenueDelta) payload.adRevenue = increment(deltas.adRevenueDelta);
  if (Object.keys(payload).length === 0) return;

  try {
    await updateDoc(doc(db, COLLECTIONS.videos, videoId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeCloudVideo(video: VideoItem): Promise<void> {
  const path = `${COLLECTIONS.videos}/${video.id}`;
  try {
    await deleteDoc(doc(db, COLLECTIONS.videos, video.id));
    await Promise.all([
      deleteStorageObjectSafe(video.videoUrl),
      deleteStorageObjectSafe(video.thumbnailUrl),
    ]);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCloudComment(comment: VideoComment): Promise<void> {
  const path = `${COLLECTIONS.comments}/${comment.id}`;
  try {
    await setDoc(doc(db, COLLECTIONS.comments, comment.id), comment);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeCloudComment(commentId: string): Promise<void> {
  const path = `${COLLECTIONS.comments}/${commentId}`;
  try {
    await deleteDoc(doc(db, COLLECTIONS.comments, commentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCloudSubscription(sub: Subscription): Promise<void> {
  const path = `${COLLECTIONS.subscriptions}/${sub.id}`;
  try {
    await setDoc(doc(db, COLLECTIONS.subscriptions, sub.id), sub);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeCloudSubscription(subId: string): Promise<void> {
  const path = `${COLLECTIONS.subscriptions}/${subId}`;
  try {
    await deleteDoc(doc(db, COLLECTIONS.subscriptions, subId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCloudReaction(reaction: Reaction): Promise<void> {
  const path = `${COLLECTIONS.reactions}/${reaction.id}`;
  try {
    await setDoc(doc(db, COLLECTIONS.reactions, reaction.id), reaction);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeCloudReaction(reactionId: string): Promise<void> {
  const path = `${COLLECTIONS.reactions}/${reactionId}`;
  try {
    await deleteDoc(doc(db, COLLECTIONS.reactions, reactionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCloudTransaction(tx: WalletTransaction): Promise<void> {
  const path = `${COLLECTIONS.transactions}/${tx.id}`;
  try {
    await setDoc(doc(db, COLLECTIONS.transactions, tx.id), tx);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
