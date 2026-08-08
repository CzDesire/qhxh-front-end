import { useEffect, useRef, useState } from 'react';
import { Heading, Text } from '@qhxh/ui';
import { ScrollReveal } from './ScrollReveal';

const STATS = [
  { value: '12,000+', label: '累计学员', hint: '持续陪伴成长' },
  { value: '98%', label: '课程好评率', hint: '真实学员反馈' },
  { value: '+1.5', label: '雅思平均提分', hint: '科学备考路径' },
  { value: '160+', label: '合作院校/机构', hint: '权威信任背书' },
];

/**
 * 信任数据条：无卡片框，指标之间用淡竖线分隔
 */
export function TrustBar() {
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setVisible(true);
      },
      { threshold: 0.15 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={ref}
      style={{
        backgroundColor: '#fff',
        paddingBlock: 'calc(var(--spacing-10) + var(--spacing-4))',
      }}
    >
      <div style={{ maxWidth: 1440, margin: '0 auto', paddingInline: 'clamp(24px, 4vw, 48px)' }}>
        <ScrollReveal
          hAlign="center"
          style={{ marginBottom: 'var(--spacing-10)', textAlign: 'center' }}
        >
          <Text type="label" size="sm" color="accent" weight="semibold">
            被万千学员与院校信任
          </Text>
          <Heading
            level={2}
            justify="center"
            style={{
              marginTop: 'var(--spacing-2)',
              fontSize: 'clamp(28px, 3.5vw, 40px)',
              letterSpacing: '-0.03em',
            }}
          >
            用结果建立信任
          </Heading>
          <Text
            type="body"
            size="lg"
            color="secondary"
            justify="center"
            style={{ maxWidth: 520, marginTop: 'var(--spacing-2)' }}
          >
            清晰的路径、可靠的教研与可追踪的提分成果
          </Text>
        </ScrollReveal>

        <div
          className="trust-stat-row"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            alignItems: 'stretch',
            maxWidth: 1080,
            marginInline: 'auto',
          }}
        >
          {STATS.map((stat, idx) => (
            <div
              key={stat.label}
              className="trust-stat-item"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                textAlign: 'center',
                padding: '8px 20px',
                /* 淡竖线分隔：非首项左侧 */
                borderLeft: idx === 0 ? 'none' : '1px solid rgba(15, 23, 42, 0.1)',
                transform: visible ? 'translateY(0)' : 'translateY(16px)',
                opacity: visible ? 1 : 0,
                transition: `all 650ms cubic-bezier(0.175, 0.885, 0.32, 1.1) ${120 + idx * 90}ms`,
              }}
            >
              <Heading
                level={2}
                justify="center"
                style={{
                  fontSize: 'clamp(28px, 3.2vw, 40px)',
                  letterSpacing: '-0.03em',
                  color: 'var(--color-accent, #006bff)',
                  margin: 0,
                }}
              >
                {stat.value}
              </Heading>
              <Text type="label" weight="semibold">
                {stat.label}
              </Text>
              <Text type="supporting" size="sm" color="secondary">
                {stat.hint}
              </Text>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .trust-stat-row {
            grid-template-columns: repeat(2, 1fr) !important;
            row-gap: 28px;
          }
          .trust-stat-item:nth-child(odd) {
            border-left: none !important;
          }
          .trust-stat-item:nth-child(even) {
            border-left: 1px solid rgba(15, 23, 42, 0.1) !important;
          }
        }
        @media (max-width: 520px) {
          .trust-stat-row {
            grid-template-columns: 1fr !important;
            row-gap: 24px;
          }
          .trust-stat-item {
            border-left: none !important;
            padding-block: 16px !important;
            border-top: 1px solid rgba(15, 23, 42, 0.08);
          }
          .trust-stat-item:first-child {
            border-top: none !important;
          }
        }
      `}</style>
    </section>
  );
}
