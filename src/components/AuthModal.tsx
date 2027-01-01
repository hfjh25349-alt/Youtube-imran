import React, { useState } from 'react';
import { X, Camera, LogIn, UserPlus } from 'lucide-react';
import { UserChannel } from '../types';
import {
  cloudSignInWithEmail,
  cloudSignInWithGoogle,
  cloudSignUpWithEmail,
  loadCloudUserById,
} from '../lib/cloudDb';
import { findLocalUserByEmail } from '../lib/localDb';
import { fileToDataUrl, hashPassword } from '../lib/format';
import { Avatar } from './Avatar';

interface AuthModalProps {
  users: UserChannel[];
  initialReason?: string;
  onClose: () => void;
  onAuthenticated: (user: UserChannel, isNew: boolean) => void;
}

const AVATAR_COLORS = ['#DC2626', '#0F766E', '#B45309', '#4338CA', '#BE185D', '#1D4ED8'];
const BANNER_GRADIENTS = [
  'from-neutral-900 via-red-950 to-neutral-900',
  'from-teal-950 via-slate-900 to-neutral-950',
  'from-indigo-950 via-slate-900 to-neutral-900',
  'from-amber-950 via-stone-900 to-neutral-950',
];

export const AuthModal: React.FC<AuthModalProps> = ({
  users,
  initialReason,
  onClose,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<'login' | 'signup'>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handlePhotoPick = async (file: File | null) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('कृपया 2MB से छोटी प्रोफ़ाइल फोटो चुनें।');
      return;
    }
    try {
      const dataUrl = await fileToDataUrl(file);
      setAvatarUrl(dataUrl);
      setError('');
    } catch {
      setError('फोटो पढ़ने में समस्या आई।');
    }
  };

  const makeHandle = (displayName: string) => {
    const baseHandle = displayName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 14);
    return `@${baseHandle || 'creator'}${Math.floor(10 + Math.random() * 89)}`;
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setBusy(true);
    try {
      const fbUser = await cloudSignInWithGoogle();
      const existing =
        (await loadCloudUserById(fbUser.uid).catch(() => null)) ||
        users.find((u) => u.id === fbUser.uid) ||
        (fbUser.email ? await findLocalUserByEmail(fbUser.email) : undefined);

      if (existing) {
        onAuthenticated(existing, false);
        onClose();
        return;
      }

      const displayName = fbUser.displayName || fbUser.email?.split('@')[0] || 'Creator';
      const newUser: UserChannel = {
        id: fbUser.uid,
        name: displayName,
        handle: makeHandle(displayName),
        email: (fbUser.email || '').toLowerCase(),
        passwordHash: '',
        bio: `${displayName} के आधिकारिक YouTube Imran चैनल में आपका स्वागत है!`,
        avatarUrl: fbUser.photoURL || '',
        avatarColor: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
        bannerGradient: BANNER_GRADIENTS[Math.floor(Math.random() * BANNER_GRADIENTS.length)],
        subscribersCount: 0,
        watchTimeSeconds: 0,
        monetizationStatus: 'not_eligible',
        walletBalance: 0,
        totalEarned: 0,
        isVerified: false,
        createdAt: Date.now(),
      };
      onAuthenticated(newUser, true);
      onClose();
    } catch {
      setError(
        'इस प्रिव्यू लिंक पर Google लॉगिन ब्लॉक हो सकता है। ऊपर ईमेल और पासवर्ड से तुरंत नया अकाउंट बनाएं या लॉगिन करें!'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !password) {
      setError('कृपया ईमेल और पासवर्ड दोनों भरें।');
      return;
    }

    setBusy(true);
    try {
      const hashed = await hashPassword(password);

      if (mode === 'login') {
        // 1. Try Firebase Auth first (best-effort)
        try {
          const fbUser = await cloudSignInWithEmail(normalizedEmail, password);
          const remoteProfile = await loadCloudUserById(fbUser.uid).catch(() => null);
          const localMatch = await findLocalUserByEmail(normalizedEmail);
          const resolved: UserChannel = remoteProfile || localMatch || {
            id: fbUser.uid,
            name: fbUser.displayName || normalizedEmail.split('@')[0] || 'Creator',
            handle: makeHandle(fbUser.displayName || normalizedEmail.split('@')[0] || 'creator'),
            email: normalizedEmail,
            passwordHash: hashed,
            bio: 'मेरे आधिकारिक YouTube Imran चैनल में आपका स्वागत है!',
            avatarUrl: fbUser.photoURL || '',
            avatarColor: AVATAR_COLORS[0],
            bannerGradient: BANNER_GRADIENTS[0],
            subscribersCount: 0,
            watchTimeSeconds: 0,
            monetizationStatus: 'not_eligible',
            walletBalance: 0,
            totalEarned: 0,
            isVerified: false,
            createdAt: Date.now(),
          };
          // Keep passwordHash synced locally for offline/preview logins too
          onAuthenticated({ ...resolved, passwordHash: resolved.passwordHash || hashed }, !remoteProfile && !localMatch);
          onClose();
          return;
        } catch {
          // 2. Fallback automatically to local IndexedDB accounts (zero Firebase block error!)
          const localUser =
            (await findLocalUserByEmail(normalizedEmail)) ||
            users.find((u) => u.email.toLowerCase() === normalizedEmail);

          if (localUser && (!localUser.passwordHash || localUser.passwordHash === hashed)) {
            onAuthenticated(localUser, false);
            onClose();
            return;
          }

          setError('ईमेल या पासवर्ड गलत है, या नया अकाउंट बनाने के लिए "नया अकाउंट" चुनें।');
          return;
        }
      }

      // SIGN UP MODE
      if (!name.trim()) {
        setError('कृपया अपना नाम या चैनल का नाम लिखें।');
        return;
      }
      if (password.length < 6) {
        setError('पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।');
        return;
      }

      const existingLocal =
        (await findLocalUserByEmail(normalizedEmail)) ||
        users.find((u) => u.email.toLowerCase() === normalizedEmail);

      if (existingLocal) {
        setError('यह ईमेल पहले से रजिस्टर्ड है। कृपया लॉगिन करें।');
        return;
      }

      // Try creating account on Firebase Auth first; if blocked/restricted, seamlessly use a local ID
      let uid = `ch_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      try {
        const fbUser = await cloudSignUpWithEmail(normalizedEmail, password);
        uid = fbUser.uid;
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (msg.includes('auth/email-already-in-use')) {
          setError('यह ईमेल पहले से रजिस्टर्ड है। कृपया लॉगिन करें।');
          return;
        }
        // Any other Firebase Auth error (domain blocked, disabled, offline) falls back cleanly to local ID
      }

      const newUser: UserChannel = {
        id: uid,
        name: name.trim(),
        handle: makeHandle(name),
        email: normalizedEmail,
        passwordHash: hashed,
        bio: bio.trim() || `${name.trim()} के आधिकारिक YouTube Imran चैनल में आपका स्वागत है!`,
        avatarUrl,
        avatarColor: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
        bannerGradient: BANNER_GRADIENTS[Math.floor(Math.random() * BANNER_GRADIENTS.length)],
        subscribersCount: 0,
        watchTimeSeconds: 0,
        monetizationStatus: 'not_eligible',
        walletBalance: 0,
        totalEarned: 0,
        isVerified: false,
        createdAt: Date.now(),
      };

      onAuthenticated(newUser, true);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[92vh] bg-white dark:bg-neutral-900 rounded-t-3xl sm:rounded-2xl shadow-2xl border border-neutral-200 dark:border-neutral-800 flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-200 dark:border-neutral-800">
          <div>
            <h2 className="text-lg font-bold text-neutral-950 dark:text-white">
              {mode === 'login' ? 'YouTube Imran में लॉगिन करें' : 'नया चैनल अकाउंट बनाएं'}
            </h2>
            {initialReason && (
              <p className="text-xs text-red-600 dark:text-red-400 mt-0.5">{initialReason}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-center cursor-pointer"
            aria-label="Close auth modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Segmented Mode Switch */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-800">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`h-9 rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-white dark:bg-neutral-950 text-neutral-950 dark:text-white shadow-sm'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              <LogIn className="w-4 h-4" />
              <span>लॉगिन (Login)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError('');
              }}
              className={`h-9 rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                mode === 'signup'
                  ? 'bg-white dark:bg-neutral-950 text-neutral-950 dark:text-white shadow-sm'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              <span>नया अकाउंट (Sign Up)</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'signup' && (
              <>
                <div className="flex items-center gap-3.5 pb-1">
                  <Avatar name={name || 'New'} src={avatarUrl} color="#DC2626" size="lg" />
                  <label className="h-9 px-3.5 rounded-lg border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center gap-2 text-xs font-semibold text-neutral-800 dark:text-neutral-200 cursor-pointer">
                    <Camera className="w-4 h-4" />
                    <span>{avatarUrl ? 'फोटो बदलें' : 'प्रोफ़ाइल फोटो लगाएं'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handlePhotoPick(e.target.files?.[0] || null)}
                    />
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    नाम / चैनल का नाम *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="जैसे: राहुल क्रिएशंस"
                    className="w-full h-10 px-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 text-sm focus:outline-none focus:border-red-600"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                ईमेल (Email) *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@email.com"
                className="w-full h-10 px-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 text-sm focus:outline-none focus:border-red-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                पासवर्ड (Password) *
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="कम से कम 6 अक्षर"
                className="w-full h-10 px-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 text-sm focus:outline-none focus:border-red-600"
              />
            </div>

            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  चैनल के बारे में (Bio — वैकल्पिक)
                </label>
                <input
                  type="text"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="मैं टेक / म्यूज़िक / व्लॉग वीडियो बनाता हूँ..."
                  className="w-full h-10 px-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 text-sm focus:outline-none focus:border-red-600"
                />
              </div>
            )}

            {error && (
              <p className="text-xs font-semibold text-red-600 dark:text-red-400">{error}</p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full h-10 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {busy
                ? 'प्रोसेस हो रहा है...'
                : mode === 'login'
                ? 'लॉगिन करें'
                : 'मेरा चैनल बनाएं'}
            </button>
          </form>

          {/* Optional Google Sign-In */}
          <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800">
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogleSignIn}
              className="w-full h-10 rounded-xl border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-900 dark:text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              <span>Google से लॉगिन करें</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
