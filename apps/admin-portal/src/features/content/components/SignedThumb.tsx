import type { CSSProperties } from 'react';
import { useSignedImageUrl } from '../hooks/useSignedImageUrl';

export function SignedThumb({
  src,
  width,
  height,
  radius = '50%',
}: {
  src?: string | null;
  width: number;
  height: number;
  radius?: string;
}) {
  const url = useSignedImageUrl(src);
  if (!url) return <span>-</span>;
  const style: CSSProperties = {
    height,
    width,
    objectFit: 'cover',
    borderRadius: radius,
    display: 'block',
  };
  return <img src={url} alt="" style={style} />;
}
