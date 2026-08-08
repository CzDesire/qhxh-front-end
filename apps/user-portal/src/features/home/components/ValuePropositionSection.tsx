import { BookOpen, Brain, Users } from 'lucide-react';
import { Heading, Stack, Text } from '@qhxh/ui';
import { ScrollReveal } from './ScrollReveal';

const PROPS = [
  {
    id: 'system',
    icon: BookOpen,
    title: '体系化课程路径',
    description: '从公开课入门到真题冲刺，雅思与 A-Level 全科分层设计，每一步都有清晰目标与进度。',
    accent: '#006bff',
    soft: 'rgba(0, 107, 255, 0.08)',
  },
  {
    id: 'ai',
    icon: Brain,
    title: 'AI 智能练习反馈',
    description: '真题演练 + 智能批改即时定位薄弱点，错题自动归类，让提分路径有据可循、可追踪。',
    accent: '#0d9488',
    soft: 'rgba(13, 148, 136, 0.1)',
  },
  {
    id: 'mentor',
    icon: Users,
    title: '名师陪伴与规划',
    description: '资深教学团队一对一规划备考节奏，口语模考、写作框架与留学节奏同步护航。',
    accent: '#7c3aed',
    soft: 'rgba(124, 58, 237, 0.09)',
  },
];

/**
 * Grammarly / Linear 式价值主张三列
 */
export function ValuePropositionSection() {
  return (
    <section
      style={{
        backgroundColor: 'var(--color-background-body, #fafafa)',
        paddingBlock: 'calc(var(--spacing-12) + var(--spacing-8))',
      }}
    >
      <div style={{ maxWidth: 1440, margin: '0 auto', paddingInline: 'clamp(24px, 4vw, 48px)' }}>
        <ScrollReveal
          hAlign="center"
          style={{ marginBottom: 'var(--spacing-12)', textAlign: 'center' }}
        >
          <Text type="label" size="sm" color="accent" weight="semibold">
            为什么选择启汇曦和
          </Text>
          <Heading
            level={2}
            justify="center"
            style={{
              marginTop: 'var(--spacing-2)',
              fontSize: 'clamp(28px, 3.5vw, 42px)',
              letterSpacing: '-0.03em',
            }}
          >
            一条可信赖的备考链路
          </Heading>
          <Text
            type="body"
            size="lg"
            color="secondary"
            justify="center"
            style={{ maxWidth: 540, marginTop: 'var(--spacing-3)' }}
          >
            课程、练习与人的陪伴打通，减少试错成本，把精力用在真正提分的地方
          </Text>
        </ScrollReveal>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 'var(--spacing-5)',
          }}
          className="value-prop-grid"
        >
          {PROPS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <ScrollReveal key={item.id} delay={idx * 100}>
                <article
                  style={{
                    height: '100%',
                    padding: 'var(--spacing-8) var(--spacing-6)',
                    borderRadius: 20,
                    backgroundColor: '#fff',
                    border: '1px solid var(--color-border)',
                    boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)',
                    transition:
                      'box-shadow 200ms var(--ease-standard), transform 200ms var(--ease-standard)',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.boxShadow = '0 12px 40px rgba(15, 23, 42, 0.08)';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.boxShadow = '0 1px 2px rgba(15, 23, 42, 0.04)';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  <Stack gap={4} hAlign="start">
                    <div
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 14,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: item.soft,
                        color: item.accent,
                      }}
                    >
                      <Icon size={24} strokeWidth={1.75} />
                    </div>
                    <Heading level={3} style={{ fontSize: 22, letterSpacing: '-0.02em' }}>
                      {item.title}
                    </Heading>
                    <Text type="body" color="secondary" style={{ lineHeight: 1.7 }}>
                      {item.description}
                    </Text>
                  </Stack>
                </article>
              </ScrollReveal>
            );
          })}
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .value-prop-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  );
}
