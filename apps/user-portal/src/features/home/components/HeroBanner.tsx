import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button, IconButton, Stack } from '@qhxh/ui';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import type { CarouselDto } from '@qhxh/types';

interface HeroBannerProps {
  items: CarouselDto[];
}

export function HeroBanner({ items }: HeroBannerProps) {
  const [current, setCurrent] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeItems =
    items.length > 0
      ? items
      : [
          {
            id: 0,
            title: '启汇曦和',
            subtitle: '专业雅思 / A-Level 在线教育平台',
            imageUrl: '',
            sortOrder: 1,
            isEnabled: true,
          } as CarouselDto,
        ];
  const count = activeItems.length;
  const hasMultiple = count > 1;

  const goTo = useCallback(
    (index: number) => {
      setCurrent((index + count) % count);
    },
    [count],
  );

  const next = useCallback(() => {
    goTo(current + 1);
  }, [current, goTo]);

  const prev = useCallback(() => {
    goTo(current - 1);
  }, [current, goTo]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        next();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [next, prev]);

  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartX.current === null) {
      touchStartX.current = e.touches[0].clientX;
    }
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current === null || touchEndX.current === null) {
      touchStartX.current = null;
      touchEndX.current = null;
      return;
    }
    const diff = touchStartX.current - touchEndX.current;
    if (Math.abs(diff) > 50) {
      if (diff > 0) next();
      else prev();
    }
    touchStartX.current = null;
    touchEndX.current = null;
  };

  return (
    <section
      ref={containerRef}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      aria-roledescription="carousel"
      aria-label="首页轮播"
      style={{
        position: 'relative',
        height: '60vh',
        width: '100%',
        overflow: 'hidden',
        backgroundColor: 'var(--color-text-primary)',
      }}
    >
      {activeItems.map((item, idx) => (
        <div
          key={item.id}
          role="group"
          aria-roledescription="slide"
          aria-label={`第 ${idx + 1} 项，共 ${count} 项`}
          aria-current={idx === current ? 'true' : undefined}
          style={{
            position: 'absolute',
            inset: 0,
            transition: 'opacity 700ms ease-in-out',
            zIndex: idx === current ? 10 : 0,
            opacity: idx === current ? 1 : 0,
          }}
        >
          {item.imageUrl ? (
            <img
              src={item.imageUrl}
              alt={item.title}
              style={{ height: '100%', width: '100%', objectFit: 'cover' }}
              loading={idx === 0 ? 'eager' : 'lazy'}
            />
          ) : (
            <div
              style={{
                height: '100%',
                width: '100%',
                background: 'linear-gradient(to bottom right, #111827, #374151)',
              }}
            />
          )}

          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(to top, rgba(0,0,0,0.7), rgba(0,0,0,0.3), rgba(0,0,0,0.2))',
            }}
          />

          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'center',
              paddingBottom: 96,
            }}
          >
            <Stack
              gap={3}
              hAlign="center"
              style={{
                maxWidth: 896,
                paddingInline: 'var(--spacing-6)',
                textAlign: 'center',
                color: '#fff',
              }}
            >
              <Heading
                level={1}
                justify="center"
                style={{ textShadow: '0 2px 24px rgba(0,0,0,0.45)' }}
              >
                {item.title}
              </Heading>
              {item.subtitle && (
                <Text
                  type="large"
                  justify="center"
                  style={{
                    color: 'rgba(255,255,255,0.88)',
                    textShadow: '0 2px 20px rgba(0,0,0,0.4)',
                  }}
                >
                  {item.subtitle}
                </Text>
              )}
              {item.linkUrl && item.buttonText && (
                <Link to={item.linkUrl} style={{ textDecoration: 'none' }}>
                  <Button
                    label={item.buttonText}
                    size="lg"
                    style={{
                      marginTop: 'var(--spacing-6)',
                      backgroundColor: '#fff',
                      color: 'var(--color-text-primary)',
                    }}
                  />
                </Link>
              )}
            </Stack>
          </div>
        </div>
      ))}

      {hasMultiple && (
        <>
          <IconButton
            icon={<ChevronLeft size={24} />}
            label="上一张"
            variant="ghost"
            size="md"
            onClick={prev}
            style={{
              position: 'absolute',
              left: 16,
              top: '50%',
              zIndex: 20,
              transform: 'translateY(-50%)',
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.3)',
              backgroundColor: 'rgba(0,0,0,0.2)',
              color: '#fff',
              backdropFilter: 'blur(4px)',
              transition: 'all var(--duration-fast) var(--ease-standard)',
            }}
          />

          <IconButton
            icon={<ChevronRight size={24} />}
            label="下一张"
            variant="ghost"
            size="md"
            onClick={next}
            style={{
              position: 'absolute',
              right: 16,
              top: '50%',
              zIndex: 20,
              transform: 'translateY(-50%)',
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.3)',
              backgroundColor: 'rgba(0,0,0,0.2)',
              color: '#fff',
              backdropFilter: 'blur(4px)',
              transition: 'all var(--duration-fast) var(--ease-standard)',
            }}
          />

          <div
            style={{
              position: 'absolute',
              bottom: 24,
              left: '50%',
              zIndex: 20,
              transform: 'translateX(-50%)',
              display: 'flex',
              gap: 'var(--spacing-2)',
            }}
          >
            {activeItems.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => goTo(idx)}
                aria-label={`跳转到第 ${idx + 1} 张`}
                aria-current={idx === current ? 'true' : undefined}
                style={{
                  height: 8,
                  borderRadius: 9999,
                  border: 'none',
                  padding: 0,
                  cursor: 'pointer',
                  transition: 'all var(--duration-slow) var(--ease-standard)',
                  width: idx === current ? 32 : 8,
                  backgroundColor: idx === current ? '#fff' : 'rgba(255,255,255,0.4)',
                }}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
