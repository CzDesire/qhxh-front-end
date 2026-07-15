import { useEffect, useRef, useState } from 'react';
import { Heading, Stack, Text } from '@qhxh/ui';
import { ScrollReveal } from './ScrollReveal';

const STATS = [
  { value: '12,000+', label: '累计学员' },
  { value: '98%', label: '课程好评率' },
  { value: '8.5', label: '雅思平均提分' },
  { value: '160+', label: '合作院校' },
];

export function DataDashboard() {
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setVisible(true);
      },
      { threshold: 0.1 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={ref}
      style={{
        backgroundColor: 'var(--color-background-surface)',
        paddingBlock: 'calc(var(--spacing-12) + var(--spacing-8))',
      }}
    >
      <div style={{ maxWidth: 1200, margin: '0 auto', paddingInline: 'var(--spacing-6)' }}>
        <ScrollReveal
          hAlign="center"
          style={{ marginBottom: 'var(--spacing-12)', textAlign: 'center' }}
        >
          <Text type="label" size="sm" color="accent" weight="semibold">
            数据见证成长
          </Text>
          <Heading level={2} justify="center">
            用数字说话
          </Heading>
        </ScrollReveal>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            borderTop: '1px solid var(--color-border)',
            borderBottom: '1px solid var(--color-border)',
          }}
          className="stat-grid"
        >
          {STATS.map((stat, idx) => (
            <Stack
              key={stat.label}
              hAlign="center"
              vAlign="center"
              gap={2}
              style={{
                paddingBlock: 'var(--spacing-10)',
                borderRight: idx < STATS.length - 1 ? '1px solid var(--color-border)' : 'none',
                transform: visible ? 'translateY(0)' : 'translateY(24px)',
                opacity: visible ? 1 : 0,
                transition: `all 700ms cubic-bezier(0.175, 0.885, 0.32, 1.1) ${200 + idx * 100}ms`,
              }}
              className="stat-cell"
            >
              <Heading
                level={2}
                justify="center"
                style={{
                  fontSize: 'clamp(32px, 4vw, 48px)',
                  letterSpacing: '-0.03em',
                }}
              >
                {stat.value}
              </Heading>
              <Text type="label" color="secondary">
                {stat.label}
              </Text>
            </Stack>
          ))}
        </div>
      </div>

      <style>{`
        @media (max-width: 960px) {
          .stat-grid {
            grid-template-columns: repeat(2, 1fr) !important;
          }
          .stat-cell:nth-child(2) {
            border-right: none !important;
          }
          .stat-cell:nth-child(1),
          .stat-cell:nth-child(2) {
            border-bottom: 1px solid var(--color-border);
          }
        }
        @media (max-width: 600px) {
          .stat-grid {
            grid-template-columns: 1fr !important;
          }
          .stat-cell {
            border-right: none !important;
            border-bottom: 1px solid var(--color-border);
          }
          .stat-cell:last-child {
            border-bottom: none;
          }
        }
      `}</style>
    </section>
  );
}
