import { useEffect, useState, useCallback } from 'react';
import { ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, Grid, Stack } from '@qhxh/ui';
import { HeroNav } from './HeroNav';
import { DecorativeChevron } from './DecorativeChevron';
import { useReducedMotion } from '../hooks/useReducedMotion';

const DEFAULT_BACKGROUND = '/hero/hero-01-journey.jpg';

interface HeroSectionProps {
  backgroundImage?: string;
  title?: string;
  subtitle?: string;
  ctaLink?: string;
  ctaText?: string;
}

export function HeroSection({
  backgroundImage = DEFAULT_BACKGROUND,
  title = '启汇曦和',
  subtitle = '以智启学，汇光成曦',
  ctaLink = '/courses/open',
  ctaText = '浏览公开课',
}: HeroSectionProps) {
  const [imageState, setImageState] = useState<'loading' | 'loaded' | 'error'>('loading');
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    setImageState('loading');
    const img = new Image();
    img.src = backgroundImage;
    img.onload = () => setImageState('loaded');
    img.onerror = () => setImageState('error');
  }, [backgroundImage]);

  const scrollToContent = useCallback(() => {
    window.scrollTo({ top: window.innerHeight, behavior: reducedMotion ? 'auto' : 'smooth' });
  }, [reducedMotion]);

  const loaded = imageState === 'loaded';
  const error = imageState === 'error';
  const ready = loaded || error;
  const duration = reducedMotion ? '0ms' : undefined;
  const heroImage = error ? DEFAULT_BACKGROUND : backgroundImage;

  return (
    <section
      style={{
        position: 'relative',
        minHeight: '100vh',
        width: '100%',
        overflow: 'hidden',
        backgroundColor: '#050505',
      }}
    >
      <HeroNav visible={ready} />

      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(135deg, rgba(2, 6, 23, 0.92) 0%, rgba(15, 23, 42, 0.72) 45%, rgba(30, 27, 75, 0.55) 100%)',
          transition: `background-color ${duration ?? '800ms'} var(--ease-standard)`,
        }}
        aria-hidden="true"
      />

      <DecorativeChevron
        size={520}
        color="rgba(255, 255, 255, 0.06)"
        style={{
          position: 'absolute',
          right: '-5vw',
          top: '50%',
          transform: 'translateY(-50%)',
          opacity: ready ? 1 : 0,
          transition: `opacity ${duration ?? '1400ms'} var(--ease-standard) ${reducedMotion ? '0ms' : '400ms'}`,
        }}
      />

      <Grid
        columns={{ minWidth: 420, max: 2 }}
        align="center"
        style={{
          position: 'relative',
          zIndex: 2,
          width: '100%',
          maxWidth: 1280,
          minHeight: '100vh',
          marginInline: 'auto',
          paddingInline: 'clamp(var(--spacing-6), 5vw, 64px)',
          paddingBlock: 'clamp(48px, 12vh, 80px)',
          gap: 'clamp(48px, 6vw, 96px)',
        }}
      >
        <Stack
          direction="vertical"
          gap={5}
          hAlign="start"
          style={{
            justifySelf: 'end',
            maxWidth: 560,
            textAlign: 'left',
            transform: ready ? 'translateY(0)' : 'translateY(28px)',
            opacity: ready ? 1 : 0,
            transition: `all ${duration ?? '1000ms'} var(--ease-standard)`,
            transitionDelay: reducedMotion ? '0ms' : '240ms',
          }}
        >
          <h1
            style={{
              margin: 0,
              color: '#fff',
              fontSize: 'clamp(40px, 5vw, 64px)',
              fontWeight: 600,
              lineHeight: 1.05,
              letterSpacing: '-0.04em',
              textShadow: '0 4px 32px rgba(0, 0, 0, 0.45)',
            }}
          >
            {title}
          </h1>
          <p
            style={{
              margin: 0,
              color: 'rgba(255, 255, 255, 0.82)',
              fontSize: 'clamp(18px, 2vw, 24px)',
              fontWeight: 500,
              lineHeight: 1.5,
              textShadow: '0 2px 20px rgba(0, 0, 0, 0.4)',
            }}
          >
            {subtitle}
          </p>

          <Stack
            direction="horizontal"
            gap={4}
            hAlign="start"
            wrap="wrap"
            style={{ marginTop: 'var(--spacing-4)' }}
          >
            <Link to={ctaLink} style={{ textDecoration: 'none' }}>
              <Button
                label={ctaText}
                size="lg"
                style={{
                  backgroundColor: '#fff',
                  color: '#171717',
                }}
              />
            </Link>
            <Button
              type="button"
              variant="secondary"
              size="lg"
              label="立即咨询"
              onClick={scrollToContent}
              style={{
                backgroundColor: 'transparent',
                color: '#fff',
                border: '1px solid rgba(255, 255, 255, 0.35)',
              }}
            />
          </Stack>
        </Stack>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-start',
            width: '100%',
            transform: ready ? 'translateY(0) scale(1)' : 'translateY(28px) scale(0.98)',
            opacity: ready ? 1 : 0,
            transition: `all ${duration ?? '1200ms'} var(--ease-standard)`,
            transitionDelay: reducedMotion ? '0ms' : '420ms',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 560,
              aspectRatio: '4 / 3',
              maxHeight: '55vh',
              borderRadius: 'var(--radius-container)',
              overflow: 'hidden',
              boxShadow: '0 24px 80px rgba(0, 0, 0, 0.45)',
              backgroundColor: 'rgba(255, 255, 255, 0.06)',
            }}
          >
            <img
              src={heroImage}
              alt=""
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: 'center',
              }}
            />
          </div>
        </div>
      </Grid>

      <button
        type="button"
        onClick={scrollToContent}
        aria-label="向下滚动查看更多内容"
        style={{
          position: 'absolute',
          bottom: 32,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 44,
          height: 44,
          borderRadius: '50%',
          border: '1px solid rgba(255, 255, 255, 0.25)',
          backgroundColor: 'rgba(0, 0, 0, 0.25)',
          color: 'rgba(255, 255, 255, 0.7)',
          cursor: 'pointer',
          opacity: ready ? 1 : 0,
          transition: `opacity ${duration ?? '1000ms'} var(--ease-standard) 600ms`,
        }}
      >
        <ChevronDown size={20} />
      </button>
    </section>
  );
}
