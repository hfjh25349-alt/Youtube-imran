import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ThumbsUp,
  ThumbsDown,
  MessageCircle,
  Share2,
  Play,
  Volume2,
  VolumeX,
  ChevronUp,
  ChevronDown,
  X,
  Send,
  CheckCircle2,
} from 'lucide-react';
import { Reaction, UserChannel, VideoComment, VideoItem } from '../types';
import { formatCount, formatRelativeTime } from '../lib/format';
import { useMediaUrl } from '../hooks/useMediaUrl';
import { Avatar } from './Avatar';

interface ShortCardProps {
  video: VideoItem;
  channel: UserChannel | undefined;
  isActive: boolean;
  isMuted: boolean;
  onToggleMute: () => void;
  isSubscribed: boolean;
  userReaction: Reaction['type'] | null;
  commentsCount: number;
  onReact: (videoId: string, type: 'like' | 'dislike') => void;
  onShare: (video: VideoItem) => void;
  onToggleSubscribe: (channelId: string) => void;
  onOpenComments: (videoId: string) => void;
  onOpenChannel: (channelId: string) => void;
  onRecordViewAndAd: (videoId: string, creditAd: boolean) => void;
  onRecordWatchTime: (videoId: string, seconds: number) => void;
  currentUserId?: string;
}

