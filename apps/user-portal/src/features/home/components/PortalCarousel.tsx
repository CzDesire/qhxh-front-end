import { useEffect, useState } from 'react';
import type { CarouselDto } from '@qhxh/types';

interface PortalCarouselProps {
  items: CarouselDto[];
}

export function PortalCarousel({ items }: PortalCarouselProps) {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (items.length <= 1) return;
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % items.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [items.length]);

  if (items.length === 0) return null;

  return (
    <section
      style={{
        backgroundColor: 'var(--color-background-surface)',
        paddingBlock: 'calc(var(--spacing-12) + var(--spacing-4))',
      }}
    >
      <div style={{ maxWidth: 1024, margin: '0 auto', paddingInline: 'var(--spacing-6)' }}>
        <div
          style={{
            position: 'relative',
            aspectRatio: '16 / 9',
            overflow: 'hidden',
            borderRadius: 'var(--radius-element)',
          }}
        >
          {items.map((item, idx) => (
            <div
              key={item.id}
              style={{
                position: 'absolute',
                inset: 0,
                transition: 'opacity 1000ms var(--ease-standard)',
                opacity: idx === current ? 1 : 0,
              }}
            >
              <img
                src={item.imageUrl}
                alt={item.title}
                style={{ height: '100%', width: '100%', objectFit: 'cover' }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundColor: 'rgba(0,0,0,0.3)',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  right: 0,
                  padding: 'var(--spacing-6)',
                }}
              >
                <p
                  style={{
                    margin: 0,
                    color: '#fff',
                    fontSize: 'var(--text-heading-4-size)',
                    fontWeight: 600,
                  }}
                >
                  {item.title}
                </p>
              </div>
            </div>
          ))}

          {items.length > 1 && (
            <div
              style={{
                position: 'absolute',
                bottom: 16,
                left: '50%',
                transform: 'translateX(-50%)',
                display: 'flex',
                gap: 'var(--spacing-2)',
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
                    transition: 'all var(--duration-slow) var(--ease-standard)',
                    width: idx === current ? 24 : 6,
                    backgroundColor: idx === current ? '#fff' : 'rgba(255,255,255,0.4)',
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
