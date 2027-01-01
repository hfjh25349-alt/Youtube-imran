import React from 'react';
import { Users } from 'lucide-react';
import { UserChannel, VideoItem } from '../types';
import { Avatar } from './Avatar';
import { VideoCard } from './VideoCard';

interface SubscriptionsViewProps {
  currentUser: UserChannel | null;
  subscribedChannels: UserChannel[];
  allChannels: UserChannel[];
  videos: VideoItem[];
  onPlayVideo: (videoId: string) => void;
  onOpenChannel: (channelId: string) => void;
  onOpenAuth: () => void;
  onToggleSubscribe: (channelId: string) => void;
}

export const SubscriptionsView: React.FC<SubscriptionsViewProps> = ({
  currentUser,
  subscribedChannels,
  allChannels,
  videos,
  onPlayVideo,
  onOpenChannel,
  onOpenAuth,
  onToggleSubscribe,
}) => {
  const usersById = new Map(allChannels.map((u) => [u.id, u]));
  const subIds = new Set(subscribedChannels.map((c) => c.id));
  const feedVideos = videos.filter((v) => subIds.has(v.channelId) && v.type === 'video');

  if (!currentUser) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center mx-auto">
          <Users className="w-8 h-8 text-neutral-500" />
        </div>
        <h2 className="text-xl font-bold text-neutral-950 dark:text-white">
          अपने पसंदीदा चैनल न चूकें
        </h2>
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          लॉगिन करें ताकि आप जिन चैनलों को सब्सक्राइब करते हैं उनके नए वीडियो यहाँ सबसे पहले देख सकें।
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="h-10 px-6 rounded-full bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer"
        >
          लॉगिन / अकाउंट बनाएं
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-5 pb-24 md:pb-12 space-y-6">
      <h1 className="text-xl font-extrabold text-neutral-950 dark:text-white">
        सब्सक्रिप्शन (Subscriptions)
      </h1>

      {subscribedChannels.length === 0 ? (
        <div className="space-y-6">
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            आपने अभी तक किसी चैनल को सब्सक्राइब नहीं किया है। नीचे कुछ लोकप्रिय क्रिएटर्स को सब्सक्राइब करें:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {allChannels
              .filter((c) => c.id !== currentUser.id)
              .map((ch) => (
                <div
                  key={ch.id}
                  className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] p-5 flex flex-col items-center text-center gap-3"
                >
                  <button
                    type="button"
                    onClick={() => onOpenChannel(ch.id)}
                    className="cursor-pointer"
                  >
                    <Avatar
                      name={ch.name}
                      src={ch.avatarUrl}
                      color={ch.avatarColor}
                      size="lg"
                    />
                  </button>
                  <div className="min-w-0 w-full">
                    <button
                      type="button"
                      onClick={() => onOpenChannel(ch.id)}
                      className="font-bold text-sm text-neutral-950 dark:text-white truncate hover:text-red-600 cursor-pointer block w-full"
                    >
                      {ch.name}
                    </button>
                    <p className="text-xs text-neutral-500 mt-0.5 tabular-nums">
                      {ch.subscribersCount.toLocaleString('en-IN')} सब्सक्राइबर्स
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleSubscribe(ch.id)}
                    className="h-9 px-5 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold hover:bg-neutral-800 dark:hover:bg-neutral-200 cursor-pointer"
                  >
                    सब्सक्राइब करें
                  </button>
                </div>
              ))}
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-4 overflow-x-auto no-scrollbar pb-2">
            {subscribedChannels.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => onOpenChannel(ch.id)}
                className="flex flex-col items-center gap-1.5 w-16 shrink-0 cursor-pointer group"
              >
                <Avatar
                  name={ch.name}
                  src={ch.avatarUrl}
                  color={ch.avatarColor}
                  size="md"
                  className="group-hover:ring-2 group-hover:ring-red-600 transition-all"
                />
                <span className="text-[11px] font-medium text-neutral-700 dark:text-neutral-300 truncate w-full text-center">
                  {ch.name.split(' ')[0]}
                </span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
            {feedVideos.map((v) => (
              <VideoCard
                key={v.id}
                video={v}
                channel={usersById.get(v.channelId)}
                onPlay={onPlayVideo}
                onOpenChannel={onOpenChannel}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};