const ShortSlide: React.FC<ShortCardProps> = ({
  video,
  channel,
  isActive,
  isMuted,
  onToggleMute,
  isSubscribed,
  userReaction,
  commentsCount,
  onReact,
  onShare,
  onToggleSubscribe,
  onOpenComments,
  onOpenChannel,
  onRecordViewAndAd,
  onRecordWatchTime,
  currentUserId,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [videoError, setVideoError] = useState(false);
  const [autoMutedByBrowser, setAutoMutedByBrowser] = useState(false);
  const [audioNotice, setAudioNotice] = useState(false);
  const noticeTimerRef = useRef<number | null>(null);
  const viewedRef = useRef(false);
  const isMonetizedRef = useRef(channel?.monetizationStatus === 'monetized');
  isMonetizedRef.current = channel?.monetizationStatus === 'monetized';

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const realVideoSrc = useMediaUrl(
    video.hasVideoBlob ? `vid_${video.id}` : null,
    video.videoUrl || ''
  );
  const thumbnailSrc = useMediaUrl(
    video.hasThumbnailBlob ? `thumb_${video.id}` : null,
    video.thumbnailUrl || ''
  );
  const hasNativeVideo = Boolean(realVideoSrc);

  useEffect(() => {
    setVideoError(false);
    setAutoMutedByBrowser(false);
    setAudioNotice(false);
    if (!isActive) {
      if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.currentTime = 0;
      }
      setProgress(0);
      return;
    }
    setIsPlaying(true);
    if (!viewedRef.current) {
      viewedRef.current = true;
      onRecordViewAndAd(video.id, isMonetizedRef.current);
    }
    return () => {
      if (videoRef.current) {
        videoRef.current.pause();
      }
    };
  }, [isActive, video.id]);

  const effectiveMuted = isMuted || autoMutedByBrowser;

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !hasNativeVideo || videoError) return;
    el.defaultMuted = false;
    el.volume = effectiveMuted ? 0 : 1;
    el.muted = effectiveMuted;
    if (isActive && isPlaying) {
      el.play().catch(() => {
        if (!el.muted) {
          el.muted = true;
          setAutoMutedByBrowser(true);
          el.play().catch(() => setIsPlaying(false));
        }
      });
    } else {
      el.pause();
    }
  }, [isActive, isPlaying, effectiveMuted, hasNativeVideo, realVideoSrc, videoError]);

  const handleMuteButton = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!hasNativeVideo || videoError) {
      setAudioNotice(true);
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = window.setTimeout(() => setAudioNotice(false), 3000);
      return;
    }
    if (autoMutedByBrowser) {
      setAutoMutedByBrowser(false);
      if (isMuted) onToggleMute();
      const el = videoRef.current;
      if (el) {
        el.defaultMuted = false;
        el.muted = false;
        el.volume = 1;
        if (isActive && isPlaying) el.play().catch(() => {});
      }
      return;
    }
    const nextMuted = !isMuted;
    onToggleMute();
    const el = videoRef.current;
    if (el) {
      el.defaultMuted = false;
      el.muted = nextMuted;
      el.volume = nextMuted ? 0 : 1;
      if (!nextMuted && isActive && isPlaying) el.play().catch(() => {});
    }
  };

  // Simulated progress loop & watch time for sample Shorts
  useEffect(() => {
    if (!isActive || !isPlaying) return;
    const total = Math.max(15, video.durationSeconds || 30);
    const timer = window.setInterval(() => {
      if (!hasNativeVideo || videoError) {
        setProgress((prev) => (prev + (0.25 / total) * 100) % 100);
      }
    }, 250);
    const watchTimer = window.setInterval(() => {
      onRecordWatchTime(video.id, 4);
    }, 4000);
    return () => {
      window.clearInterval(timer);
      window.clearInterval(watchTimer);
    };
  }, [isActive, isPlaying, hasNativeVideo, videoError, video.id, video.durationSeconds]);

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-neutral-950 snap-start snap-always shrink-0 overflow-hidden">
      <div
        onClick={() => {
          const next = !isPlaying;
          setIsPlaying(next);
          const el = videoRef.current;
          if (!el || !hasNativeVideo || videoError) return;
          if (next) {
            el.defaultMuted = false;
            el.muted = isMuted;
            el.volume = isMuted ? 0 : 1;
            if (autoMutedByBrowser && !isMuted) setAutoMutedByBrowser(false);
            el.play().catch(() => {});
          } else {
            el.pause();
          }
        }}
        className="relative w-full max-w-[420px] h-full md:h-[calc(100%-24px)] md:rounded-2xl overflow-hidden bg-black cursor-pointer shadow-2xl"
      >
        {hasNativeVideo && !videoError ? (
          <video
            key={`${video.id}_${realVideoSrc}`}
            ref={videoRef}
            src={realVideoSrc}
            poster={thumbnailSrc || undefined}
            loop
            playsInline
            muted={effectiveMuted}
            onLoadedMetadata={(e) => {
              e.currentTarget.defaultMuted = false;
              e.currentTarget.muted = effectiveMuted;
              e.currentTarget.volume = effectiveMuted ? 0 : 1;
            }}
            onTimeUpdate={(e) => {
              const dur = e.currentTarget.duration || 1;
              setProgress((e.currentTarget.currentTime / dur) * 100);
            }}
            onError={() => setVideoError(true)}
            className="w-full h-full object-cover"
          />
        ) : thumbnailSrc ? (
          <img
            src={thumbnailSrc}
            alt={video.title}
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover animate-ken-burns ${
              !isActive || !isPlaying ? 'animate-ken-burns-paused' : ''
            }`}
          />
        ) : (
          <div
            className={`w-full h-full bg-gradient-to-br ${video.accentGradient} flex items-center justify-center p-8 text-center`}
          >
            <h3 className="text-2xl font-bold text-white leading-snug">{video.title}</h3>
          </div>
        )}

        {/* Scrim */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/30 pointer-events-none" />

        {/* Top bar controls */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          {!hasNativeVideo || videoError ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-white/90 bg-black/55 backdrop-blur-sm px-2.5 py-1 rounded-full">
              <VolumeX className="w-3 h-3 text-amber-300 shrink-0" />
              <span>सैंपल प्रीव्यू · बिना ऑडियो</span>
            </span>
          ) : autoMutedByBrowser ? (
            <button
              type="button"
              onClick={handleMuteButton}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 px-3 py-1.5 rounded-full shadow-lg cursor-pointer"
            >
              <VolumeX className="w-3.5 h-3.5 shrink-0" />
              <span>आवाज़ चालू करें</span>
            </button>
          ) : channel?.monetizationStatus === 'monetized' ? (
            <span className="text-[11px] font-medium text-amber-300 bg-black/50 backdrop-blur-sm px-2 py-0.5 rounded">
              Sponsored · Monetized
            </span>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={handleMuteButton}
            className="w-9 h-9 rounded-full bg-black/45 backdrop-blur-sm text-white flex items-center justify-center hover:bg-black/70 cursor-pointer shrink-0"
            aria-label={effectiveMuted || !hasNativeVideo ? 'Unmute' : 'Mute'}
          >
            {effectiveMuted || !hasNativeVideo || videoError ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>
        </div>

        {audioNotice && (
          <div className="absolute top-14 left-3 right-3 z-20 rounded-xl bg-black/85 border border-white/15 px-3 py-2 text-xs text-white text-center shadow-xl">
            यह सैंपल प्रीव्यू है (बिना ऑडियो)। अपनी आवाज़ वाली वीडियो + बटन से अपलोड करें।
          </div>
        )}

        {/* Center pause indicator */}
        {!isPlaying && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-16 h-16 rounded-full bg-black/60 text-white flex items-center justify-center">
              <Play className="w-7 h-7 fill-white ml-1" />
            </div>
          </div>
        )}

        {/* Bottom Info */}
        <div className="absolute bottom-5 left-4 right-16 text-white space-y-2.5">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (channel) onOpenChannel(channel.id);
              }}
              className="flex items-center gap-2 min-w-0 cursor-pointer"
            >
              <Avatar
                name={channel?.name || 'C'}
                src={channel?.avatarUrl}
                color={channel?.avatarColor}
                size="sm"
              />
              <span className="text-sm font-semibold truncate flex items-center gap-1">
                <span className="truncate">{channel?.handle || '@creator'}</span>
                {channel?.isVerified && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
              </span>
            </button>
            {channel && currentUserId !== channel.id && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSubscribe(channel.id);
                }}
                className={`h-7 px-3 rounded-full text-xs font-semibold shrink-0 cursor-pointer transition-colors ${
                  isSubscribed
                    ? 'bg-white/25 text-white'
                    : 'bg-white text-neutral-950 hover:bg-neutral-200'
                }`}
              >
                {isSubscribed ? 'सब्सक्राइब ✓' : 'सब्सक्राइब'}
              </button>
            )}
          </div>
          <p className="text-sm font-medium leading-snug line-clamp-2 drop-shadow">
            {video.title}
          </p>
        </div>

        {/* Right Action Stack */}
        <div className="absolute right-3 bottom-6 flex flex-col items-center gap-4 text-white">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onReact(video.id, 'like');
            }}
            className="flex flex-col items-center gap-1 cursor-pointer"
          >
            <span
              className={`w-11 h-11 rounded-full flex items-center justify-center backdrop-blur-sm transition-colors ${
                userReaction === 'like' ? 'bg-red-600 text-white' : 'bg-black/45 hover:bg-black/70'
              }`}
            >
              <ThumbsUp className={`w-5 h-5 ${userReaction === 'like' ? 'fill-white' : ''}`} />
            </span>
            <span className="text-[11px] font-semibold tabular-nums">
              {formatCount(video.likes)}
            </span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onReact(video.id, 'dislike');
            }}
            className="flex flex-col items-center gap-1 cursor-pointer"
          >
            <span
              className={`w-11 h-11 rounded-full flex items-center justify-center backdrop-blur-sm transition-colors ${
                userReaction === 'dislike' ? 'bg-red-600 text-white' : 'bg-black/45 hover:bg-black/70'
              }`}
            >
              <ThumbsDown className={`w-5 h-5 ${userReaction === 'dislike' ? 'fill-white' : ''}`} />
            </span>
            <span className="text-[11px] font-semibold">Dislike</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenComments(video.id);
            }}
            className="flex flex-col items-center gap-1 cursor-pointer"
          >
            <span className="w-11 h-11 rounded-full bg-black/45 hover:bg-black/70 backdrop-blur-sm flex items-center justify-center">
              <MessageCircle className="w-5 h-5" />
            </span>
            <span className="text-[11px] font-semibold tabular-nums">
              {formatCount(commentsCount)}
            </span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onShare(video);
            }}
            className="flex flex-col items-center gap-1 cursor-pointer"
          >
            <span className="w-11 h-11 rounded-full bg-black/45 hover:bg-black/70 backdrop-blur-sm flex items-center justify-center">
              <Share2 className="w-5 h-5" />
            </span>
            <span className="text-[11px] font-semibold">शेयर</span>
          </button>
        </div>

        {/* Bottom thin progress line */}
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/25">
          <div
            className="h-full bg-red-600 transition-all duration-200"
            style={{ width: `${Math.min(100, progress)}%` }}
          />
        </div>
      </div>
    </div>
  );
};

interface ShortsViewProps {
  shorts: VideoItem[];
  users: UserChannel[];
  comments: VideoComment[];
  subscriptions: string[];
  reactions: Reaction[];
  currentUser: UserChannel | null;
  initialShortId?: string | null;
  onReact: (videoId: string, type: 'like' | 'dislike') => void;
  onShare: (video: VideoItem) => void;
  onToggleSubscribe: (channelId: string) => void;
  onAddComment: (videoId: string, text: string) => void;
  onOpenChannel: (channelId: string) => void;
  onRecordViewAndAd: (videoId: string, creditAd: boolean) => void;
  onRecordWatchTime: (videoId: string, seconds: number) => void;
  onRequireAuth: (reason?: string) => void;
}

export const ShortsView: React.FC<ShortsViewProps> = ({
  shorts,
  users,
  comments,
  subscriptions,
  reactions,
  currentUser,
  initialShortId,
  onReact,
  onShare,
  onToggleSubscribe,
  onAddComment,
  onOpenChannel,
  onRecordViewAndAd,
  onRecordWatchTime,
  onRequireAuth,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [commentShortId, setCommentShortId] = useState<string | null>(null);
  const [commentInput, setCommentInput] = useState('');

  const usersById = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);

  useEffect(() => {
    if (!initialShortId || !scrollRef.current) return;
    const idx = shorts.findIndex((s) => s.id === initialShortId);
    if (idx < 0) return;
    setActiveIndex(idx);
    const raf = window.requestAnimationFrame(() => {
      const el = scrollRef.current;
      if (el && el.clientHeight > 0) {
        el.scrollTo({ top: idx * el.clientHeight, behavior: 'auto' });
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [initialShortId, shorts.length]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el || el.clientHeight === 0) return;
    const idx = Math.round(el.scrollTop / el.clientHeight);
    if (idx !== activeIndex && idx >= 0 && idx < shorts.length) {
      setActiveIndex(idx);
    }
  };

  const scrollToSlide = (nextIdx: number) => {
    const el = scrollRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(shorts.length - 1, nextIdx));
    el.scrollTo({ top: clamped * el.clientHeight, behavior: 'smooth' });
  };

  const activeCommentList = comments.filter((c) => c.videoId === commentShortId);

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth('कमेंट करने के लिए कृपया लॉगिन करें।');
      return;
    }
    if (!commentShortId || !commentInput.trim()) return;
    onAddComment(commentShortId, commentInput.trim());
    setCommentInput('');
  };

  if (shorts.length === 0) {
    return (
      <div className="h-[calc(100vh-3.5rem)] bg-neutral-950 text-white flex flex-col items-center justify-center p-6 text-center">
        <p className="text-lg font-semibold">अभी कोई Shorts उपलब्ध नहीं है।</p>
        <p className="text-sm text-neutral-400 mt-1">ऊपर "+" बटन दबाकर पहला Short अपलोड करें!</p>
      </div>
    );
  }

  return (
    <div className="relative h-[calc(100vh-3.5rem-54px)] md:h-[calc(100vh-3.5rem)] bg-neutral-950 overflow-hidden">
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="w-full h-full overflow-y-scroll snap-y snap-mandatory no-scrollbar"
      >
        {shorts.map((short, idx) => {
          const userReaction =
            reactions.find((r) => r.userId === currentUser?.id && r.videoId === short.id)?.type ||
            null;
          return (
            <ShortSlide
              key={short.id}
              video={short}
              channel={usersById.get(short.channelId)}
              isActive={idx === activeIndex}
              isMuted={isMuted}
              onToggleMute={() => setIsMuted((m) => !m)}
              isSubscribed={subscriptions.includes(short.channelId)}
              userReaction={userReaction}
              commentsCount={comments.filter((c) => c.videoId === short.id).length}
              onReact={onReact}
              onShare={onShare}
              onToggleSubscribe={onToggleSubscribe}
              onOpenComments={(id) => setCommentShortId(id)}
              onOpenChannel={onOpenChannel}
              onRecordViewAndAd={onRecordViewAndAd}
              onRecordWatchTime={onRecordWatchTime}
              currentUserId={currentUser?.id}
            />
          );
        })}
      </div>

      {/* Desktop Up/Down navigation arrows */}
      <div className="hidden md:flex flex-col gap-3 fixed right-6 top-1/2 -translate-y-1/2 z-20">
        <button
          type="button"
          onClick={() => scrollToSlide(activeIndex - 1)}
          disabled={activeIndex === 0}
          className="w-11 h-11 rounded-full bg-neutral-800/90 hover:bg-neutral-700 disabled:opacity-35 text-white flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed"
          aria-label="Previous Short"
        >
          <ChevronUp className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => scrollToSlide(activeIndex + 1)}
          disabled={activeIndex >= shorts.length - 1}
          className="w-11 h-11 rounded-full bg-neutral-800/90 hover:bg-neutral-700 disabled:opacity-35 text-white flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed"
          aria-label="Next Short"
        >
          <ChevronDown className="w-5 h-5" />
        </button>
      </div>

      {/* Slide-up Comments Drawer */}
      {commentShortId && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end md:items-center justify-center"
          onClick={() => setCommentShortId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[70vh] bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white rounded-t-3xl md:rounded-2xl flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-neutral-200 dark:border-neutral-800">
              <h3 className="font-bold text-sm tabular-nums">
                कमेंट्स ({activeCommentList.length})
              </h3>
              <button
                type="button"
                onClick={() => setCommentShortId(null)}
                className="p-1.5 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                aria-label="Close comments"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {activeCommentList.length === 0 ? (
                <p className="text-sm text-neutral-500 text-center py-6">
                  अभी कोई कमेंट नहीं है। पहला कमेंट आप करें!
                </p>
              ) : (
                activeCommentList.map((cmt) => {
                  const author = usersById.get(cmt.userId);
                  return (
                    <div key={cmt.id} className="flex items-start gap-2.5">
                      <Avatar
                        name={author?.name || 'U'}
                        src={author?.avatarUrl}
                        color={author?.avatarColor}
                        size="xs"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs">
                          <span className="font-semibold">{author?.name || 'User'}</span>{' '}
                          <span className="text-neutral-500">
                            · {formatRelativeTime(cmt.createdAt)}
                          </span>
                        </p>
                        <p className="text-sm mt-0.5 break-words">{cmt.text}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <form
              onSubmit={handleCommentSubmit}
              className="p-3 border-t border-neutral-200 dark:border-neutral-800 flex items-center gap-2 pb-safe"
            >
              <input
                type="text"
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder={currentUser ? 'कमेंट लिखें...' : 'लॉगिन करके कमेंट करें'}
                className="flex-1 h-10 px-4 rounded-full bg-neutral-100 dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
              />
              <button
                type="submit"
                className="w-10 h-10 rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center shrink-0 cursor-pointer"
                aria-label="Send comment"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
