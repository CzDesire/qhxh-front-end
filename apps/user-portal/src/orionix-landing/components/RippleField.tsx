import { useEffect, useState } from 'react';
import { RippleDistortion } from './RippleDistortion';

const FALLBACK_HERO = `${import.meta.env.BASE_URL}hero-ripple.jpg`;

export function RippleField({ src }: { src?: string }) {
  const [image, setImage] = useState<string | null>(null);

  useEffect(() => {
    if (!src) return;

    let cancelled = false;
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!cancelled) setImage(src);
    };
    img.onerror = () => {
      if (!cancelled) setImage(src === FALLBACK_HERO ? src : FALLBACK_HERO);
    };
    img.src = src;

    return () => {
      cancelled = true;
    };
  }, [src]);

  return (
    <div className="ripple-stage" data-coin-stage data-hero-src={image ?? ''}>
      {image ? (
        <RippleDistortion
          src={image}
          trigger="both"
          quality="medium"
          grayscale={false}
          tintAmount={0}
          dispersion={0}
          glint={0.04}
          strength={0.09}
          swirl={0.4}
          rings={4}
          fade={2.6}
          spread={4.5}
          brushSize={150}
          spacing={16}
          clickStrength={1.8}
          highlightColor="#ffffff"
        />
      ) : null}
    </div>
  );
}
