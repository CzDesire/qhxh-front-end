import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

type TickerProps = {
  children: ReactNode;
  reverse?: boolean;
  speed?: number;
};

export function Ticker({ children, reverse = false, speed = 35 }: TickerProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [copies, setCopies] = useState(2);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const measure = measureRef.current;
    if (!viewport || !measure) return;

    const update = () => {
      const setWidth = measure.scrollWidth;
      const viewWidth = viewport.clientWidth;
      if (setWidth <= 0) return;
      const perSide = Math.min(6, Math.max(2, Math.ceil(viewWidth / setWidth) + 1));
      setCopies(perSide);
      setDuration((perSide * setWidth) / speed);
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(viewport);
    observer.observe(measure);
    return () => observer.disconnect();
  }, [speed, children]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncPlay = (inView: boolean) => {
      setPlaying(inView && !reduced.matches && duration > 0);
    };

    const io = new IntersectionObserver(([entry]) => syncPlay(entry.isIntersecting), {
      rootMargin: '100px',
    });
    io.observe(viewport);

    const onReduced = () => {
      const visible = viewport.getBoundingClientRect().height > 0;
      syncPlay(visible);
    };
    reduced.addEventListener('change', onReduced);

    return () => {
      io.disconnect();
      reduced.removeEventListener('change', onReduced);
    };
  }, [duration]);

  const sets = Array.from({ length: copies }, (_, index) => index);

  return (
    <div className="ticker" ref={viewportRef}>
      <div className="ticker-measure" ref={measureRef} aria-hidden="true">
        {children}
      </div>
      <div
        className="ticker-track"
        data-reverse={reverse ? '' : undefined}
        style={{
          animationDuration: duration ? `${duration}s` : undefined,
          animationPlayState: playing ? 'running' : 'paused',
        }}
      >
        {sets.map((index) => (
          <div className="ticker-set" key={`a-${index}`} aria-hidden={index > 0}>
            {children}
          </div>
        ))}
        {sets.map((index) => (
          <div className="ticker-set" key={`b-${index}`} aria-hidden="true">
            {children}
          </div>
        ))}
      </div>
    </div>
  );
}
