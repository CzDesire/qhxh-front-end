import { useEffect, useRef, useState } from 'react';
import { Grid, Heading, Stack, Text } from '@qhxh/ui';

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
      { threshold: 0.2 },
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
      <div style={{ maxWidth: 1024, margin: '0 auto', paddingInline: 'var(--spacing-6)' }}>
        <Stack gap={3} hAlign="center" style={{ marginBottom: 'var(--spacing-12)' }}>
          <Heading
            level={2}
            justify="center"
            style={{
              transform: visible ? 'translateY(0)' : 'translateY(24px)',
              opacity: visible ? 1 : 0,
              transition: 'all 700ms cubic-bezier(0.175, 0.885, 0.32, 1.1)',
            }}
          >
            数据见证成长
          </Heading>
          <Text
            type="body"
            size="lg"
            color="secondary"
            justify="center"
            style={{
              transform: visible ? 'translateY(0)' : 'translateY(24px)',
              opacity: visible ? 1 : 0,
              transition: 'all 700ms cubic-bezier(0.175, 0.885, 0.32, 1.1) 120ms',
            }}
          >
            每一份努力，都在这里被记录与放大
          </Text>
        </Stack>

        <Grid
          columns={4}
          gap={0}
          style={{ borderRadius: 'var(--radius-element)', overflow: 'hidden' }}
        >
          {STATS.map((stat, idx) => (
            <Stack
              key={stat.label}
              hAlign="center"
              vAlign="center"
              gap={2}
              style={{
                backgroundColor: 'var(--color-background-surface)',
                border: '1px solid var(--color-border)',
                paddingBlock: 'var(--spacing-10)',
                transform: visible ? 'translateY(0)' : 'translateY(24px)',
                opacity: visible ? 1 : 0,
                transition: `all 700ms cubic-bezier(0.175, 0.885, 0.32, 1.1) ${200 + idx * 100}ms`,
              }}
            >
              <Heading level={2} justify="center">
                {stat.value}
              </Heading>
              <Text type="label" color="secondary">
                {stat.label}
              </Text>
            </Stack>
          ))}
        </Grid>
      </div>
    </section>
  );
}
