import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { UserChannel, VideoItem } from '../types';
import { formatDuration, formatRelativeTime, formatViews } from '../lib/format';
import { Avatar } from './Avatar';
import { VideoThumbnail } from './VideoThumbnail';

interface VideoCardProps {
  video: VideoItem;
  channel: UserChannel | undefined;
  onPlay: (videoId: string) => void;
  onOpenChannel: (channelId: string) => void;
  compact?: boolean;
}

export const VideoCard: React.FC<VideoCardProps> = ({
  video,
  channel,
  onPlay,
  onOpenChannel,
  compact = false,
}) => {
  if (compact) {
    return (
      <article className="group flex gap-2.5 cursor-pointer" onClick={() => onPlay(video.id)}>
        <div className="relative w-40 shrink-0 aspect-video rounded-lg overflow-hidden bg-neutral-200 dark:bg-neutral-800">
          <VideoThumbnail video={video} />
          <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/80 text-white text-[11px] font-mono tabular-nums leading-none">
            {formatDuration(video.durationSeconds)}
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-[13px] font-semibold text-neutral-900 dark:text-neutral-100 line-clamp-2 leading-snug group-hover:text-red-600 transition-colors">
            {video.title}
          </h3>
          <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400 truncate flex items-center gap-1">
            <span className="truncate">{channel?.name || 'Creator'}</span>
            {channel?.isVerified && (
              <CheckCircle2 className="w-3 h-3 text-neutral-500 dark:text-neutral-400 shrink-0" />
            )}
          </p>
          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5 tabular-nums">
            {formatViews(video.views)} views · {formatRelativeTime(video.createdAt)}
          </p>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col">
      <button
        type="button"
        onClick={() => onPlay(video.id)}
        className="relative w-full aspect-video rounded-xl overflow-hidden bg-neutral-200 dark:bg-neutral-800 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
      >
        <VideoThumbnail video={video} showPlayHint />
        <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-white text-[11px] font-mono tabular-nums leading-none">
          {formatDuration(video.durationSeconds)}
        </span>
      </button>

      <div className="flex gap-3 mt-3">
        <button
          type="button"
          onClick={() => channel && onOpenChannel(channel.id)}
          className="shrink-0 mt-0.5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600 rounded-full"
          aria-label={`Open ${channel?.name || 'channel'}`}
        >
          <Avatar
            name={channel?.name || 'C'}
            src={channel?.avatarUrl}
            color={channel?.avatarColor || '#DC2626'}
            size="sm"
          />
        </button>

        <div className="flex-1 min-w-0">
          <button
            type="button"
            onClick={() => onPlay(video.id)}
            className="text-left w-full cursor-pointer focus:outline-none"
          >
            <h3 className="text-[15px] font-semibold text-neutral-900 dark:text-neutral-100 line-clamp-2 leading-snug group-hover:text-red-600 transition-colors">
              {video.title}
            </h3>
          </button>

          <button
            type="button"
            onClick={() => channel && onOpenChannel(channel.id)}
            className="mt-1 flex items-center gap-1 text-[13px] text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer max-w-full"
          >
            <span className="truncate">{channel?.name || 'Creator'}</span>
            {channel?.isVerified && (
              <CheckCircle2 className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400 shrink-0" />
            )}
          </button>

          <div className="text-[12px] text-neutral-500 dark:text-neutral-400 tabular-nums mt-0.5 flex flex-wrap items-center gap-x-1.5">
            <span>{formatViews(video.views)} views</span>
            <span aria-hidden="true">·</span>
            <span>{formatRelativeTime(video.createdAt)}</span>
            <span aria-hidden="true">·</span>
            <span>{video.category}</span>
          </div>
        </div>
      </div>
    </article>
  );
};
