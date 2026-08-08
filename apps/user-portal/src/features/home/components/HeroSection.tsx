import { useEffect, useState, useCallback } from 'react';
import { ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, Stack } from '@qhxh/ui';
import { HeroNav } from './HeroNav';
import { useReducedMotion } from '../hooks/useReducedMotion';

/** 企业宣传默认首屏图：浅色亲和力学习场景 */
const DEFAULT_BACKGROUND = '/hero/hero-enterprise-trust.jpg';

interface HeroSectionProps {
  backgroundImage?: string;
  title?: string;
  subtitle?: string;
  ctaLink?: string;
  ctaText?: string;
}

/** 将「品牌 · 主张」拆成两行，避免中文单字悬挂断行 */
function formatHeroTitle(title: string) {
  const parts = title
    .split(/\s*[·•|]\s*/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    return { primary: parts[0]!, secondary: parts.slice(1).join(' · ') };
  }
  return { primary: title, secondary: null as string | null };
}

export function HeroSection({
  backgroundImage = DEFAULT_BACKGROUND,
  title = '启汇曦和',
  subtitle = '以智启学，汇光成曦 · 雅思与 A-Level 全链路备考伙伴',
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
  // 管理端未配图或加载失败时，始终用企业宣传默认图，避免旧暗色图
  const heroImage =
    error || !backgroundImage || backgroundImage.includes('hero-0')
      ? DEFAULT_BACKGROUND
      : backgroundImage;

  const { primary, secondary } = formatHeroTitle(title);

  return (
    <section
      style={{
        position: 'relative',
        minHeight: '100vh',
        width: '100%',
        overflow: 'hidden',
        backgroundColor: '#e8eef6',
      }}
    >
      {/* 全屏背景图 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 0,
          transform: ready ? 'scale(1)' : 'scale(1.04)',
          opacity: ready ? 1 : 0,
          transition: `transform ${duration ?? '1400ms'} var(--ease-standard), opacity ${duration ?? '900ms'} var(--ease-standard)`,
        }}
        aria-hidden="true"
      >
        <img
          src={heroImage}
          alt=""
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'center 40%',
            display: 'block',
          }}
        />
      </div>

      {/* 浅色信任感蒙层：左侧/底部提亮，保证深色文案可读 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 1,
          background: `
            linear-gradient(105deg,
              rgba(255, 255, 255, 0.92) 0%,
              rgba(248, 250, 252, 0.82) 32%,
              rgba(248, 250, 252, 0.38) 58%,
              rgba(248, 250, 252, 0.12) 100%
            ),
            linear-gradient(180deg,
              rgba(15, 23, 42, 0.22) 0%,
              transparent 16%,
              transparent 72%,
              rgba(248, 250, 252, 0.55) 100%
            )
          `,
        }}
        aria-hidden="true"
      />

      <HeroNav visible={ready} variant="light" />

      <div
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-end',
          minHeight: '100vh',
          width: '100%',
          maxWidth: 1280,
          marginInline: 'auto',
          paddingInline: 'clamp(var(--spacing-6), 5vw, 72px)',
          paddingTop: 96,
          paddingBottom: 'clamp(72px, 12vh, 120px)',
        }}
      >
        <Stack
          direction="vertical"
          gap={5}
          hAlign="start"
          style={{
            maxWidth: 640,
            textAlign: 'left',
            transform: ready ? 'translateY(0)' : 'translateY(28px)',
            opacity: ready ? 1 : 0,
            transition: `all ${duration ?? '1000ms'} var(--ease-standard)`,
            transitionDelay: reducedMotion ? '0ms' : '200ms',
          }}
        >
          <h1
            style={{
              margin: 0,
              color: '#0f172a',
              fontWeight: 700,
              letterSpacing: '-0.035em',
            }}
          >
            <span
              style={{
                display: 'block',
                fontSize: 'clamp(40px, 5.2vw, 60px)',
                lineHeight: 1.12,
              }}
            >
              {primary}
            </span>
            {secondary ? (
              <span
                style={{
                  display: 'block',
                  marginTop: '0.18em',
                  fontSize: 'clamp(28px, 3.6vw, 40px)',
                  fontWeight: 600,
                  lineHeight: 1.25,
                  letterSpacing: '-0.025em',
                  color: '#1e293b',
                }}
              >
                {secondary}
              </span>
            ) : null}
          </h1>

          <p
            style={{
              margin: 0,
              color: '#334155',
              fontSize: 'clamp(16px, 1.8vw, 20px)',
              fontWeight: 500,
              lineHeight: 1.65,
              maxWidth: 560,
            }}
          >
            {subtitle}
          </p>

          <Stack
            direction="horizontal"
            gap={3}
            hAlign="start"
            wrap="wrap"
            style={{ marginTop: 'var(--spacing-3)' }}
          >
            <Link to={ctaLink} style={{ textDecoration: 'none' }}>
              <Button
                label={ctaText}
                size="lg"
                style={{
                  backgroundColor: 'var(--color-accent, #006bff)',
                  color: '#fff',
                  boxShadow: '0 8px 24px rgba(0, 107, 255, 0.28)',
                }}
              />
            </Link>
            <Button
              type="button"
              variant="secondary"
              size="lg"
              label="了解平台"
              onClick={scrollToContent}
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.88)',
                color: '#0f172a',
                border: '1px solid rgba(15, 23, 42, 0.12)',
                backdropFilter: 'blur(8px)',
              }}
            />
          </Stack>
        </Stack>
      </div>

      <button
        type="button"
        onClick={scrollToContent}
        aria-label="向下滚动查看更多内容"
        style={{
          position: 'absolute',
          bottom: 28,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 44,
          height: 44,
          borderRadius: '50%',
          border: '1px solid rgba(15, 23, 42, 0.12)',
          backgroundColor: 'rgba(255, 255, 255, 0.85)',
          color: '#475569',
          cursor: 'pointer',
          boxShadow: '0 4px 16px rgba(15, 23, 42, 0.08)',
          opacity: ready ? 1 : 0,
          transition: `opacity ${duration ?? '1000ms'} var(--ease-standard) 500ms`,
        }}
      >
        <ChevronDown size={20} />
      </button>
    </section>
  );
}
