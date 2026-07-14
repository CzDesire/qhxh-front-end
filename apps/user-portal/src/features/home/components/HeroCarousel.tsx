import { useEffect, useState } from 'react';
import type { CarouselDto } from '@qhxh/types';

interface HeroCarouselProps {
  items: CarouselDto[];
}

export function HeroCarousel({ items }: HeroCarouselProps) {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (items.length <= 1) return;
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % items.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [items.length]);

  if (items.length === 0) return null;

  return (
    <div
      style={{
        position: 'relative',
        overflow: 'hidden',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-element)',
      }}
    >
      <div style={{ position: 'relative', aspectRatio: '16 / 7' }}>
        {items.map((item, idx) => (
          <div
            key={item.id}
            style={{
              position: 'absolute',
              inset: 0,
              transition: 'opacity 500ms var(--ease-standard)',
              opacity: idx === current ? 1 : 0,
            }}
          >
            <a
              href={item.linkUrl || '#'}
              style={{ display: 'block', height: '100%', width: '100%' }}
              onClick={(e) => !item.linkUrl && e.preventDefault()}
            >
              <img
                src={item.imageUrl}
                alt={item.title}
                style={{ height: '100%', width: '100%', objectFit: 'cover' }}
              />
              <div
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  right: 0,
                  padding: 'var(--spacing-4)',
                  background: 'linear-gradient(to top, rgba(0,0,0,0.6), transparent)',
                }}
              >
                <p
                  style={{
                    margin: 0,
                    color: '#fff',
                    fontSize: 'var(--text-heading-5-size)',
                    fontWeight: 600,
                  }}
                >
                  {item.title}
                </p>
              </div>
            </a>
          </div>
        ))}
      </div>

      {items.length > 1 && (
        <div
          style={{
            position: 'absolute',
            bottom: 16,
            right: 16,
            display: 'flex',
            gap: 6,
          }}
        >
          {items.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrent(idx)}
              aria-label={`Go to slide ${idx + 1}`}
              style={{
                height: 6,
                borderRadius: 9999,
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                transition: 'all var(--duration-fast) var(--ease-standard)',
                width: idx === current ? 16 : 6,
                backgroundColor: idx === current ? '#fff' : 'rgba(255,255,255,0.5)',
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
