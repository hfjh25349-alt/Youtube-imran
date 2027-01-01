import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  RotateCw,
  ThumbsUp,
  ThumbsDown,
  Share2,
  CheckCircle2,
  Gauge,
  Trash2,
  Send,
  ChevronDown,
  ChevronUp,
  X,
} from 'lucide-react';
import {
  Reaction,
  UserChannel,
  VideoComment,
  VideoItem,
} from '../types';
import {
  formatCount,
  formatDuration,
  formatRelativeTime,
  formatViews,
} from '../lib/format';
import { useMediaUrl } from '../hooks/useMediaUrl';
import { Avatar } from './Avatar';
import { VideoCard } from './VideoCard';

export type PlayerMode = 'full' | 'mini' | 'closed';

interface WatchPageProps {
  video: VideoItem;
  channel: UserChannel | undefined;
  allUsers: UserChannel[];
  upNextVideos: VideoItem[];
  comments: VideoComment[];
  currentUser: UserChannel | null;
  isSubscribed: boolean;
  userReaction: Reaction['type'] | null;
  mode: Exclude<PlayerMode, 'closed'>;
  onChangeMode: (nextMode: PlayerMode) => void;
  onPlayVideo: (videoId: string) => void;
  onOpenChannel: (channelId: string) => void;
  onToggleSubscribe: (channelId: string) => void;
  onReact: (videoId: string, type: 'like' | 'dislike') => void;
  onShare: (video: VideoItem) => void;
  onAddComment: (videoId: string, text: string) => void;
  onDeleteComment: (commentId: string) => void;
  onRecordViewAndAd: (videoId: string, creditAd: boolean) => void;
  onRecordWatchTime: (videoId: string, seconds: number) => void;
  onRequireAuth: (reason?: string) => void;
}

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];

