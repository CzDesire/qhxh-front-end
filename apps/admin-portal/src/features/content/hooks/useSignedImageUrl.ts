import { useEffect, useState } from 'react';
import { isRemoteOssUrl, signOssUrl } from '../api/ossUpload';

/** 私有桶稳定引用 → 预签名 URL，本地/blob 原样返回。 */
export function useSignedImageUrl(url?: string | null): string {
  const [src, setSrc] = useState(url || '');

  useEffect(() => {
    if (!url) {
      setSrc('');
      return;
    }
    if (!isRemoteOssUrl(url)) {
      setSrc(url);
      return;
    }
    let cancelled = false;
    setSrc(url);
    void signOssUrl(url)
      .then((signed) => {
        if (!cancelled) setSrc(signed);
      })
      .catch(() => {
        if (!cancelled) setSrc(url);
      });
    return () => {
      cancelled = true;
    };
  }, [url]);

  return src;
}
