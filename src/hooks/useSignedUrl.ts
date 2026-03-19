import { useState, useEffect } from 'react';
import { getSignedImageUrl } from '@/lib/uploadImage';

export function useSignedUrl(path: string | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!path) { setUrl(null); return; }
    if (path.startsWith('http')) { setUrl(path); return; }
    let cancelled = false;
    getSignedImageUrl(path).then(u => { if (!cancelled) setUrl(u); });
    return () => { cancelled = true; };
  }, [path]);

  return url;
}
