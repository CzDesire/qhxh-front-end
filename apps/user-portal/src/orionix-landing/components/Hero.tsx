import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { Nav } from './Nav';
import { Headline } from './Headline';
import { RippleField } from './RippleField';

export function Hero({ image }: { image?: string }) {
  const root = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stage = root.current?.querySelector('[data-coin-stage]');
    if (!stage || !image) return undefined;
    const ctx = gsap.context(() => {
      if (reduced) {
        gsap.set(stage, { opacity: 1, scale: 1 });
        return;
      }
      gsap.fromTo(
        stage,
        { opacity: 0, scale: 1.08 },
        {
          opacity: 1,
          scale: 1,
          duration: 1.2,
          ease: 'power3.out',
          delay: 0.08,
          onComplete: () => {
            gsap.set(stage, { clearProps: 'transform' });
          },
        },
      );
    }, root);
    return () => ctx.revert();
  }, [image]);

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
