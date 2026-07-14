import { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { IconButton } from '@qhxh/ui';
import { useCarousel } from '../hooks/useCarousel';

interface CarouselProps {
  children: React.ReactNode[];
  gap?: number;
  'aria-label'?: string;
  showControls?: boolean;
  showDots?: boolean;
  autoPlay?: boolean;
  interval?: number;
}

export function Carousel({
  children,
  gap = 4,
  'aria-label': ariaLabel,
  showControls = true,
  showDots = true,
  autoPlay = false,
  interval = 5000,
}: CarouselProps) {
  const items = useMemo(() => children.filter(Boolean), [children]);
  const {
    containerRef,
    itemRefs,
    current,
    goTo,
    next,
    prev,
    handleKeyDown,
    setIsHovered,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    canGoNext,
    canGoPrev,
  } = useCarousel({
    itemCount: items.length,
    autoPlay,
    interval,
    loop: true,
  });

  if (items.length === 0) return null;

  const hasMultiple = items.length > 1;

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{ position: 'relative' }}
    >
      <div
        ref={containerRef}
        role="listbox"
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        aria-label={ariaLabel}
        style={{
          display: 'flex',
          overflowX: 'auto',
          scrollSnapType: 'x mandatory',
          msOverflowStyle: 'none',
          scrollbarWidth: 'none',
          gap: `var(--spacing-${gap})`,
        }}
      >
        {items.map((child, idx) => (
          <div
            key={idx}
            ref={(el) => {
              itemRefs.current[idx] = el;
            }}
            role="option"
            aria-label={`第 ${idx + 1} 项，共 ${items.length} 项`}
            aria-selected={idx === current}
            style={{ scrollSnapAlign: 'start', flex: 'none', width: '100%' }}
          >
            {child}
          </div>
        ))}
      </div>

      {hasMultiple && showControls && (
        <>
          <IconButton
            icon={<ChevronLeft size={20} />}
            label="上一项"
            variant="ghost"
            size="md"
            isDisabled={!canGoPrev}
            onClick={prev}
            style={{
              position: 'absolute',
              left: 8,
              top: '50%',
              zIndex: 10,
              transform: 'translateY(-50%)',
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.4)',
              backgroundColor: 'rgba(0,0,0,0.3)',
              color: '#fff',
              backdropFilter: 'blur(4px)',
              transition: 'all var(--duration-fast) var(--ease-standard)',
            }}
          />

          <IconButton
            icon={<ChevronRight size={20} />}
            label="下一项"
            variant="ghost"
            size="md"
            isDisabled={!canGoNext}
            onClick={next}
            style={{
              position: 'absolute',
              right: 8,
              top: '50%',
              zIndex: 10,
              transform: 'translateY(-50%)',
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.4)',
              backgroundColor: 'rgba(0,0,0,0.3)',
              color: '#fff',
              backdropFilter: 'blur(4px)',
              transition: 'all var(--duration-fast) var(--ease-standard)',
            }}
          />
        </>
      )}

      {hasMultiple && showDots && (
        <div
          role="tablist"
          aria-label="轮播指示器"
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: 'var(--spacing-2)',
            marginTop: 'var(--spacing-4)',
          }}
        >
          {items.map((_, idx) => (
            <button
              key={idx}
              type="button"
              role="tab"
              aria-label={`跳转到第 ${idx + 1} 项`}
              aria-selected={idx === current}
              onClick={() => goTo(idx)}
              style={{
                height: 8,
                borderRadius: 9999,
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                transition: 'all var(--duration-slow) var(--ease-standard)',
                width: idx === current ? 24 : 8,
                backgroundColor:
                  idx === current ? 'var(--color-text-primary)' : 'var(--color-gray-400)',
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
