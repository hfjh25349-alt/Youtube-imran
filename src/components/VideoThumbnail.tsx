import React, { useState } from 'react';
import {
  Play,
  Gamepad2,
  Music,
  Cpu,
  Utensils,
  Compass,
  Laugh,
  BookOpen,
  Dumbbell,
} from 'lucide-react';
import { VideoItem } from '../types';
import { useMediaUrl } from '../hooks/useMediaUrl';

interface VideoThumbnailProps {
  video: VideoItem;
  className?: string;
  showPlayHint?: boolean;
  isVertical?: boolean;
}

const CATEGORY_ICON_MAP = {
  Tech: Cpu,
  Gaming: Gamepad2,
  Music: Music,
  Comedy: Laugh,
  Vlogs: Compass,
  Cooking: Utensils,
  Education: BookOpen,
  Fitness: Dumbbell,
} as const;

export const VideoThumbnail: React.FC<VideoThumbnailProps> = ({
  video,
  className = '',
  showPlayHint = false,
  isVertical = false,
}) => {
  const [imgError, setImgError] = useState(false);
  const resolvedUrl = useMediaUrl(
    video.hasThumbnailBlob ? `thumb_${video.id}` : null,
    video.thumbnailUrl || ''
  );

  const CategoryIcon = CATEGORY_ICON_MAP[video.category] || Play;

  if (resolvedUrl && !imgError) {
    return (
      <div className={`relative w-full h-full overflow-hidden bg-neutral-900 ${className}`}>
        <img
          src={resolvedUrl}
          alt={video.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {showPlayHint && (
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors flex items-center justify-center">
            <div className="w-12 h-12 rounded-full bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <Play className="w-5 h-5 fill-white ml-0.5" />
            </div>
          </div>
        )}
      </div>
    );
  }

  // Intentional editorial typographic poster fallback for items without image URL
  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-gradient-to-br ${video.accentGradient} ${className}`}
    >
      {/* Subtle geometric studio rings */}
      <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full border border-white/10" />
      <div className="absolute -left-10 -bottom-14 w-44 h-44 rounded-full bg-white/[0.04]" />

      <div
        className={`relative z-10 w-full h-full flex flex-col justify-between ${
          isVertical ? 'p-4' : 'p-4 sm:p-5'
        }`}
      >
        <div className="flex items-center gap-2 text-white/80 text-xs font-medium">
          <CategoryIcon className="w-4 h-4 shrink-0" />
          <span>{video.category}</span>
        </div>

        <div className="space-y-2">
          <p
            className={`font-bold text-white leading-snug line-clamp-3 drop-shadow-sm ${
              isVertical ? 'text-base' : 'text-sm sm:text-base max-w-[92%]'
            }`}
          >
            {video.title}
          </p>
        </div>
      </div>

      {showPlayHint && (
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
          <div className="w-11 h-11 rounded-full bg-red-600/90 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-md">
            <Play className="w-4 h-4 fill-white ml-0.5" />
          </div>
        </div>
      )}
    </div>
  );
};
