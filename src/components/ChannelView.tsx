import React, { useState } from 'react';
import { ArrowLeft, BadgeCheck } from 'lucide-react';
import { UserChannel, VideoItem } from '../types';
import { formatCount, formatWatchHours } from '../lib/format';
import { Avatar } from './Avatar';
import { VideoCard } from './VideoCard';
import { VideoThumbnail } from './VideoThumbnail';

interface ChannelViewProps {
  channel: UserChannel;
  videos: VideoItem[];
  currentUserId?: string;
  isSubscribed: boolean;
  onBack: () => void;
  onToggleSubscribe: (channelId: string) => void;
  onPlayVideo: (videoId: string) => void;
  onPlayShort: (shortId: string) => void;
}

export const ChannelView: React.FC<ChannelViewProps> = ({
  channel,
  videos,
  currentUserId,
  isSubscribed,
  onBack,
  onToggleSubscribe,
  onPlayVideo,
  onPlayShort,
}) => {
  const [tab, setTab] = useState<'videos' | 'shorts' | 'about'>('videos');
  const chVideos = videos.filter((v) => v.channelId === channel.id && v.type === 'video');
  const chShorts = videos.filter((v) => v.channelId === channel.id && v.type === 'short');

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 py-5 pb-24 md:pb-12 space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>वापस जाएं</span>
      </button>

      <div className="rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414]">
        <div className={`h-28 sm:h-40 bg-gradient-to-r ${channel.bannerGradient}`} />
        <div className="px-4 sm:px-6 pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-8 sm:-mt-10">
          <div className="flex items-end gap-4 min-w-0">
            <div className="ring-4 ring-white dark:ring-[#141414] rounded-full">
              <Avatar
                name={channel.name}
                src={channel.avatarUrl}
                color={channel.avatarColor}
                size="xl"
              />
            </div>
            <div className="pb-1 min-w-0">
              <h1 className="text-xl sm:text-2xl font-extrabold text-neutral-950 dark:text-white flex items-center gap-1.5 truncate">
                <span className="truncate">{channel.name}</span>
                {(channel.isVerified || channel.monetizationStatus === 'monetized') && (
                  <BadgeCheck className="w-5 h-5 text-red-600 shrink-0" />
                )}
              </h1>
              <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 tabular-nums">
                {channel.handle} · {formatCount(channel.subscribersCount)} सब्सक्राइबर्स ·{' '}
                {chVideos.length + chShorts.length} वीडियो
              </p>
            </div>
          </div>

          {currentUserId !== channel.id && (
            <button
              type="button"
              onClick={() => onToggleSubscribe(channel.id)}
              className={`h-10 px-6 rounded-full text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isSubscribed
                  ? 'bg-neutral-200 dark:bg-neutral-800 text-neutral-900 dark:text-white'
                  : 'bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 hover:bg-neutral-800 dark:hover:bg-neutral-200'
              }`}
            >
              {isSubscribed ? 'सब्सक्राइब किया ✓' : 'सब्सक्राइब करें'}
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 border-b border-neutral-200 dark:border-neutral-800">
        {(['videos', 'shorts', 'about'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
              tab === t
                ? 'border-red-600 text-neutral-950 dark:text-white'
                : 'border-transparent text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            {t === 'videos'
              ? `वीडियो (${chVideos.length})`
              : t === 'shorts'
              ? `शॉर्ट्स (${chShorts.length})`
              : 'जानकारी (About)'}
          </button>
        ))}
      </div>

      {tab === 'videos' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-8">
          {chVideos.length === 0 ? (
            <p className="text-sm text-neutral-500 col-span-full py-8">
              इस चैनल पर अभी कोई लंबा वीडियो नहीं है।
            </p>
          ) : (
            chVideos.map((v) => (
              <VideoCard
                key={v.id}
                video={v}
                channel={channel}
                onPlay={onPlayVideo}
                onOpenChannel={() => {}}
              />
            ))
          )}
        </div>
      )}

      {tab === 'shorts' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
          {chShorts.length === 0 ? (
            <p className="text-sm text-neutral-500 col-span-full py-8">
              इस चैनल पर अभी कोई Short नहीं है।
            </p>
          ) : (
            chShorts.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onPlayShort(s.id)}
                className="group relative aspect-[9/16] rounded-xl overflow-hidden bg-neutral-900 text-left cursor-pointer"
              >
                <VideoThumbnail video={s} isVertical />
                <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/85 via-black/40 to-transparent">
                  <p className="text-xs font-semibold text-white line-clamp-2">{s.title}</p>
                </div>
              </button>
            ))
          )}
        </div>
      )}

      {tab === 'about' && (
        <div className="max-w-2xl space-y-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] p-6 text-sm">
          <div>
            <h3 className="font-bold text-neutral-950 dark:text-white mb-1">विवरण</h3>
            <p className="text-neutral-700 dark:text-neutral-300 leading-relaxed">{channel.bio}</p>
          </div>
          <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 flex flex-wrap gap-x-8 gap-y-2 text-neutral-600 dark:text-neutral-400 tabular-nums">
            <span>कुल वॉच टाइम: {formatWatchHours(channel.watchTimeSeconds)} घंटे</span>
            <span>
              मोनेटाइजेशन:{' '}
              {channel.monetizationStatus === 'monetized' ? 'सक्रिय (Monetized)' : 'जल्द आ रहा है'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
