import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Film, Plus, Search as SearchIcon, User as UserIcon } from 'lucide-react';
import {
  AppView,
  CATEGORIES,
  MONETIZATION_THRESHOLDS,
  Reaction,
  Subscription,
  UserChannel,
  VideoCategory,
  VideoComment,
  VideoItem,
  WalletTransaction,
} from './types';
import { computeMonetizationStatus } from './lib/monetization';
import {
  getSavedLocalSessionUserId,
  loadLocalSnapshot,
  removeLocalComment,
  removeLocalReaction,
  removeLocalSubscription,
  removeLocalVideo,
  saveLocalComment,
  saveLocalReaction,
  saveLocalSubscription,
  saveLocalTransaction,
  saveLocalUser,
  saveLocalVideo,
  setSavedLocalSessionUserId,
} from './lib/localDb';
import {
  cloudSignOut,
  loadCloudSnapshot,
  loadCloudUserById,
  removeCloudComment,
  removeCloudReaction,
  removeCloudSubscription,
  removeCloudVideo,
  saveCloudComment,
  saveCloudReaction,
  saveCloudSubscription,
  saveCloudTransaction,
  saveCloudUser,
  saveCloudVideo,
  subscribeAuthState,
  updateCloudUserStats,
  updateCloudVideoCounters,
} from './lib/cloudDb';
import { formatViews } from './lib/format';
import { Header } from './components/Header';
import { DesktopSidebar, MobileBottomNav } from './components/Navigation';
import { VideoCard } from './components/VideoCard';
import { VideoThumbnail } from './components/VideoThumbnail';
import { WatchPage, PlayerMode } from './components/WatchPage';
import { ShortsView } from './components/ShortsView';
import { UploadModal } from './components/UploadModal';
import { AuthModal } from './components/AuthModal';
import { StudioDashboard } from './components/StudioDashboard';
import { ChannelView } from './components/ChannelView';
import { SubscriptionsView } from './components/SubscriptionsView';
import { Toast, ToastMessage } from './components/Toast';
import { Avatar } from './components/Avatar';

