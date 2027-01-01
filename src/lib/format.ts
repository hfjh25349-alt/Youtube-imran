export function formatViews(count: number): string {
  if (count >= 10_000_000) {
    return `${(count / 10_000_000).toFixed(1).replace(/\.0$/, '')} Cr`;
  }
  if (count >= 100_000) {
    return `${(count / 100_000).toFixed(1).replace(/\.0$/, '')} L`;
  }
  if (count >= 1_000) {
    return `${(count / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return `${Math.max(0, Math.floor(count))}`;
}

export function formatCount(count: number): string {
  if (count >= 1_000_000) {
    return `${(count / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (count >= 1_000) {
    return `${(count / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return `${Math.max(0, Math.floor(count))}`;
}

export function formatCurrencyInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatWatchHours(totalSeconds: number): number {
  return Number((Math.max(0, totalSeconds) / 3600).toFixed(1));
}

export function formatRelativeTime(timestamp: number): string {
  const diffMs = Date.now() - timestamp;
  const diffSec = Math.max(1, Math.floor(diffMs / 1000));
  if (diffSec < 60) return 'अभी-अभी';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} मिनट पहले`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} घंटे पहले`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay} दिन पहले`;
  const diffWeek = Math.floor(diffDay / 7);
  if (diffWeek < 5) return `${diffWeek} हफ्ते पहले`;
  const diffMonth = Math.floor(diffDay / 30);
  if (diffMonth < 12) return `${diffMonth} महीने पहले`;
  const diffYear = Math.floor(diffDay / 365);
  return `${diffYear} साल पहले`;
}

export async function hashPassword(password: string, salt = 'yt_imran_v1'): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoder = new TextEncoder();
    const data = encoder.encode(`${salt}:${password}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Deterministic fallback for restricted non-secure contexts
  let hash = 0;
  const str = `${salt}:${password}`;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return `fallback_${Math.abs(hash).toString(16)}`;
}

export function extractVideoMetadata(
  file: File
): Promise<{ durationSeconds: number; thumbnailBlob: Blob | null }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.src = url;

    const finish = (duration: number, thumb: Blob | null) => {
      URL.revokeObjectURL(url);
      resolve({
        durationSeconds: Number.isFinite(duration) && duration > 0 ? Math.round(duration) : 30,
        thumbnailBlob: thumb,
      });
    };

    const timer = window.setTimeout(() => finish(30, null), 5000);

    video.onloadedmetadata = () => {
      const targetTime = Math.min(1, Math.max(0.1, (video.duration || 1) * 0.15));
      video.currentTime = targetTime;
    };

    video.onseeked = () => {
      window.clearTimeout(timer);
      try {
        const canvas = document.createElement('canvas');
        const maxWidth = 640;
        const scale = video.videoWidth > maxWidth ? maxWidth / video.videoWidth : 1;
        canvas.width = Math.max(160, Math.floor((video.videoWidth || 640) * scale));
        canvas.height = Math.max(90, Math.floor((video.videoHeight || 360) * scale));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          canvas.toBlob(
            (blob) => finish(video.duration, blob),
            'image/jpeg',
            0.8
          );
          return;
        }
      } catch {
        // Ignore capture failure
      }
      finish(video.duration, null);
    };

    video.onerror = () => {
      window.clearTimeout(timer);
      finish(30, null);
    };
  });
}

export function fileToDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('File read failed'));
    reader.readAsDataURL(file);
  });
}
