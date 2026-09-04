import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { Nav } from './Nav';
import { Headline } from './Headline';
import { RippleField } from './RippleField';

gsap.registerPlugin(useGSAP);

export function Hero({ image }: { image?: string }) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const stage = root.current?.querySelector('[data-coin-stage]');
      if (!stage || !image) return;
      if (reduced) {
        gsap.set(stage, { opacity: 1, scale: 1, rotation: 0 });
        return;
      }

      gsap.fromTo(
        stage,
        { opacity: 0, scale: 1.12, rotation: 4 },
        { opacity: 1, scale: 1, rotation: 0, duration: 1.45, ease: 'power3.out', delay: 0.08 },
      );
    },
    { scope: root, dependencies: [image] },
  );

  return (
    <section className="hero-card" id="hero" ref={root}>
      <RippleField src={image} />
      <div className="caustic" />
      <div className="hero-fade" />
      <div className="grain" />
      <Nav />
      <Headline />
    </section>
  );
}
