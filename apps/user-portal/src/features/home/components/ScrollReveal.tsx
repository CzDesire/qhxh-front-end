import { Stack } from '@qhxh/ui';
import { useInView } from '../hooks/useInView';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface ScrollRevealProps {
  children: React.ReactNode;
  delay?: number;
  direction?: 'up' | 'down' | 'left' | 'right';
  hAlign?: 'start' | 'center' | 'end' | 'stretch';
  vAlign?: 'start' | 'center' | 'end' | 'stretch';
  style?: React.CSSProperties;
}

const DIRECTION_OFFSET: Record<
  NonNullable<ScrollRevealProps['direction']>,
  { x: number; y: number }
> = {
  up: { x: 0, y: 28 },
  down: { x: 0, y: -28 },
  left: { x: 28, y: 0 },
  right: { x: -28, y: 0 },
};

export function ScrollReveal({
  children,
  delay = 0,
  direction = 'up',
  hAlign,
  vAlign,
  style,
}: ScrollRevealProps) {
  const [ref, inView] = useInView<HTMLDivElement>({ threshold: 0.1, once: true });
  const reducedMotion = useReducedMotion();
  const offset = DIRECTION_OFFSET[direction];

  return (
    <Stack
      ref={ref as React.RefObject<HTMLDivElement>}
      hAlign={hAlign}
      vAlign={vAlign}
      style={{
        ...style,
        transform: inView ? 'translate3d(0, 0, 0)' : `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        opacity: inView ? 1 : 0,
        transition: reducedMotion
          ? 'none'
          : `transform 700ms cubic-bezier(0.175, 0.885, 0.32, 1.1) ${delay}ms, opacity 700ms cubic-bezier(0.175, 0.885, 0.32, 1.1) ${delay}ms`,
        willChange: 'transform, opacity',
      }}
    >
      {children}
    </Stack>
  );
}
