import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button, Heading, IconButton, Stack, Text } from '@qhxh/ui';
import type { CarouselDto } from '@qhxh/types';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface PortalCarouselProps {
  items: CarouselDto[];
}

const GRADIENTS = [
  'linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4c1d95 100%)',
  'linear-gradient(135deg, #1e3a8a 0%, #1d4ed8 50%, #0ea5e9 100%)',
  'linear-gradient(135deg, #4a044e 0%, #86198f 50%, #c026d3 100%)',
];

export function PortalCarousel({ items }: PortalCarouselProps) {
  const [current, setCurrent] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const reducedMotion = useReducedMotion();

  const goTo = useCallback(
    (idx: number) => {
      setCurrent((idx + items.length) % items.length);
    },
    [items.length],
  );

  const next = useCallback(() => goTo(current + 1), [current, goTo]);
  const prev = useCallback(() => goTo(current - 1), [current, goTo]);

  useEffect(() => {
    if (items.length <= 1 || isHovered) return;
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % items.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [items.length, isHovered]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [next, prev]);

  if (items.length === 0) return null;

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="精选内容轮播"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        position: 'relative',
        borderRadius: 'var(--radius-container)',
        overflow: 'hidden',
        minHeight: 420,
      }}
    >
      {items.map((item, idx) => {
        const active = idx === current;
        return (
          <div
            key={item.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`第 ${idx + 1} 张，共 ${items.length} 张`}
            aria-hidden={!active}
            style={{
              position: active ? 'relative' : 'absolute',
              inset: 0,
              display: 'flex',
              minHeight: 420,
              background: GRADIENTS[idx % GRADIENTS.length],
              opacity: active ? 1 : 0,
              zIndex: active ? 1 : 0,
              transition: reducedMotion ? 'none' : `opacity 700ms var(--ease-standard)`,
              pointerEvents: active ? 'auto' : 'none',
            }}
          >
            <div
              style={{
                position: 'absolute',
                right: 0,
                top: 0,
                bottom: 0,
                width: '55%',
                opacity: 0.18,
                backgroundImage: `url(${item.imageUrl})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                maskImage: 'linear-gradient(90deg, transparent 0%, black 60%)',
                WebkitMaskImage: 'linear-gradient(90deg, transparent 0%, black 60%)',
              }}
              aria-hidden="true"
            />

            <div
              style={{
                position: 'relative',
                zIndex: 2,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                maxWidth: 1200,
                width: '100%',
                margin: '0 auto',
                padding: 'clamp(var(--spacing-8), 5vw, var(--spacing-12))',
              }}
            >
              <Stack gap={4} style={{ maxWidth: 640 }}>
                <Text
                  type="label"
                  size="sm"
                  weight="semibold"
                  style={{
                    color: 'rgba(255, 255, 255, 0.72)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                  }}
                >
                  Featured
                </Text>
                <Heading
                  level={2}
                  justify="start"
                  style={{
                    color: '#fff',
                    fontSize: 'clamp(28px, 4vw, 48px)',
                    lineHeight: 1.1,
                    letterSpacing: '-0.03em',
                    textShadow: '0 2px 24px rgba(0,0,0,0.25)',
                  }}
                >
                  {item.title}
                </Heading>
                {item.subtitle && (
                  <Text
                    type="body"
                    size="lg"
                    style={{ color: 'rgba(255, 255, 255, 0.82)', lineHeight: 1.6 }}
                  >
                    {item.subtitle}
                  </Text>
                )}
                <Stack
                  direction="horizontal"
                  gap={3}
                  wrap="wrap"
                  style={{ marginTop: 'var(--spacing-2)' }}
                >
                  <Link to={item.linkUrl || '/'} style={{ textDecoration: 'none' }}>
                    <Button
                      label={item.buttonText || '了解更多'}
                      size="lg"
                      style={{
                        backgroundColor: '#fff',
                        color: '#171717',
                      }}
                    />
                  </Link>
                </Stack>
              </Stack>
            </div>
          </div>
        );
      })}

      {items.length > 1 && (
        <>
          <IconButton
            icon={<ChevronLeft size={20} />}
            label="上一张"
            variant="ghost"
            size="md"
            onClick={prev}
            style={{
              position: 'absolute',
              left: 16,
              top: '50%',
              zIndex: 10,
              transform: 'translateY(-50%)',
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.3)',
              backgroundColor: 'rgba(0,0,0,0.25)',
              color: '#fff',
              backdropFilter: 'blur(4px)',
            }}
          />
          <IconButton
            icon={<ChevronRight size={20} />}
            label="下一张"
            variant="ghost"
            size="md"
            onClick={next}
            style={{
              position: 'absolute',
              right: 16,
              top: '50%',
              zIndex: 10,
              transform: 'translateY(-50%)',
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.3)',
              backgroundColor: 'rgba(0,0,0,0.25)',
              color: '#fff',
              backdropFilter: 'blur(4px)',
            }}
          />
          <div
            role="tablist"
            aria-label="轮播指示器"
            style={{
              position: 'absolute',
              bottom: 20,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 10,
              display: 'flex',
              gap: 'var(--spacing-2)',
            }}
          >
            {items.map((_, idx) => (
              <button
                key={idx}
                type="button"
                role="tab"
                aria-label={`跳转到第 ${idx + 1} 张`}
                aria-selected={idx === current}
                onClick={() => goTo(idx)}
                style={{
                  height: 8,
                  borderRadius: 9999,
                  border: 'none',
                  padding: 0,
                  cursor: 'pointer',
                  transition: 'all var(--duration-slow) var(--ease-standard)',
                  width: idx === current ? 28 : 8,
                  backgroundColor: idx === current ? '#fff' : 'rgba(255,255,255,0.4)',
                }}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
