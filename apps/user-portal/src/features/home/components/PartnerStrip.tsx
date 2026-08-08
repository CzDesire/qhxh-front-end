import { Text } from '@qhxh/ui';
import { ScrollReveal } from './ScrollReveal';

/**
 * 合作 / 目标院校信任条（Coursera 式 monochrome wordmark）
 * 文案为展示向，不宣称官方授权关系
 */
const PARTNERS = [
  'Cambridge Assessment',
  'British Council',
  'IDP IELTS',
  'University of London',
  'UCL',
  'Imperial College',
  'NUS',
  'HKU',
];

export function PartnerStrip() {
  return (
    <section
      style={{
        backgroundColor: '#fff',
        borderBottom: '1px solid var(--color-border)',
        paddingBlock: 'var(--spacing-8)',
      }}
    >
      <div style={{ maxWidth: 1200, margin: '0 auto', paddingInline: 'var(--spacing-6)' }}>
        <ScrollReveal
          hAlign="center"
          style={{ textAlign: 'center', marginBottom: 'var(--spacing-6)' }}
        >
          <Text
            type="label"
            size="sm"
            color="secondary"
            weight="medium"
            style={{ letterSpacing: '0.06em' }}
          >
            学员目标院校与权威备考体系参考
          </Text>
        </ScrollReveal>

        <div
          className="partner-strip-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 'var(--spacing-3)',
            alignItems: 'center',
          }}
        >
          {PARTNERS.map((name) => (
            <div
              key={name}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: 52,
                padding: '10px 12px',
                borderRadius: 12,
                border: '1px solid var(--color-border)',
                backgroundColor: 'var(--color-background-body, #fafafa)',
              }}
            >
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  letterSpacing: '0.02em',
                  color: '#64748b',
                  textAlign: 'center',
                  lineHeight: 1.3,
                }}
              >
                {name}
              </span>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .partner-strip-grid {
            grid-template-columns: repeat(2, 1fr) !important;
          }
        }
      `}</style>
    </section>
  );
}
