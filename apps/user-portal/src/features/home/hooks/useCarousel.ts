import { useCallback, useEffect, useRef, useState } from 'react';

interface UseCarouselOptions {
  itemCount: number;
  autoPlay?: boolean;
  interval?: number;
  loop?: boolean;
}

function prefersReducedMotion() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function useCarousel({
  itemCount,
  autoPlay = false,
  interval = 5000,
  loop = true,
}: UseCarouselOptions) {
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [current, setCurrent] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const reducedMotion = useRef(prefersReducedMotion());

  const scrollTo = useCallback(
    (index: number, behavior: ScrollBehavior = 'smooth') => {
      if (itemCount === 0) return;
      const safeIndex = Math.max(0, Math.min(index, itemCount - 1));
      const item = itemRefs.current[safeIndex];
      const container = containerRef.current;
      if (item && container) {
        container.scrollTo({
          left: item.offsetLeft,
          behavior: reducedMotion.current ? 'auto' : behavior,
        });
      }
    },
    [itemCount],
  );

  const next = useCallback(() => {
    if (itemCount <= 1) return;
    const nextIndex = loop ? (current + 1) % itemCount : Math.min(current + 1, itemCount - 1);
    scrollTo(nextIndex);
  }, [current, itemCount, loop, scrollTo]);

  const prev = useCallback(() => {
    if (itemCount <= 1) return;
    const prevIndex = loop ? (current - 1 + itemCount) % itemCount : Math.max(current - 1, 0);
    scrollTo(prevIndex);
  }, [current, itemCount, loop, scrollTo]);

  const goTo = useCallback(
    (index: number) => {
      scrollTo(index);
    },
    [scrollTo],
  );

  // Sync current index with scroll position using IntersectionObserver
  useEffect(() => {
    const container = containerRef.current;
    if (!container || itemCount === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = itemRefs.current.indexOf(entry.target as HTMLDivElement);
            if (idx >= 0) setCurrent(idx);
          }
        });
      },
      {
        root: container,
        threshold: 0.6,
      },
    );

    itemRefs.current.forEach((item) => {
      if (item) observer.observe(item);
    });

    return () => observer.disconnect();
  }, [itemCount]);

  // Keyboard navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        next();
      }
    },
    [next, prev],
  );

  // Autoplay
  useEffect(() => {
    if (!autoPlay || itemCount <= 1) return;
    if (isHovered || isPaused || reducedMotion.current) return;

    const timer = setInterval(() => {
      next();
    }, interval);

    return () => clearInterval(timer);
  }, [autoPlay, interval, isHovered, isPaused, itemCount, next]);

  // Touch swipe support
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  const handleTouchStart = useCallback(() => {
    setIsPaused(true);
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null) {
      touchStartX.current = e.touches[0].clientX;
    }
    touchEndX.current = e.touches[0].clientX;
  }, []);

  const handleTouchEnd = useCallback(() => {
    setIsPaused(false);
    if (touchStartX.current === null || touchEndX.current === null) {
      touchStartX.current = null;
      touchEndX.current = null;
      return;
    }
    const diff = touchStartX.current - touchEndX.current;
    const threshold = 50;
    if (Math.abs(diff) > threshold) {
      if (diff > 0) next();
      else prev();
    }
    touchStartX.current = null;
    touchEndX.current = null;
  }, [next, prev]);

  return {
    containerRef,
    itemRefs,
    current,
    setCurrent,
    goTo,
    next,
    prev,
    handleKeyDown,
    setIsHovered,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    itemCount,
    canGoNext: loop || current < itemCount - 1,
    canGoPrev: loop || current > 0,
  };
}