export const WatchPage: React.FC<WatchPageProps> = ({
  video,
  channel,
  allUsers,
  upNextVideos,
  comments,
  currentUser,
  isSubscribed,
  userReaction,
  mode,
  onChangeMode,
  onPlayVideo,
  onOpenChannel,
  onToggleSubscribe,
  onReact,
  onShare,
  onAddComment,
  onDeleteComment,
  onRecordViewAndAd,
  onRecordWatchTime,
  onRequireAuth,
}) => {
  const playerContainerRef = useRef<HTMLDivElement>(null);
  const videoElRef = useRef<HTMLVideoElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  const isMini = mode === 'mini';

  const realVideoSrc = useMediaUrl(
    video.hasVideoBlob ? `vid_${video.id}` : null,
    video.videoUrl || ''
  );
  const thumbnailSrc = useMediaUrl(
    video.hasThumbnailBlob ? `thumb_${video.id}` : null,
    video.thumbnailUrl || ''
  );

  const hasNativeVideo = Boolean(realVideoSrc);
  const isMonetized = channel?.monetizationStatus === 'monetized';

  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [autoMutedByBrowser, setAutoMutedByBrowser] = useState(false);
  const [volume, setVolume] = useState(1);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(video.durationSeconds || 120);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [landscapeRotated, setLandscapeRotated] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [videoError, setVideoError] = useState(false);
  const audioNoticeTimerRef = useRef<number | null>(null);

  const effectiveMuted = isMuted || autoMutedByBrowser;

  const showAudioHint = (msg: string) => {
    setAudioNotice(msg);
    if (audioNoticeTimerRef.current) {
      window.clearTimeout(audioNoticeTimerRef.current);
    }
    audioNoticeTimerRef.current = window.setTimeout(() => {
      setAudioNotice(null);
    }, 3200);
  };

  useEffect(() => {
    return () => {
      if (audioNoticeTimerRef.current) {
        window.clearTimeout(audioNoticeTimerRef.current);
      }
    };
  }, []);

  const watchBufferRef = useRef(0);
  const recordedViewForRef = useRef<string | null>(null);
  const isMonetizedRef = useRef(isMonetized);
  isMonetizedRef.current = isMonetized;
  const usersById = useMemo(() => new Map(allUsers.map((u) => [u.id, u])), [allUsers]);

  // Initialize once per video ID (preserves continuous playback between full <-> mini)
  useEffect(() => {
    setCurrentTime(0);
    setDuration(video.durationSeconds || 120);
    setShowSpeedMenu(false);
    setDescExpanded(false);
    setVideoError(false);
    setAutoMutedByBrowser(false);
    setIsMuted(false);
    setAudioNotice(null);
    watchBufferRef.current = 0;

    setIsPlaying(true);

    if (recordedViewForRef.current !== video.id) {
      recordedViewForRef.current = video.id;
      onRecordViewAndAd(video.id, isMonetizedRef.current);
    }

    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = 0;
    }

    return () => {
      const el = videoElRef.current;
      if (el) {
        el.pause();
        el.currentTime = 0;
      }
    };
  }, [video.id]);

  // Reset scroll when expanding back to full watch page
  useEffect(() => {
    if (!isMini) {
      window.scrollTo({ top: 0, behavior: 'auto' });
      if (scrollAreaRef.current) {
        scrollAreaRef.current.scrollTop = 0;
      }
      setShowSpeedMenu(false);
    } else {
      setLandscapeRotated(false);
    }
  }, [isMini, video.id]);

  // Sync native video playback without blocking countdown or silent muting
  useEffect(() => {
    const el = videoElRef.current;
    if (!el || !hasNativeVideo || videoError) return;
    el.playbackRate = playbackRate;
    el.defaultMuted = false;
    el.volume = effectiveMuted ? 0 : Math.max(0.05, volume);
    el.muted = effectiveMuted;
    if (isPlaying) {
      el.play().catch(() => {
        if (!el.muted) {
          el.muted = true;
          setAutoMutedByBrowser(true);
          el.play().catch(() => setIsPlaying(false));
        } else {
          setIsPlaying(false);
        }
      });
    } else {
      el.pause();
    }
  }, [video.id, realVideoSrc, hasNativeVideo, videoError, playbackRate, effectiveMuted, volume, isPlaying]);

  // Synchronous user-gesture helpers so mobile browsers immediately allow sound
  const handleEnableSoundNow = () => {
    if (!hasNativeVideo || videoError) {
      showAudioHint('यह सैंपल प्रीव्यू है (बिना ऑडियो)। असली आवाज़ के लिए + बटन से अपना वीडियो अपलोड करें।');
      return;
    }
    const nextVol = volume <= 0.05 ? 1 : volume;
    setVolume(nextVol);
    setIsMuted(false);
    setAutoMutedByBrowser(false);
    setAudioNotice(null);
    const el = videoElRef.current;
    if (el) {
      el.defaultMuted = false;
      el.muted = false;
      el.volume = nextVol;
      if (isPlaying) {
        el.play().catch(() => {});
      }
    }
  };

  const handleToggleMute = () => {
    if (!hasNativeVideo || videoError) {
      showAudioHint('यह सैंपल प्रीव्यू है (बिना ऑडियो)। असली आवाज़ के लिए + बटन से अपना वीडियो अपलोड करें।');
      return;
    }
    if (effectiveMuted) {
      handleEnableSoundNow();
    } else {
      setIsMuted(true);
      setAutoMutedByBrowser(false);
      if (videoElRef.current) {
        videoElRef.current.muted = true;
      }
    }
  };

  const handleVolumeChange = (nextVol: number) => {
    const clamped = Math.max(0, Math.min(1, nextVol));
    setVolume(clamped);
    const shouldMute = clamped === 0;
    setIsMuted(shouldMute);
    setAutoMutedByBrowser(false);
    const el = videoElRef.current;
    if (el) {
      el.defaultMuted = false;
      el.muted = shouldMute;
      el.volume = clamped;
    }
  };

  const handleTogglePlayPause = () => {
    const nextPlaying = !isPlaying;
    setIsPlaying(nextPlaying);
    const el = videoElRef.current;
    if (!el || !hasNativeVideo || videoError) return;
    if (nextPlaying) {
      el.defaultMuted = false;
      el.muted = isMuted;
      el.volume = isMuted ? 0 : Math.max(0.05, volume);
      if (autoMutedByBrowser && !isMuted) {
        setAutoMutedByBrowser(false);
      }
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  };

  // Simulated timer fallback only if native media fails to decode
  useEffect(() => {
    if (hasNativeVideo && !videoError) return;
    if (!isPlaying) return;
    const interval = window.setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + 0.25 * playbackRate;
        if (next >= duration) {
          setIsPlaying(false);
          return duration;
        }
        return next;
      });
    }, 250);
    return () => window.clearInterval(interval);
  }, [hasNativeVideo, videoError, isPlaying, playbackRate, duration]);

  // Flush real watch time every 5 seconds
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      watchBufferRef.current += 5 * playbackRate;
      if (watchBufferRef.current >= 5) {
        onRecordWatchTime(video.id, watchBufferRef.current);
        watchBufferRef.current = 0;
      }
    }, 5000);
    return () => {
      window.clearInterval(timer);
      if (watchBufferRef.current > 0) {
        onRecordWatchTime(video.id, watchBufferRef.current);
        watchBufferRef.current = 0;
      }
    };
  }, [video.id, isPlaying, playbackRate]);

  // Native Fullscreen listener + orientation unlock on exit
  useEffect(() => {
    const onFsChange = () => {
      const fsActive = Boolean(document.fullscreenElement);
      setIsFullscreen(fsActive);
      if (!fsActive) {
        const orientation = screen.orientation as ScreenOrientation & {
          unlock?: () => void;
        };
        try {
          orientation?.unlock?.();
        } catch {
          // ignore
        }
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Spacebar play/pause + Escape exits rotated landscape overlay
  useEffect(() => {
    if (isMini) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.code === 'Escape' && landscapeRotated) {
        setLandscapeRotated(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMini, landscapeRotated]);

  const handleSeek = (nextTime: number) => {
    setCurrentTime(nextTime);
    if (videoElRef.current && hasNativeVideo && !videoError) {
      videoElRef.current.currentTime = nextTime;
    }
  };

  // Native fullscreen + try locking to landscape on phones
  const handleToggleFullscreen = async () => {
    if (landscapeRotated) {
      setLandscapeRotated(false);
      return;
    }
    const container = playerContainerRef.current;
    if (!container) return;
    try {
      if (!document.fullscreenElement) {
        await container.requestFullscreen();
        const orientation = screen.orientation as ScreenOrientation & {
          lock?: (mode: 'landscape' | 'portrait') => Promise<void>;
        };
        if (orientation?.lock && window.innerWidth < 1024) {
          orientation.lock('landscape').catch(() => {});
        }
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fallback to CSS landscape fullscreen on mobile WebViews
      setLandscapeRotated(true);
    }
  };

  // Manual phone-rotate button (works even if orientation lock is unsupported)
  const handleToggleLandscapeRotate = async () => {
    if (landscapeRotated) {
      setLandscapeRotated(false);
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
      return;
    }

    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (mode: 'landscape' | 'portrait') => Promise<void>;
    };

    try {
      if (playerContainerRef.current && !document.fullscreenElement) {
        await playerContainerRef.current.requestFullscreen();
      }
      if (orientation?.lock) {
        await orientation.lock('landscape');
        return;
      }
    } catch {
      // Fallback smoothly to CSS rotated landscape view
    }
    setLandscapeRotated(true);
  };

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth('कमेंट लिखने के लिए कृपया लॉगिन करें।');
      return;
    }
    const clean = commentText.trim();
    if (!clean) return;
    onAddComment(video.id, clean);
    setCommentText('');
  };

  const videoComments = comments.filter((c) => c.videoId === video.id);
  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  // Layout styles — exact real YouTube behavior!
  // On mobile Full mode: video fixed/locked at top (right under header), everything below scrolls independently!
  // On desktop Full mode: classic 2-column YouTube Watch Page!
  // On Mini mode: clean classic YouTube bottom mini-bar (mobile above bottom nav, desktop bottom-right corner)!
  const rootClass = isMini
    ? 'fixed bottom-[56px] md:bottom-4 left-2 right-2 md:left-auto md:right-4 md:w-[360px] z-40 bg-white dark:bg-[#1A1A1A] border border-neutral-200 dark:border-neutral-700 rounded-xl shadow-2xl overflow-hidden'
    : 'lg:max-w-[1440px] lg:mx-auto lg:px-6 lg:py-5 lg:pb-12 flex flex-col h-[calc(100dvh-3.5rem-55px)] md:h-[calc(100dvh-3.5rem)] lg:h-auto overflow-hidden lg:overflow-visible';

  const outerLayoutClass = isMini
    ? 'flex items-center gap-2.5 pr-1.5'
    : 'flex flex-col lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start h-full lg:h-auto min-h-0';

  const mainColClass = isMini
    ? 'flex items-center gap-2.5 flex-1 min-w-0'
    : 'flex flex-col lg:block lg:col-span-8 min-w-0 h-full lg:h-auto min-h-0';

  // Player shell handles full-screen CSS landscape rotation smoothly on portrait phones
  const playerShellStyle: React.CSSProperties | undefined =
    !isMini && landscapeRotated
      ? {
          position: 'fixed',
          top: '50%',
          left: '50%',
          width: '100dvh',
          height: '100dvw',
          transform: 'translate(-50%, -50%) rotate(90deg)',
          zIndex: 90,
          backgroundColor: '#000',
        }
      : undefined;

  const playerShellClass = isMini
    ? 'relative w-28 aspect-video shrink-0 bg-black overflow-hidden cursor-pointer'
    : landscapeRotated
    ? 'bg-black overflow-hidden select-none group'
    : 'relative shrink-0 w-full aspect-video bg-black lg:rounded-2xl overflow-hidden select-none group shadow-md';

  const isExpandedActive = isFullscreen || landscapeRotated;

  return (
    <div className={rootClass}>
      <div className={outerLayoutClass}>
        <div className={mainColClass}>
          {/* SINGLE PERSISTENT VIDEO PLAYER (never unmounts between Full <-> Mini!) */}
          <div
            ref={playerContainerRef}
            style={playerShellStyle}
            className={playerShellClass}
          >
            {hasNativeVideo && !videoError ? (
              <video
                key={`${video.id}_${realVideoSrc}`}
                ref={videoElRef}
                src={realVideoSrc}
                poster={thumbnailSrc || undefined}
                playsInline
                preload="auto"
                loop={Boolean(video.isSample)}
                onClick={() => {
                  if (isMini) {
                    onChangeMode('full');
                    return;
                  }
                  handleTogglePlayPause();
                }}
                onLoadedMetadata={(e) => {
                  const vidDur = e.currentTarget.duration;
                  if (Number.isFinite(vidDur) && vidDur > 0) setDuration(vidDur);
                  e.currentTarget.defaultMuted = false;
                  e.currentTarget.muted = effectiveMuted;
                  e.currentTarget.volume = effectiveMuted ? 0 : Math.max(0.05, volume);
                }}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                onEnded={() => setIsPlaying(false)}
                onError={() => setVideoError(true)}
                className="w-full h-full object-contain bg-black cursor-pointer"
              />
            ) : (
              <div
                onClick={() => {
                  if (isMini) {
                    onChangeMode('full');
                    return;
                  }
                  handleTogglePlayPause();
                }}
                className="relative w-full h-full overflow-hidden cursor-pointer"
              >
                {thumbnailSrc ? (
                  <img
                    src={thumbnailSrc}
                    alt={video.title}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover animate-ken-burns ${
                      !isPlaying ? 'animate-ken-burns-paused' : ''
                    }`}
                  />
                ) : (
                  <div
                    className={`relative w-full h-full bg-gradient-to-br ${video.accentGradient} overflow-hidden flex items-center justify-center p-4 sm:p-8 text-center`}
                  >
                    <div
                      className={`absolute -inset-12 bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,0.16),transparent_55%)] animate-ken-burns ${
                        !isPlaying ? 'animate-ken-burns-paused' : ''
                      }`}
                    />
                    {!isMini && (
                      <h2 className="relative z-10 text-lg sm:text-3xl font-bold text-white max-w-xl leading-snug drop-shadow">
                        {video.title}
                      </h2>
                    )}
                  </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25 pointer-events-none" />

                {!isMini && (
                  <div className="absolute top-3 left-3 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/60 text-white/90 text-[11px] font-medium backdrop-blur-sm pointer-events-none">
                    <VolumeX className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span>सैंपल प्रीव्यू · बिना ऑडियो</span>
                  </div>
                )}

                {!isPlaying && !isMini && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                    <div className="w-16 h-16 rounded-full bg-red-600/95 text-white flex items-center justify-center shadow-xl">
                      <Play className="w-7 h-7 fill-white ml-1" />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Slim progress bar on Mini-Player */}
            {isMini && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-white/25 pointer-events-none">
                <div className="h-full bg-red-600" style={{ width: `${progressPercent}%` }} />
              </div>
            )}

            {/* Top-right Minimize down arrow on Full mobile video (just like YouTube!) */}
            {!isMini && !isExpandedActive && (
              <button
                type="button"
                onClick={() => onChangeMode('mini')}
                className="lg:hidden absolute top-2.5 right-2.5 z-20 w-8 h-8 rounded-full bg-black/55 text-white flex items-center justify-center hover:bg-black/80 cursor-pointer"
                aria-label="Minimize to mini player"
                title="छोटा करें"
              >
                <ChevronDown className="w-5 h-5" />
              </button>
            )}

            {/* Floating Unmute button if browser auto-muted real video audio */}
            {!isMini && hasNativeVideo && !videoError && autoMutedByBrowser && (
              <button
                type="button"
                onClick={handleEnableSoundNow}
                className="absolute top-3 left-3 z-20 inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-semibold shadow-xl cursor-pointer transition-transform active:scale-95"
              >
                <VolumeX className="w-4 h-4 shrink-0" />
                <span>आवाज़ चालू करें</span>
              </button>
            )}

            {/* Temporary hint if user taps volume on a silent fallback preview */}
            {!isMini && audioNotice && (
              <div className="absolute top-12 left-3 right-3 sm:right-auto sm:max-w-sm z-30 rounded-xl bg-black/85 border border-white/15 px-3.5 py-2 text-xs text-white shadow-xl backdrop-blur-sm">
                {audioNotice}
              </div>
            )}

            {/* Full Player Controls Bar */}
            {!isMini && (
              <div className="absolute bottom-0 left-0 right-0 z-20 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-3 sm:px-4 pt-8 pb-2">
                <div className="relative flex items-center mb-1">
                  <div className="absolute left-0 right-0 h-1 bg-white/30 rounded-full overflow-hidden pointer-events-none">
                    <div
                      className="h-full bg-red-600"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(1, duration)}
                    step={0.1}
                    value={currentTime}
                    onChange={(e) => handleSeek(Number(e.target.value))}
                    className="player-range relative z-10 w-full h-4"
                    aria-label="Seek video"
                  />
                </div>

                <div className="flex items-center justify-between gap-2 text-white">
                  <div className="flex items-center gap-1 sm:gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={handleTogglePlayPause}
                      className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full hover:bg-white/15 transition-colors cursor-pointer"
                      aria-label={isPlaying ? 'Pause' : 'Play'}
                    >
                      {isPlaying ? (
                        <Pause className="w-5 h-5 fill-white" />
                      ) : (
                        <Play className="w-5 h-5 fill-white ml-0.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleToggleMute}
                      className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full hover:bg-white/15 transition-colors cursor-pointer"
                      aria-label={effectiveMuted || !hasNativeVideo ? 'Unmute' : 'Mute'}
                    >
                      {effectiveMuted || !hasNativeVideo || videoError ? (
                        <VolumeX className="w-5 h-5" />
                      ) : (
                        <Volume2 className="w-5 h-5" />
                      )}
                    </button>

                    {hasNativeVideo && !videoError && (
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={effectiveMuted ? 0 : volume}
                        onChange={(e) => handleVolumeChange(Number(e.target.value))}
                        className="hidden sm:block w-16 h-1 accent-white cursor-pointer"
                        aria-label="Volume"
                      />
                    )}

                    <span className="text-[11px] sm:text-xs font-mono tabular-nums text-white/90 whitespace-nowrap">
                      {formatDuration(currentTime)} / {formatDuration(duration)}
                    </span>
                  </div>

                  <div className="flex items-center gap-0.5 sm:gap-1 relative">
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setShowSpeedMenu((s) => !s)}
                        className="h-8 px-2 rounded-lg hover:bg-white/15 flex items-center gap-1 text-xs font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap"
                        aria-label="Playback speed"
                      >
                        <Gauge className="w-4 h-4" />
                        <span>{playbackRate}x</span>
                      </button>

                      {showSpeedMenu && (
                        <div className="absolute right-0 bottom-10 w-28 rounded-xl bg-neutral-900/95 border border-white/15 shadow-2xl py-1 overflow-hidden">
                          <p className="px-3 py-1 text-[10px] text-neutral-400 font-medium border-b border-white/10">
                            स्पीड (Speed)
                          </p>
                          {SPEED_OPTIONS.map((spd) => (
                            <button
                              key={spd}
                              type="button"
                              onClick={() => {
                                setPlaybackRate(spd);
                                setShowSpeedMenu(false);
                              }}
                              className={`w-full px-3 py-1.5 text-left text-xs font-mono flex items-center justify-between hover:bg-white/10 cursor-pointer ${
                                playbackRate === spd
                                  ? 'text-red-400 font-semibold'
                                  : 'text-white'
                              }`}
                            >
                              <span>{spd === 1 ? '1x (Normal)' : `${spd}x`}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Rotate / Landscape phone button */}
                    <button
                      type="button"
                      onClick={handleToggleLandscapeRotate}
                      className={`w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full hover:bg-white/15 transition-colors cursor-pointer ${
                        landscapeRotated ? 'text-red-400' : 'text-white'
                      }`}
                      title="फ़ोन लिटाकर / आड़ा (Landscape) देखें"
                      aria-label="Rotate video landscape"
                    >
                      <RotateCw className="w-4 h-4" />
                    </button>

                    {/* Fullscreen */}
                    <button
                      type="button"
                      onClick={handleToggleFullscreen}
                      className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full hover:bg-white/15 transition-colors cursor-pointer"
                      aria-label={isExpandedActive ? 'Exit fullscreen' : 'Fullscreen'}
                    >
                      {isExpandedActive ? (
                        <Minimize className="w-5 h-5" />
                      ) : (
                        <Maximize className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* MINI-PLAYER Compact Info & Controls */}
          {isMini && (
            <>
              <button
                type="button"
                onClick={() => onChangeMode('full')}
                className="flex-1 min-w-0 text-left py-2 cursor-pointer focus:outline-none"
              >
                <p className="text-xs font-semibold text-neutral-950 dark:text-white truncate">
                  {video.title}
                </p>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                  {channel?.name || 'Creator'}
                </p>
              </button>

              <div className="flex items-center shrink-0">
                <button
                  type="button"
                  onClick={handleTogglePlayPause}
                  className="w-9 h-9 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-center text-neutral-900 dark:text-white cursor-pointer"
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                >
                  {isPlaying ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onChangeMode('closed')}
                  className="w-9 h-9 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-center text-neutral-600 dark:text-neutral-300 cursor-pointer"
                  aria-label="Close mini player"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </>
          )}

          {/* INDEPENDENTLY SCROLLING CONTENT BELOW VIDEO (real YouTube mobile behavior!) */}
          {!isMini && (
            <div
              ref={scrollAreaRef}
              className="flex-1 overflow-y-auto lg:overflow-visible px-3 sm:px-4 lg:px-0 pt-3.5 pb-10 lg:pb-0 space-y-3"
            >
              <h1 className="text-base sm:text-xl font-bold text-neutral-950 dark:text-white leading-snug">
                {video.title}
              </h1>

              {/* Channel + Subscribe */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => channel && onOpenChannel(channel.id)}
                    className="shrink-0 cursor-pointer"
                  >
                    <Avatar
                      name={channel?.name || 'C'}
                      src={channel?.avatarUrl}
                      color={channel?.avatarColor}
                      size="md"
                    />
                  </button>
                  <div className="min-w-0 flex-1 sm:flex-initial">
                    <button
                      type="button"
                      onClick={() => channel && onOpenChannel(channel.id)}
                      className="flex items-center gap-1 font-bold text-[15px] text-neutral-950 dark:text-white truncate hover:text-red-600 transition-colors cursor-pointer"
                    >
                      <span className="truncate">{channel?.name || 'Creator'}</span>
                      {channel?.isVerified && (
                        <CheckCircle2 className="w-4 h-4 text-neutral-500 dark:text-neutral-400 shrink-0" />
                      )}
                    </button>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 tabular-nums">
                      {formatCount(channel?.subscribersCount || 0)} सब्सक्राइबर्स
                    </p>
                  </div>

                  {channel && currentUser?.id !== channel.id && (
                    <button
                      type="button"
                      onClick={() => onToggleSubscribe(channel.id)}
                      className={`ml-2 h-9 px-4 rounded-full text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isSubscribed
                          ? 'bg-neutral-200 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 hover:bg-neutral-300 dark:hover:bg-neutral-700'
                          : 'bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 hover:bg-neutral-800 dark:hover:bg-neutral-200'
                      }`}
                    >
                      {isSubscribed ? 'सब्सक्राइब किया ✓' : 'सब्सक्राइब करें'}
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                  <div className="flex items-center rounded-full bg-neutral-100 dark:bg-neutral-800/90 overflow-hidden shrink-0">
                    <button
                      type="button"
                      onClick={() => onReact(video.id, 'like')}
                      className={`h-9 px-3.5 flex items-center gap-1.5 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        userReaction === 'like'
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-neutral-800 dark:text-neutral-200 hover:bg-neutral-200/70 dark:hover:bg-neutral-700/70'
                      }`}
                    >
                      <ThumbsUp
                        className={`w-4 h-4 ${userReaction === 'like' ? 'fill-current' : ''}`}
                      />
                      <span className="tabular-nums">{formatCount(video.likes)}</span>
                    </button>
                    <div className="w-px h-5 bg-neutral-300 dark:bg-neutral-700" />
                    <button
                      type="button"
                      onClick={() => onReact(video.id, 'dislike')}
                      className={`h-9 px-3 flex items-center gap-1 text-sm font-semibold transition-colors cursor-pointer ${
                        userReaction === 'dislike'
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-neutral-800 dark:text-neutral-200 hover:bg-neutral-200/70 dark:hover:bg-neutral-700/70'
                      }`}
                      aria-label="Dislike"
                    >
                      <ThumbsDown
                        className={`w-4 h-4 ${userReaction === 'dislike' ? 'fill-current' : ''}`}
                      />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onShare(video)}
                    className="h-9 px-4 rounded-full bg-neutral-100 dark:bg-neutral-800/90 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-900 dark:text-neutral-100 text-sm font-semibold flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer whitespace-nowrap"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>शेयर</span>
                  </button>
                </div>
              </div>

              {/* Description Box */}
              <div className="rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200/70 dark:border-neutral-800 p-3.5 text-sm">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-semibold text-neutral-900 dark:text-white tabular-nums">
                  <span>{formatViews(video.views)} views</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatRelativeTime(video.createdAt)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{video.category}</span>
                  {isMonetized && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                        विज्ञापन सक्रिय (Monetized)
                      </span>
                    </>
                  )}
                </div>
                <p
                  className={`mt-2 text-neutral-700 dark:text-neutral-300 leading-relaxed whitespace-pre-line ${
                    descExpanded ? '' : 'line-clamp-2'
                  }`}
                >
                  {video.description || 'इस वीडियो के लिए कोई विवरण नहीं जोड़ा गया है।'}
                </p>
                <button
                  type="button"
                  onClick={() => setDescExpanded((e) => !e)}
                  className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-neutral-900 dark:text-neutral-100 hover:underline cursor-pointer"
                >
                  <span>{descExpanded ? 'कम दिखाएं' : 'और पढ़ें'}</span>
                  {descExpanded ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              {/* Comment Box */}
              <section className="pt-2">
                <h2 className="text-sm sm:text-base font-bold text-neutral-950 dark:text-white mb-3 tabular-nums">
                  {videoComments.length} कमेंट्स (Comments)
                </h2>

                <form onSubmit={handleSubmitComment} className="flex items-start gap-3 mb-5">
                  <Avatar
                    name={currentUser?.name || 'Guest'}
                    src={currentUser?.avatarUrl}
                    color={currentUser?.avatarColor || '#525252'}
                    size="sm"
                    className="mt-1"
                  />
                  <div className="flex-1 min-w-0">
                    <input
                      type="text"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder={
                        currentUser
                          ? 'अपना कमेंट यहाँ लिखें...'
                          : 'कमेंट लिखने के लिए लॉगिन करें...'
                      }
                      className="w-full pb-2 pt-1 bg-transparent border-b border-neutral-300 dark:border-neutral-700 focus:border-neutral-950 dark:focus:border-white text-sm text-neutral-950 dark:text-white placeholder:text-neutral-500 focus:outline-none transition-colors"
                    />
                    <div className="flex justify-end mt-2">
                      <button
                        type="submit"
                        disabled={Boolean(currentUser && !commentText.trim())}
                        className="inline-flex items-center gap-1.5 h-8 px-4 rounded-full bg-red-600 hover:bg-red-700 disabled:bg-neutral-300 dark:disabled:bg-neutral-800 disabled:text-neutral-500 text-white text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{currentUser ? 'कमेंट भेजें' : 'लॉगिन करें'}</span>
                      </button>
                    </div>
                  </div>
                </form>

                <div className="space-y-4">
                  {videoComments.length === 0 ? (
                    <p className="text-sm text-neutral-500 dark:text-neutral-400 py-2">
                      अभी तक कोई कमेंट नहीं है। पहला कमेंट आप लिखिए!
                    </p>
                  ) : (
                    videoComments.map((cmt) => {
                      const author = usersById.get(cmt.userId);
                      const canDelete =
                        currentUser?.id === cmt.userId || currentUser?.id === video.channelId;
                      return (
                        <div key={cmt.id} className="flex items-start gap-3">
                          <Avatar
                            name={author?.name || 'User'}
                            src={author?.avatarUrl}
                            color={author?.avatarColor || '#525252'}
                            size="sm"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 text-xs">
                              <span className="font-semibold text-neutral-950 dark:text-white">
                                {author?.name || 'YouTube Imran User'}
                              </span>
                              <span className="text-neutral-500 dark:text-neutral-400">
                                {formatRelativeTime(cmt.createdAt)}
                              </span>
                            </div>
                            <p className="mt-1 text-sm text-neutral-800 dark:text-neutral-200 leading-relaxed break-words">
                              {cmt.text}
                            </p>
                          </div>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => onDeleteComment(cmt.id)}
                              className="p-1.5 text-neutral-400 hover:text-red-600 transition-colors cursor-pointer"
                              aria-label="Delete comment"
                              title="हटाएँ"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </section>

              {/* Mobile / Tablet Up Next list scrolls cleanly underneath the pinned video just like real YouTube! */}
              <section className="lg:hidden pt-5 border-t border-neutral-200 dark:border-neutral-800 space-y-5">
                <h2 className="text-sm font-bold text-neutral-950 dark:text-white">
                  अगले वीडियो (Up Next)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-6">
                  {upNextVideos.map((next) => (
                    <VideoCard
                      key={next.id}
                      video={next}
                      channel={usersById.get(next.channelId)}
                      onPlay={onPlayVideo}
                      onOpenChannel={onOpenChannel}
                    />
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>

        {/* Desktop Right Sidebar: Up Next */}
        {!isMini && (
          <aside className="hidden lg:block lg:col-span-4 space-y-3">
            <h2 className="text-sm font-bold text-neutral-900 dark:text-white pb-1 border-b border-neutral-200 dark:border-neutral-800">
              अगला वीडियो (Up Next)
            </h2>
            <div className="flex flex-col gap-3.5">
              {upNextVideos.map((next) => (
                <VideoCard
                  key={next.id}
                  video={next}
                  channel={usersById.get(next.channelId)}
                  onPlay={onPlayVideo}
                  onOpenChannel={onOpenChannel}
                  compact
                />
              ))}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};
