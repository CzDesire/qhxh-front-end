import { useEffect, useState } from 'react';

const HERO_BACKGROUNDS = [
  'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?q=80&w=2670&auto=format&fit=crop',
];

export function HeroSection() {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const img = new Image();
    img.src = HERO_BACKGROUNDS[0];
    img.onload = () => setLoaded(true);
  }, []);

  return (
    <section
      style={{
        position: 'relative',
        height: '100vh',
        width: '100%',
        overflow: 'hidden',
        backgroundColor: '#000',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url(${HERO_BACKGROUNDS[0]})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          transitionProperty: 'transform, opacity',
          transitionTimingFunction: 'var(--ease-standard)',
          transitionDuration: '1800ms',
          transform: loaded ? 'scale(1)' : 'scale(1.05)',
          opacity: loaded ? 1 : 0,
        }}
        aria-hidden="true"
      />

      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: 'rgba(0,0,0,0.25)',
        }}
        aria-hidden="true"
      />

      <div
        style={{
          position: 'relative',
          display: 'flex',
          height: '100%',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'flex-end',
          paddingBottom: '28vh',
        }}
      >
        <div style={{ maxWidth: 896, paddingInline: 'var(--spacing-6)', textAlign: 'center' }}>
          <h1
            style={{
              margin: 0,
              color: '#fff',
              fontSize: 40,
              fontWeight: 700,
              lineHeight: 1.05,
              letterSpacing: '-0.02em',
              textShadow: '0 2px 24px rgba(0,0,0,0.45)',
              transform: loaded ? 'translateY(0)' : 'translateY(24px)',
              opacity: loaded ? 1 : 0,
              transition: 'all 1000ms var(--ease-standard)',
              transitionDelay: '200ms',
            }}
          >
            启汇曦和
          </h1>
          <p
            style={{
              marginTop: 'var(--spacing-3)',
              color: 'rgba(255,255,255,0.86)',
              fontSize: 18,
              fontWeight: 500,
              lineHeight: 1.625,
              textShadow: '0 2px 20px rgba(0,0,0,0.4)',
              transform: loaded ? 'translateY(0)' : 'translateY(24px)',
              opacity: loaded ? 1 : 0,
              transition: 'all 1000ms var(--ease-standard)',
              transitionDelay: '380ms',
            }}
          >
            以智启学，汇光成曦
          </p>
        </div>
      </div>
    </section>
  );
}
