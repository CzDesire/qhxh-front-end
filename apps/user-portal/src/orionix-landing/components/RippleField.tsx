import { useEffect, useState } from 'react';
import { RippleDistortion } from './RippleDistortion';
import { pickRippleQuality, type RippleQuality } from '../rippleUtils';

const FALLBACK_HERO = `${import.meta.env.BASE_URL}hero-ripple.jpg`;

export function RippleField({ src }: { src?: string }) {
  const [image, setImage] = useState<string | null>(src ?? null);
  const [reduced, setReduced] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const [quality] = useState<RippleQuality>(() =>
    typeof window === 'undefined' ? 'medium' : pickRippleQuality(),
  );

  useEffect(() => {
    setImage(src ?? null);
  }, [src]);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setReduced(motion.matches);
    syncMotion();
    motion.addEventListener('change', syncMotion);
    return () => motion.removeEventListener('change', syncMotion);
  }, []);

  useEffect(() => {
    if (!src) return;
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onerror = () => {
      setImage((current) => (current === FALLBACK_HERO ? current : FALLBACK_HERO));
    };
    img.src = src;
  }, [src]);

  return (
    <div className="ripple-stage" data-coin-stage data-hero-src={image ?? ''}>
      {image && reduced ? (
        <img className="ripple-fallback" src={image} alt="" draggable={false} />
      ) : image ? (
        <RippleDistortion
          src={image}
          trigger="both"
          quality={quality}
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
