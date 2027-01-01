import React, { useState } from 'react';
import { X, Upload, Film, Video, Image as ImageIcon } from 'lucide-react';
import { CATEGORIES, VideoCategory, VideoItem, VideoType } from '../types';
import { extractVideoMetadata, fileToDataUrl, formatDuration } from '../lib/format';
import { saveMediaBlob } from '../lib/localDb';

interface UploadModalProps {
  channelId: string;
  onClose: () => void;
  onUploaded: (video: VideoItem) => void;
}

const ACCENT_GRADIENTS = [
  'from-red-950 via-neutral-900 to-zinc-900',
  'from-teal-950 via-slate-900 to-neutral-950',
  'from-amber-950 via-stone-900 to-neutral-950',
  'from-indigo-950 via-slate-900 to-neutral-950',
];

export const UploadModal: React.FC<UploadModalProps> = ({
  channelId,
  onClose,
  onUploaded,
}) => {
  const [type, setType] = useState<VideoType>('video');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Exclude<VideoCategory, 'All'>>('Tech');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrlFallback, setVideoUrlFallback] = useState('');
  const [thumbFile, setThumbFile] = useState<File | null>(null);
  const [thumbPreview, setThumbPreview] = useState('');
  const [detectedDuration, setDetectedDuration] = useState<number>(60);
  const [autoThumbBlob, setAutoThumbBlob] = useState<Blob | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleVideoFileChange = async (file: File | null) => {
    setVideoFile(file);
    setError('');
    if (!file) return;
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '));
    }
    const { durationSeconds, thumbnailBlob } = await extractVideoMetadata(file);
    setDetectedDuration(durationSeconds);
    if (thumbnailBlob && !thumbFile) {
      setAutoThumbBlob(thumbnailBlob);
      setThumbPreview(URL.createObjectURL(thumbnailBlob));
    }
    if (durationSeconds <= 60) {
      setType('short');
    }
  };

  const handleThumbFileChange = (file: File | null) => {
    setThumbFile(file);
    if (file) {
      setThumbPreview(URL.createObjectURL(file));
    } else if (autoThumbBlob) {
      setThumbPreview(URL.createObjectURL(autoThumbBlob));
    } else {
      setThumbPreview('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('कृपया वीडियो का टाइटल (Title) लिखें।');
      return;
    }

    if (!videoFile && !videoUrlFallback.trim()) {
      setError('कृपया अपने डिवाइस से कोई वीडियो फ़ाइल चुनें या वीडियो URL डालें।');
      return;
    }

    setIsSubmitting(true);
    try {
      const id = `vid_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      let hasVideoBlob = false;
      let hasThumbnailBlob = false;
      let thumbnailDataUrl = '';

      // Store real video & thumbnail directly in IndexedDB so upload never fails on Firebase Storage
      if (videoFile) {
        await saveMediaBlob(`vid_${id}`, videoFile);
        hasVideoBlob = true;
      }

      const finalThumb = thumbFile || autoThumbBlob;
      if (finalThumb) {
        await saveMediaBlob(`thumb_${id}`, finalThumb);
        hasThumbnailBlob = true;
        // Compact thumbnail copy for immediate preview across devices if small (< 200KB)
        if (finalThumb.size <= 200 * 1024) {
          try {
            thumbnailDataUrl = await fileToDataUrl(finalThumb);
          } catch {
            thumbnailDataUrl = '';
          }
        }
      }

      const newVideo: VideoItem = {
        id,
        channelId,
        title: title.trim(),
        description: description.trim(),
        category,
        type,
        durationSeconds: Math.max(5, detectedDuration),
        views: 1,
        likes: 0,
        dislikes: 0,
        watchTimeSeconds: 0,
        adRevenue: 0,
        thumbnailUrl: thumbnailDataUrl,
        hasThumbnailBlob,
        hasVideoBlob,
        videoUrl: videoUrlFallback.trim() || undefined,
        isSample: false,
        accentGradient: ACCENT_GRADIENTS[Math.floor(Math.random() * ACCENT_GRADIENTS.length)],
        createdAt: Date.now(),
      };

      onUploaded(newVideo);
      onClose();
    } catch {
      setError('वीडियो सेव करने में समस्या आई। कृपया थोड़ी छोटी फ़ाइल चुनकर फिर कोशिश करें।');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[92vh] bg-white dark:bg-neutral-900 rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-neutral-200 dark:border-neutral-800"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-200 dark:border-neutral-800">
          <h2 className="text-lg font-bold text-neutral-950 dark:text-white">
            नया वीडियो अपलोड करें
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-center cursor-pointer"
            aria-label="Close upload modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Type Switcher */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-neutral-100 dark:bg-neutral-800 rounded-xl">
            <button
              type="button"
              onClick={() => setType('video')}
              className={`h-10 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                type === 'video'
                  ? 'bg-white dark:bg-neutral-950 text-neutral-950 dark:text-white shadow-sm'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              <Video className="w-4 h-4" />
              <span>लंबा वीडियो (16:9)</span>
            </button>
            <button
              type="button"
              onClick={() => setType('short')}
              className={`h-10 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                type === 'short'
                  ? 'bg-white dark:bg-neutral-950 text-neutral-950 dark:text-white shadow-sm'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              <Film className="w-4 h-4 text-red-600" />
              <span>Short (9:16)</span>
            </button>
          </div>

          {/* Video File Picker */}
          <div>
            <label className="block text-sm font-semibold text-neutral-800 dark:text-neutral-200 mb-1.5">
              वीडियो फ़ाइल चुनें (MP4, WebM, MOV)
            </label>
            <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-neutral-300 dark:border-neutral-700 hover:border-red-500 rounded-xl p-5 text-center cursor-pointer transition-colors bg-neutral-50 dark:bg-neutral-950/60">
              <Upload className="w-7 h-7 text-red-600" />
              {videoFile ? (
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-neutral-900 dark:text-white truncate max-w-xs">
                    {videoFile.name}
                  </p>
                  <p className="text-xs text-neutral-500 tabular-nums">
                    {(videoFile.size / (1024 * 1024)).toFixed(1)} MB · अवधि:{' '}
                    {formatDuration(detectedDuration)}
                  </p>
                </div>
              ) : (
                <div>
                  <p className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
                    मोबाइल या कंप्यूटर से वीडियो चुनें
                  </p>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    वीडियो सीधे ऐप में सेव होकर तुरंत चलेगा (बिना Storage एरर के)
                  </p>
                </div>
              )}
              <input
                type="file"
                accept="video/*"
                className="hidden"
                onChange={(e) => handleVideoFileChange(e.target.files?.[0] || null)}
              />
            </label>

            <input
              type="url"
              value={videoUrlFallback}
              onChange={(e) => setVideoUrlFallback(e.target.value)}
              placeholder="या सीधे वीडियो URL पेस्ट करें (वैकल्पिक)"
              className="mt-2 w-full h-9 px-3 rounded-lg bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 text-xs text-neutral-900 dark:text-white focus:outline-none focus:border-red-600"
            />
          </div>

          {/* Thumbnail Picker */}
          <div>
            <label className="block text-sm font-semibold text-neutral-800 dark:text-neutral-200 mb-1.5">
              थंबनेल फोटो (Thumbnail)
            </label>
            <div className="flex items-center gap-3">
              <div
                className={`relative rounded-xl overflow-hidden bg-neutral-200 dark:bg-neutral-800 shrink-0 flex items-center justify-center ${
                  type === 'short' ? 'w-16 h-24' : 'w-28 h-16'
                }`}
              >
                {thumbPreview ? (
                  <img
                    src={thumbPreview}
                    alt="Thumbnail preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <ImageIcon className="w-5 h-5 text-neutral-400" />
                )}
              </div>
              <label className="flex-1 h-10 px-4 rounded-xl border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-center gap-2 text-sm font-medium text-neutral-800 dark:text-neutral-200 cursor-pointer transition-colors">
                <ImageIcon className="w-4 h-4" />
                <span>{thumbFile ? 'दूसरा थंबनेल चुनें' : 'कस्टम थंबनेल अपलोड करें'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleThumbFileChange(e.target.files?.[0] || null)}
                />
              </label>
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-sm font-semibold text-neutral-800 dark:text-neutral-200 mb-1">
              टाइटल (Title) *
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="वीडियो का आकर्षक टाइटल लिखें..."
              className="w-full h-10 px-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 text-sm text-neutral-950 dark:text-white focus:outline-none focus:border-red-600"
            />
          </div>

          {/* Category */}
          <div>
            <label className="block text-sm font-semibold text-neutral-800 dark:text-neutral-200 mb-1">
              कैटेगरी (Category)
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as Exclude<VideoCategory, 'All'>)}
              className="w-full h-10 px-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 text-sm text-neutral-950 dark:text-white focus:outline-none focus:border-red-600"
            >
              {CATEGORIES.filter((c) => c.id !== 'All').map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-semibold text-neutral-800 dark:text-neutral-200 mb-1">
              डिस्क्रिप्शन (Description)
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="दर्शकों को बताएं कि यह वीडियो किस बारे में है..."
              className="w-full p-3 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 text-sm text-neutral-950 dark:text-white focus:outline-none focus:border-red-600 resize-none"
            />
          </div>

          {error && (
            <p className="text-sm font-medium text-red-600 dark:text-red-400">{error}</p>
          )}

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-sm font-semibold hover:bg-neutral-200 dark:hover:bg-neutral-700 cursor-pointer"
            >
              रद्द करें
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-10 px-6 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {isSubmitting ? 'सेव हो रहा है...' : 'पब्लिश करें'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
