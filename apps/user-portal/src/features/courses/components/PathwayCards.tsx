import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button, Heading, Stack, Text } from '@qhxh/ui';
import { COURSE_PATHWAYS } from '../data/catalog';

export function PathwayCards() {
  return (
    <section style={{ paddingBlock: 'var(--spacing-10)' }}>
      <div style={{ maxWidth: 1120, margin: '0 auto', paddingInline: 'var(--spacing-6)' }}>
        <Stack gap={2} style={{ marginBottom: 'var(--spacing-6)' }}>
          <Heading level={2} style={{ fontSize: 'clamp(24px, 3vw, 32px)', letterSpacing: '-0.02em' }}>
            选择你的成长方向
          </Heading>
          <Text type="body" color="secondary">
            无论是冲击雅思目标分，还是夯实 A-Level 基础，都能找到清晰路径。
          </Text>
        </Stack>

        <div
          className="pathway-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: 'var(--spacing-5)',
          }}
        >
          {COURSE_PATHWAYS.map((path) => (
            <Link
              key={path.id}
              to={path.href}
              style={{ textDecoration: 'none', color: 'inherit' }}
              className="pathway-card-link"
            >
              <article
                className="pathway-card"
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1.1fr 0.9fr',
                  minHeight: 240,
                  borderRadius: 16,
                  overflow: 'hidden',
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--color-background-surface)',
                  boxShadow: '0 2px 2px rgba(0, 0, 0, 0.04)',
                  transition: 'box-shadow 200ms ease, transform 200ms ease',
                }}
              >
                <Stack
                  gap={3}
                  style={{
                    padding: 'var(--spacing-6)',
                    justifyContent: 'center',
                  }}
                >
                  <Text
                    type="label"
                    size="sm"
                    weight="semibold"
                    style={{ color: path.accent, letterSpacing: '0.06em' }}
                  >
                    {path.eyebrow}
                  </Text>
                  <Heading level={3} style={{ letterSpacing: '-0.02em' }}>
                    {path.title}
                  </Heading>
                  <Text type="body" color="secondary" style={{ lineHeight: 1.55 }}>
                    {path.description}
                  </Text>
                  <div style={{ marginTop: 'var(--spacing-2)' }}>
                    <Button
                      label={path.cta}
                      size="md"
                      icon={<ArrowRight size={16} />}
                      style={{ pointerEvents: 'none' }}
                    />
                  </div>
                </Stack>
                <div
                  style={{
                    backgroundColor: 'var(--color-background-muted)',
                    minHeight: 180,
                  }}
                >
                  <img
                    src={path.coverUrl}
                    alt={path.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                </div>
              </article>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
