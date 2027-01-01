import { useEffect, useState } from 'react';
import { getMediaBlob } from '../lib/localDb';

export function useMediaUrl(key: string | null, fallbackUrl = ''): string {
  const [blobUrl, setBlobUrl] = useState<string>('');

  useEffect(() => {
    setBlobUrl('');
    if (!key) {
      return;
    }

    let cancelled = false;
    let createdUrl = '';

    getMediaBlob(key)
      .then((blob) => {
        if (cancelled || !blob) return;
        createdUrl = URL.createObjectURL(blob);
        setBlobUrl(createdUrl);
      })
      .catch(() => {
        // Fallback to URL silently if blob read fails
      });

    return () => {
      cancelled = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [key]);

  return blobUrl || fallbackUrl;
}