const THEME_KEY = 'yt_imran_theme';

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignore
    }
    return 'dark';
  });

  const [dbReady, setDbReady] = useState(false);
  const [users, setUsers] = useState<UserChannel[]>([]);
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [comments, setComments] = useState<VideoComment[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);

  const [currentUserId, setCurrentUserId] = useState<string | null>(() =>
    getSavedLocalSessionUserId()
  );

  const [activeView, setActiveView] = useState<AppView>('home');
  const [studioTab, setStudioTab] = useState<'overview' | 'earn' | 'settings'>('overview');
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<VideoCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [playerMode, setPlayerMode] = useState<PlayerMode>('closed');
  const [activeShortId, setActiveShortId] = useState<string | null>(null);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [authModalState, setAuthModalState] = useState<{ open: boolean; reason?: string }>({
    open: false,
  });
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (text: string, tone: ToastMessage['tone'] = 'success') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), text, tone });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  };

  // Sync Tailwind v4 dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Load IndexedDB immediately (zero errors), then silently merge online Firestore records
  useEffect(() => {
    let cancelled = false;

    const mergeById = <T extends { id: string }>(local: T[], remote: T[]): T[] => {
      const map = new Map<string, T>();
      for (const item of remote) map.set(item.id, item);
      // Keep local items intact (especially local media Blobs & unsynced offline edits)
      for (const item of local) map.set(item.id, item);
      return Array.from(map.values());
    };

    const mergeVideos = (local: VideoItem[], remote: VideoItem[]): VideoItem[] => {
      const map = new Map<string, VideoItem>();
      for (const rv of remote) map.set(rv.id, rv);
      for (const lv of local) {
        const rv = map.get(lv.id);
        map.set(
          lv.id,
          rv
            ? {
                ...rv,
                hasVideoBlob: lv.hasVideoBlob,
                hasThumbnailBlob: lv.hasThumbnailBlob,
                thumbnailUrl: lv.thumbnailUrl || rv.thumbnailUrl,
                videoUrl: lv.videoUrl || rv.videoUrl,
              }
            : lv
        );
      }
      return Array.from(map.values()).sort((a, b) => b.createdAt - a.createdAt);
    };

    loadLocalSnapshot()
      .then((localSnap) => {
        if (cancelled) return;
        setUsers(localSnap.users);
        setVideos(localSnap.videos);
        setComments(localSnap.comments);
        setSubscriptions(localSnap.subscriptions);
        setReactions(localSnap.reactions);
        setTransactions(localSnap.transactions);
        setDbReady(true);
      })
      .catch(() => {
        if (!cancelled) setDbReady(true);
      });

    const unsub = subscribeAuthState(async (fbUser) => {
      const savedLocalUid = getSavedLocalSessionUserId();
      const activeUid = fbUser?.uid || savedLocalUid || null;
      if (fbUser?.uid && !cancelled) {
        setCurrentUserId(fbUser.uid);
        setSavedLocalSessionUserId(fbUser.uid);
      }

      try {
        const [localSnap, cloudSnap] = await Promise.all([
          loadLocalSnapshot(),
          loadCloudSnapshot(fbUser?.uid || null),
        ]);
        if (cancelled) return;

        let mergedUsers = mergeById(localSnap.users, cloudSnap.users);
        if (fbUser?.uid && !mergedUsers.some((u) => u.id === fbUser.uid)) {
          const profile = await loadCloudUserById(fbUser.uid).catch(() => null);
          if (profile) mergedUsers = mergeById([profile], mergedUsers);
        }

        const mergedVideos = mergeVideos(localSnap.videos, cloudSnap.videos);
        const mergedComments = mergeById(localSnap.comments, cloudSnap.comments).sort(
          (a, b) => b.createdAt - a.createdAt
        );
        const mergedSubs = mergeById(localSnap.subscriptions, cloudSnap.subscriptions);
        const mergedReactions = mergeById(localSnap.reactions, cloudSnap.reactions);
        const mergedTxs = mergeById(localSnap.transactions, cloudSnap.transactions).sort(
          (a, b) => b.createdAt - a.createdAt
        );

        setUsers(mergedUsers);
        setVideos(mergedVideos);
        setComments(mergedComments);
        setSubscriptions(mergedSubs);
        setReactions(mergedReactions);
        setTransactions(mergedTxs);
        if (activeUid && !cancelled) {
          setCurrentUserId(activeUid);
        }
        setDbReady(true);
      } catch {
        // Silently stay on local IndexedDB if Firestore is unreachable or blocked
        if (!cancelled) setDbReady(true);
      }
    });

    return () => {
      cancelled = true;
      unsub();
    };
  }, []);

  const currentUser = useMemo(
    () => users.find((u) => u.id === currentUserId) || null,
    [users, currentUserId]
  );

  const usersById = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);

  const userSubscribedIds = useMemo(() => {
    if (!currentUser) return [];
    return subscriptions
      .filter((s) => s.subscriberId === currentUser.id)
      .map((s) => s.channelId);
  }, [subscriptions, currentUser]);

  const subscribedChannels = useMemo(
    () =>
      userSubscribedIds
        .map((id) => usersById.get(id))
        .filter((u): u is UserChannel => Boolean(u)),
    [userSubscribedIds, usersById]
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchingVideos = useMemo(() => {
    return videos.filter((v) => {
      if (v.type !== 'video') return false;
      if (selectedCategory !== 'All' && v.category !== selectedCategory) return false;
      if (!normalizedQuery) return true;
      const ch = usersById.get(v.channelId);
      return (
        v.title.toLowerCase().includes(normalizedQuery) ||
        v.description.toLowerCase().includes(normalizedQuery) ||
        v.category.toLowerCase().includes(normalizedQuery) ||
        (ch?.name.toLowerCase().includes(normalizedQuery) ?? false) ||
        (ch?.handle.toLowerCase().includes(normalizedQuery) ?? false)
      );
    });
  }, [videos, selectedCategory, normalizedQuery, usersById]);

  const matchingChannels = useMemo(() => {
    if (!normalizedQuery) return [];
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(normalizedQuery) ||
        u.handle.toLowerCase().includes(normalizedQuery)
    );
  }, [users, normalizedQuery]);

  const allShorts = useMemo(() => videos.filter((v) => v.type === 'short'), [videos]);

  const matchingShorts = useMemo(() => {
    return allShorts.filter((s) => {
      if (selectedCategory !== 'All' && s.category !== selectedCategory) return false;
      if (!normalizedQuery) return true;
      const ch = usersById.get(s.channelId);
      return (
        s.title.toLowerCase().includes(normalizedQuery) ||
        s.category.toLowerCase().includes(normalizedQuery) ||
        (ch?.name.toLowerCase().includes(normalizedQuery) ?? false)
      );
    });
  }, [allShorts, selectedCategory, normalizedQuery, usersById]);

  // Handlers
  const openAuth = (reason?: string) => setAuthModalState({ open: true, reason });

  const handleAuthenticated = async (user: UserChannel, isNew: boolean) => {
    await saveLocalUser(user).catch(() => {});
    setUsers((prev) => {
      const exists = prev.some((u) => u.id === user.id);
      return exists ? prev.map((u) => (u.id === user.id ? { ...u, ...user } : u)) : [user, ...prev];
    });
    setCurrentUserId(user.id);
    setSavedLocalSessionUserId(user.id);

    // Best-effort Firestore profile sync (never blocks or shows error)
    if (isNew) {
      saveCloudUser(user).catch(() => {});
      showToast(`स्वागत है ${user.name}! आपका चैनल बन गया।`);
    } else {
      showToast(`नमस्ते ${user.name}! लॉगिन सफल रहा।`);
    }
  };

  const handleLogout = async () => {
    await cloudSignOut().catch(() => {});
    setCurrentUserId(null);
    setSavedLocalSessionUserId(null);
    setActiveView('home');
    showToast('आप सफलतापूर्वक लॉगआउट हो गए।', 'info');
  };

  const handleOpenUpload = () => {
    if (!currentUser) {
      openAuth('वीडियो या Short अपलोड करने के लिए कृपया लॉगिन करें।');
      return;
    }
    setShowUploadModal(true);
  };

  const handleVideoUploaded = async (video: VideoItem) => {
    await saveLocalVideo(video).catch(() => {});
    setVideos((prev) => [video, ...prev]);

    // Best-effort cloud metadata sync (actual video Blob stays safe in IndexedDB!)
    saveCloudVideo(video).catch(() => {});

    showToast(
      video.type === 'short'
        ? 'आपका Short पब्लिश हो गया!'
        : 'आपका वीडियो अपलोड हो गया और अब चलने के लिए तैयार है!'
    );
    if (video.type === 'short') {
      setPlayerMode('closed');
      setActiveVideoId(null);
      setActiveShortId(video.id);
      setActiveView('shorts');
    } else {
      setActiveVideoId(video.id);
      setPlayerMode('full');
      setActiveView('watch');
    }
  };

  const handleDeleteVideo = async (videoId: string) => {
    const target = videos.find((v) => v.id === videoId);
    if (!target) return;
    await removeLocalVideo(videoId).catch(() => {});
    removeCloudVideo(target).catch(() => {});
    setVideos((prev) => prev.filter((v) => v.id !== videoId));
    setComments((prev) => prev.filter((c) => c.videoId !== videoId));
    if (activeVideoId === videoId) {
      setPlayerMode('closed');
      setActiveVideoId(null);
    }
    showToast('वीडियो हटा दिया गया।', 'info');
  };

  const navigateKeepingPlayer = (nextView: AppView) => {
    if (nextView === 'shorts') {
      setPlayerMode('closed');
      setActiveVideoId(null);
    } else if (activeVideoId && playerMode === 'full') {
      setPlayerMode('mini');
    }
    setActiveView(nextView);
  };

  const handlePlayVideo = (videoId: string) => {
    const target = videos.find((v) => v.id === videoId);
    if (target?.type === 'short') {
      setPlayerMode('closed');
      setActiveVideoId(null);
      setActiveShortId(videoId);
      setActiveView('shorts');
    } else {
      setActiveVideoId(videoId);
      setPlayerMode('full');
      setActiveView('watch');
    }
  };

  const handleOpenChannel = (channelId: string) => {
    if (currentUser && currentUser.id === channelId) {
      setStudioTab('overview');
      navigateKeepingPlayer('profile');
      return;
    }
    setActiveChannelId(channelId);
    navigateKeepingPlayer('channel');
  };

  const handleOpenStudioTab = (tab: 'overview' | 'earn') => {
    setStudioTab(tab);
    navigateKeepingPlayer('profile');
  };

  const handleToggleSubscribe = async (channelId: string) => {
    if (!currentUser) {
      openAuth('चैनल सब्सक्राइब करने के लिए कृपया लॉगिन करें।');
      return;
    }
    if (currentUser.id === channelId) return;

    const subId = `${currentUser.id}_${channelId}`;
    const existing = subscriptions.find((s) => s.id === subId);

    if (existing) {
      await removeLocalSubscription(subId).catch(() => {});
      removeCloudSubscription(subId).catch(() => {});
      updateCloudUserStats(channelId, { subscribersDelta: -1 }).catch(() => {});
      setSubscriptions((prev) => prev.filter((s) => s.id !== subId));
      setUsers((prev) =>
        prev.map((u) => {
          if (u.id !== channelId) return u;
          const next: UserChannel = {
            ...u,
            subscribersCount: Math.max(0, u.subscribersCount - 1),
          };
          next.monetizationStatus = computeMonetizationStatus(next);
          saveLocalUser(next).catch(() => {});
          return next;
        })
      );
      showToast('अनसब्सक्राइब किया गया।', 'info');
    } else {
      const sub: Subscription = {
        id: subId,
        subscriberId: currentUser.id,
        channelId,
        createdAt: Date.now(),
      };
      await saveLocalSubscription(sub).catch(() => {});
      saveCloudSubscription(sub).catch(() => {});
      updateCloudUserStats(channelId, { subscribersDelta: 1 }).catch(() => {});
      setSubscriptions((prev) => [...prev, sub]);
      setUsers((prev) =>
        prev.map((u) => {
          if (u.id !== channelId) return u;
          const next: UserChannel = {
            ...u,
            subscribersCount: u.subscribersCount + 1,
          };
          next.monetizationStatus = computeMonetizationStatus(next);
          saveLocalUser(next).catch(() => {});
          return next;
        })
      );
      showToast('चैनल सब्सक्राइब किया गया!');
    }
  };

  const handleReact = async (videoId: string, type: 'like' | 'dislike') => {
    if (!currentUser) {
      openAuth('लाइक या डिसलाइक करने के लिए कृपया लॉगिन करें।');
      return;
    }
    const rId = `${currentUser.id}_${videoId}`;
    const existing = reactions.find((r) => r.id === rId);
    const targetVideo = videos.find((v) => v.id === videoId);
    if (!targetVideo) return;

    let likesDelta = 0;
    let dislikesDelta = 0;

    if (existing?.type === type) {
      await removeLocalReaction(rId).catch(() => {});
      removeCloudReaction(rId).catch(() => {});
      setReactions((prev) => prev.filter((r) => r.id !== rId));
      if (type === 'like') likesDelta = -1;
      else dislikesDelta = -1;
    } else {
      const nextR: Reaction = { id: rId, userId: currentUser.id, videoId, type };
      await saveLocalReaction(nextR).catch(() => {});
      saveCloudReaction(nextR).catch(() => {});
      setReactions((prev) => [...prev.filter((r) => r.id !== rId), nextR]);
      if (existing?.type === 'like') likesDelta -= 1;
      if (existing?.type === 'dislike') dislikesDelta -= 1;
      if (type === 'like') likesDelta += 1;
      else dislikesDelta += 1;
    }

    const updated: VideoItem = {
      ...targetVideo,
      likes: Math.max(0, targetVideo.likes + likesDelta),
      dislikes: Math.max(0, targetVideo.dislikes + dislikesDelta),
    };
    await saveLocalVideo(updated).catch(() => {});
    updateCloudVideoCounters(videoId, { likesDelta, dislikesDelta }).catch(() => {});
    setVideos((prev) => prev.map((v) => (v.id === videoId ? updated : v)));
  };

  const handleShare = async (video: VideoItem) => {
    const shareUrl = `${window.location.origin}/?watch=${video.id}`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      }
      showToast('वीडियो लिंक कॉपी हो गया!');
    } catch {
      showToast('शेयर लिंक तैयार है।', 'info');
    }
  };

  const handleAddComment = async (videoId: string, text: string) => {
    if (!currentUser) return;
    const cmt: VideoComment = {
      id: `cmt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      videoId,
      userId: currentUser.id,
      text,
      likes: 0,
      createdAt: Date.now(),
    };
    await saveLocalComment(cmt).catch(() => {});
    saveCloudComment(cmt).catch(() => {});
    setComments((prev) => [cmt, ...prev]);
    showToast('कमेंट जुड़ गया!');
  };

  const handleDeleteComment = async (commentId: string) => {
    await removeLocalComment(commentId).catch(() => {});
    removeCloudComment(commentId).catch(() => {});
    setComments((prev) => prev.filter((c) => c.id !== commentId));
    showToast('कमेंट हटाया गया।', 'info');
  };

  const videosRef = useRef<VideoItem[]>(videos);
  const usersRef = useRef<UserChannel[]>(users);
  videosRef.current = videos;
  usersRef.current = users;

  const handleRecordViewAndAd = async (videoId: string, creditAd: boolean) => {
    const vid = videosRef.current.find((v) => v.id === videoId);
    if (!vid) return;

    const ch = usersRef.current.find((u) => u.id === vid.channelId);
    const isActuallyMonetized = ch?.monetizationStatus === 'monetized';
    const adGain = creditAd && isActuallyMonetized ? MONETIZATION_THRESHOLDS.adImpressionPayoutInr : 0;

    const nextVideo: VideoItem = {
      ...vid,
      views: vid.views + 1,
      adRevenue: Number((vid.adRevenue + adGain).toFixed(2)),
    };
    videosRef.current = videosRef.current.map((v) => (v.id === videoId ? nextVideo : v));
    setVideos(videosRef.current);
    saveLocalVideo(nextVideo).catch(() => {});
    updateCloudVideoCounters(videoId, { viewsDelta: 1, adRevenueDelta: adGain }).catch(() => {});

    if (adGain > 0 && ch) {
      const nextCh: UserChannel = {
        ...ch,
        walletBalance: Number((ch.walletBalance + adGain).toFixed(2)),
        totalEarned: Number((ch.totalEarned + adGain).toFixed(2)),
      };
      usersRef.current = usersRef.current.map((u) => (u.id === ch.id ? nextCh : u));
      setUsers(usersRef.current);
      saveLocalUser(nextCh).catch(() => {});
      updateCloudUserStats(ch.id, {
        walletDelta: adGain,
        totalEarnedDelta: adGain,
      }).catch(() => {});

      const tx: WalletTransaction = {
        id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        channelId: ch.id,
        type: 'ad_revenue',
        amount: adGain,
        title: `विज्ञापन आय — ${vid.title.slice(0, 38)}`,
        status: 'completed',
        createdAt: Date.now(),
      };
      setTransactions((prev) => [tx, ...prev]);
      saveLocalTransaction(tx).catch(() => {});
      saveCloudTransaction(tx).catch(() => {});
    }
  };

  const handleRecordWatchTime = async (videoId: string, seconds: number) => {
    if (seconds <= 0) return;
    const vid = videosRef.current.find((v) => v.id === videoId);
    if (!vid) return;

    const updatedVid: VideoItem = {
      ...vid,
      watchTimeSeconds: vid.watchTimeSeconds + seconds,
    };
    videosRef.current = videosRef.current.map((v) => (v.id === videoId ? updatedVid : v));
    setVideos(videosRef.current);
    saveLocalVideo(updatedVid).catch(() => {});
    updateCloudVideoCounters(videoId, { watchTimeDelta: seconds }).catch(() => {});

    const ch = usersRef.current.find((u) => u.id === vid.channelId);
    if (!ch) return;

    const updatedCh: UserChannel = {
      ...ch,
      watchTimeSeconds: ch.watchTimeSeconds + seconds,
    };
    updatedCh.monetizationStatus = computeMonetizationStatus(updatedCh);
    usersRef.current = usersRef.current.map((u) => (u.id === ch.id ? updatedCh : u));
    setUsers(usersRef.current);
    saveLocalUser(updatedCh).catch(() => {});
    updateCloudUserStats(ch.id, {
      watchTimeDelta: seconds,
      monetizationStatus: updatedCh.monetizationStatus,
    }).catch(() => {});
  };

  const handleApplyMonetization = async () => {
    if (!currentUser) return;
    const updated: UserChannel = {
      ...currentUser,
      monetizationStatus: 'monetized',
      monetizedAt: Date.now(),
      isVerified: true,
    };
    await saveLocalUser(updated).catch(() => {});
    saveCloudUser(updated).catch(() => {});
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    showToast('बधाई हो! आपका चैनल मोनेटाइज़ हो गया है।');
  };

  const handleRequestWithdrawal = async (
    amount: number,
    method: string,
    accountDetail: string
  ) => {
    if (!currentUser) return;
    const updated: UserChannel = {
      ...currentUser,
      walletBalance: Number(Math.max(0, currentUser.walletBalance - amount).toFixed(2)),
    };
    const tx: WalletTransaction = {
      id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      channelId: currentUser.id,
      type: 'withdrawal',
      amount,
      title: 'निकासी अनुरोध (Withdrawal)',
      method,
      accountDetail,
      status: 'processing',
      createdAt: Date.now(),
    };
    await saveLocalUser(updated).catch(() => {});
    await saveLocalTransaction(tx).catch(() => {});
    updateCloudUserStats(updated.id, { walletDelta: -amount }).catch(() => {});
    saveCloudTransaction(tx).catch(() => {});
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    setTransactions((prev) => [tx, ...prev]);
    showToast(`₹${amount} की निकासी का अनुरोध सफलतापूर्वक दर्ज किया गया!`);
  };

  const handleUpdateProfile = async (updates: {
    name: string;
    bio: string;
    avatarUrl: string;
  }) => {
    if (!currentUser) return;
    const updated: UserChannel = {
      ...currentUser,
      ...updates,
    };
    await saveLocalUser(updated).catch(() => {});
    saveCloudUser(updated).catch(() => {});
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    showToast('चैनल प्रोफ़ाइल अपडेट हो गई!');
  };

  const activeVideo = activeVideoId ? videos.find((v) => v.id === activeVideoId) : undefined;
  const activeChannel = activeChannelId ? usersById.get(activeChannelId) : undefined;
  const isShortsView = activeView === 'shorts';

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors ${
        isShortsView
          ? 'bg-neutral-950 text-white'
          : 'bg-white dark:bg-[#0F0F0F] text-neutral-900 dark:text-neutral-100'
      }`}
    >
      <Header
        searchQuery={searchQuery}
        onSearchChange={(q) => {
          setSearchQuery(q);
          if (activeView !== 'home' && q.trim()) {
            navigateKeepingPlayer('home');
          }
        }}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        currentUser={currentUser}
        onOpenAuth={() => openAuth()}
        onOpenUpload={handleOpenUpload}
        onGoHome={() => {
          navigateKeepingPlayer('home');
          setSearchQuery('');
          setSelectedCategory('All');
        }}
        onGoProfile={() => {
          setStudioTab('overview');
          navigateKeepingPlayer('profile');
        }}
        onToggleSidebar={() => setSidebarExpanded((s) => !s)}
        isShortsView={isShortsView}
      />

      <div className="flex flex-1 min-w-0 pt-14">
        <DesktopSidebar
          activeView={activeView}
          expanded={sidebarExpanded}
          onNavigate={(view) => {
            navigateKeepingPlayer(view);
            if (view === 'profile') setStudioTab('overview');
          }}
          onOpenUpload={handleOpenUpload}
          onOpenStudioTab={handleOpenStudioTab}
          subscribedChannels={subscribedChannels}
          onOpenChannel={handleOpenChannel}
          isShortsView={isShortsView}
        />

        <main className="flex-1 min-w-0">
          {/* Persistent Video Player */}
          {dbReady && activeVideo && playerMode !== 'closed' && activeView !== 'shorts' && (
            <WatchPage
              key={activeVideo.id}
              video={activeVideo}
              channel={usersById.get(activeVideo.channelId)}
              allUsers={users}
              upNextVideos={videos.filter((v) => v.id !== activeVideo.id && v.type === 'video')}
              comments={comments}
              currentUser={currentUser}
              isSubscribed={userSubscribedIds.includes(activeVideo.channelId)}
              userReaction={
                reactions.find(
                  (r) => r.userId === currentUser?.id && r.videoId === activeVideo.id
                )?.type || null
              }
              mode={playerMode}
              onChangeMode={(nextMode) => {
                setPlayerMode(nextMode);
                if (nextMode === 'full') {
                  setActiveView('watch');
                } else if (nextMode === 'closed') {
                  setActiveVideoId(null);
                  if (activeView === 'watch') setActiveView('home');
                } else if (activeView === 'watch') {
                  setActiveView('home');
                }
              }}
              onPlayVideo={handlePlayVideo}
              onOpenChannel={handleOpenChannel}
              onToggleSubscribe={handleToggleSubscribe}
              onReact={handleReact}
              onShare={handleShare}
              onAddComment={handleAddComment}
              onDeleteComment={handleDeleteComment}
              onRecordViewAndAd={handleRecordViewAndAd}
              onRecordWatchTime={handleRecordWatchTime}
              onRequireAuth={openAuth}
            />
          )}

          {!dbReady ? (
            <div className="p-6 max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <div key={n} className="space-y-3 animate-pulse">
                  <div className="aspect-video rounded-xl bg-neutral-200 dark:bg-neutral-800" />
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-neutral-200 dark:bg-neutral-800 shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 rounded bg-neutral-200 dark:bg-neutral-800 w-5/6" />
                      <div className="h-3 rounded bg-neutral-200 dark:bg-neutral-800 w-1/2" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : activeView === 'shorts' ? (
            <ShortsView
              shorts={allShorts}
              users={users}
              comments={comments}
              subscriptions={userSubscribedIds}
              reactions={reactions}
              currentUser={currentUser}
              initialShortId={activeShortId}
              onReact={handleReact}
              onShare={handleShare}
              onToggleSubscribe={handleToggleSubscribe}
              onAddComment={handleAddComment}
              onOpenChannel={handleOpenChannel}
              onRecordViewAndAd={handleRecordViewAndAd}
              onRecordWatchTime={handleRecordWatchTime}
              onRequireAuth={openAuth}
            />
          ) : activeView === 'watch' && activeVideo && playerMode === 'full' ? null : activeView === 'subscriptions' ? (
            <SubscriptionsView
              currentUser={currentUser}
              subscribedChannels={subscribedChannels}
              allChannels={users}
              videos={videos}
              onPlayVideo={handlePlayVideo}
              onOpenChannel={handleOpenChannel}
              onOpenAuth={() => openAuth()}
              onToggleSubscribe={handleToggleSubscribe}
            />
          ) : activeView === 'profile' ? (
            currentUser ? (
              <StudioDashboard
                key={`${currentUser.id}_${studioTab}`}
                user={currentUser}
                videos={videos}
                transactions={transactions}
                initialTab={studioTab}
                onOpenUpload={handleOpenUpload}
                onPlayVideo={handlePlayVideo}
                onDeleteVideo={handleDeleteVideo}
                onApplyMonetization={handleApplyMonetization}
                onRequestWithdrawal={handleRequestWithdrawal}
                onUpdateProfile={handleUpdateProfile}
                onLogout={handleLogout}
              />
            ) : (
              <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center mx-auto">
                  <UserIcon className="w-8 h-8 text-neutral-500" />
                </div>
                <h2 className="text-xl font-bold text-neutral-950 dark:text-white">
                  अपना YouTube Imran चैनल बनाएं
                </h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">
                  वीडियो और शॉर्ट्स अपलोड करें, 500 सब्सक्राइबर्स व 2,000 घंटे वॉच टाइम पूरा करें और विज्ञापन से पैसे कमाएं।
                </p>
                <button
                  type="button"
                  onClick={() => openAuth()}
                  className="h-10 px-6 rounded-full bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer"
                >
                  लॉगिन / Sign Up करें
                </button>
              </div>
            )
          ) : activeView === 'channel' && activeChannel ? (
            <ChannelView
              channel={activeChannel}
              videos={videos}
              currentUserId={currentUser?.id}
              isSubscribed={userSubscribedIds.includes(activeChannel.id)}
              onBack={() => navigateKeepingPlayer('home')}
              onToggleSubscribe={handleToggleSubscribe}
              onPlayVideo={handlePlayVideo}
              onPlayShort={(id) => {
                setActiveShortId(id);
                navigateKeepingPlayer('shorts');
              }}
            />
          ) : (
            /* HOME FEED */
            <div className="max-w-[1440px] mx-auto px-3.5 sm:px-5 md:px-6 pb-24 md:pb-12">
              {/* Category Filter Strip */}
              <div className="sticky top-14 z-20 -mx-3.5 sm:-mx-5 md:-mx-6 px-3.5 sm:px-5 md:px-6 py-3 bg-white/95 dark:bg-[#0F0F0F]/95 backdrop-blur-md flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-neutral-100 dark:border-neutral-800/60">
                {CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`h-8 px-3.5 rounded-lg text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                          : 'bg-neutral-100 text-neutral-800 hover:bg-neutral-200 dark:bg-neutral-800/90 dark:text-neutral-200 dark:hover:bg-neutral-700'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              {/* Search Channel Matches */}
              {matchingChannels.length > 0 && (
                <section className="mt-5 pb-5 border-b border-neutral-200 dark:border-neutral-800 space-y-3">
                  <h2 className="text-sm font-bold text-neutral-600 dark:text-neutral-400">
                    मिलते-जुलते चैनल
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {matchingChannels.map((ch) => (
                      <div
                        key={ch.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-[#141414]"
                      >
                        <button
                          type="button"
                          onClick={() => handleOpenChannel(ch.id)}
                          className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                        >
                          <Avatar
                            name={ch.name}
                            src={ch.avatarUrl}
                            color={ch.avatarColor}
                            size="md"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-sm truncate">{ch.name}</p>
                            <p className="text-xs text-neutral-500 tabular-nums truncate">
                              {ch.handle} · {ch.subscribersCount.toLocaleString('en-IN')} सब्सक्राइबर्स
                            </p>
                          </div>
                        </button>
                        {currentUser?.id !== ch.id && (
                          <button
                            type="button"
                            onClick={() => handleToggleSubscribe(ch.id)}
                            className={`h-8 px-3.5 rounded-full text-xs font-semibold shrink-0 cursor-pointer ${
                              userSubscribedIds.includes(ch.id)
                                ? 'bg-neutral-200 dark:bg-neutral-800 text-neutral-900 dark:text-white'
                                : 'bg-neutral-950 dark:bg-white text-white dark:text-neutral-950'
                            }`}
                          >
                            {userSubscribedIds.includes(ch.id) ? 'सब्सक्राइब ✓' : 'सब्सक्राइब'}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Primary Videos Grid or First-Time Cloud Empty State */}
              {videos.length === 0 ? (
                <div className="py-20 text-center space-y-4">
                  <div className="w-16 h-16 rounded-full bg-red-600/10 text-red-600 flex items-center justify-center mx-auto">
                    <Plus className="w-8 h-8" />
                  </div>
                  <h2 className="text-xl font-bold text-neutral-950 dark:text-white">
                    YouTube Imran अब ऑनलाइन लाइव है!
                  </h2>
                  <p className="text-sm text-neutral-600 dark:text-neutral-400 max-w-md mx-auto">
                    अभी Firebase डेटाबेस में कोई वीडियो नहीं है। अपना अकाउंट बनाएं और पहला असली वीडियो या Short अपलोड करें।
                  </p>
                  <button
                    type="button"
                    onClick={handleOpenUpload}
                    className="h-10 px-6 rounded-full bg-red-600 hover:bg-red-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>पहला वीडियो अपलोड करें</span>
                  </button>
                </div>
              ) : matchingVideos.length === 0 && matchingShorts.length === 0 ? (
                <div className="py-20 text-center space-y-3">
                  <SearchIcon className="w-10 h-10 text-neutral-400 mx-auto" />
                  <p className="text-base font-bold text-neutral-900 dark:text-white">
                    कोई वीडियो या चैनल नहीं मिला
                  </p>
                  <p className="text-sm text-neutral-500">
                    कोई दूसरा शब्द खोजें या "सभी (All)" कैटेगरी चुनें।
                  </p>
                </div>
              ) : (
                <>
                  {matchingVideos.length > 0 && (
                    <section className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
                      {matchingVideos.slice(0, 4).map((vid) => (
                        <VideoCard
                          key={vid.id}
                          video={vid}
                          channel={usersById.get(vid.channelId)}
                          onPlay={handlePlayVideo}
                          onOpenChannel={handleOpenChannel}
                        />
                      ))}
                    </section>
                  )}

                  {/* Shorts Shelf */}
                  {matchingShorts.length > 0 && (
                    <section className="mt-10 pt-6 border-t border-neutral-200 dark:border-neutral-800">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <Film className="w-5 h-5 text-red-600" />
                          <h2 className="text-lg font-extrabold text-neutral-950 dark:text-white">
                            शॉर्ट्स (Shorts)
                          </h2>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveShortId(matchingShorts[0].id);
                            navigateKeepingPlayer('shorts');
                          }}
                          className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                        >
                          सभी देखें
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
                        {matchingShorts.slice(0, 4).map((short) => {
                          const ch = usersById.get(short.channelId);
                          return (
                            <button
                              key={short.id}
                              type="button"
                              onClick={() => {
                                setActiveShortId(short.id);
                                navigateKeepingPlayer('shorts');
                              }}
                              className="group text-left flex flex-col cursor-pointer focus:outline-none"
                            >
                              <div className="relative w-full aspect-[9/16] rounded-xl overflow-hidden bg-neutral-900">
                                <VideoThumbnail video={short} isVertical />
                                <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 to-transparent pointer-events-none" />
                                <span className="absolute bottom-2 left-2.5 text-[11px] font-medium text-white/90 tabular-nums">
                                  {formatViews(short.views)} views
                                </span>
                              </div>
                              <h3 className="mt-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100 line-clamp-2 leading-snug group-hover:text-red-600 transition-colors">
                                {short.title}
                              </h3>
                              <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                                {ch?.name || 'Creator'}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* Remaining Long Videos Grid */}
                  {matchingVideos.length > 4 && (
                    <section className="mt-10 pt-6 border-t border-neutral-200 dark:border-neutral-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
                      {matchingVideos.slice(4).map((vid) => (
                        <VideoCard
                          key={vid.id}
                          video={vid}
                          channel={usersById.get(vid.channelId)}
                          onPlay={handlePlayVideo}
                          onOpenChannel={handleOpenChannel}
                        />
                      ))}
                    </section>
                  )}
                </>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Fixed Mobile Bottom Navigation Bar */}
      <MobileBottomNav
        activeView={activeView}
        onNavigate={(view) => {
          navigateKeepingPlayer(view);
          if (view === 'profile') setStudioTab('overview');
        }}
        onOpenUpload={handleOpenUpload}
        isShortsView={isShortsView}
      />

      {/* Upload Modal */}
      {showUploadModal && currentUser && (
        <UploadModal
          channelId={currentUser.id}
          onClose={() => setShowUploadModal(false)}
          onUploaded={handleVideoUploaded}
        />
      )}

      {/* Auth Modal */}
      {authModalState.open && (
        <AuthModal
          users={users}
          initialReason={authModalState.reason}
          onClose={() => setAuthModalState({ open: false })}
          onAuthenticated={handleAuthenticated}
        />
      )}

      {/* Toast Feedback */}
      <Toast toast={toast} />
    </div>
  );
}
