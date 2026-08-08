import { Link } from 'react-router-dom';
import { MessageCircle, Sparkles } from 'lucide-react';
import { Button, Heading, Stack, Text } from '@qhxh/ui';
import { ScrollReveal } from './ScrollReveal';

interface CTASectionProps {
  onConsultClick?: () => void;
}

/**
 * 企业宣传页底部强 CTA（浅色信任感 + 品牌蓝）
 */
export function CTASection({ onConsultClick }: CTASectionProps) {
  const handleConsult = () => {
    if (onConsultClick) {
      onConsultClick();
      return;
    }
    document.getElementById('floating-consult')?.click();
  };

  return (
    <section
      style={{
        position: 'relative',
        overflow: 'hidden',
        paddingBlock: 'calc(var(--spacing-12) + var(--spacing-10))',
        background: 'linear-gradient(135deg, #eff6ff 0%, #f8fafc 42%, #f0fdf9 100%)',
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          width: 420,
          height: 420,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(0,107,255,0.12) 0%, transparent 70%)',
          top: -120,
          right: -80,
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          width: 320,
          height: 320,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(13,148,136,0.1) 0%, transparent 70%)',
          bottom: -100,
          left: -60,
          pointerEvents: 'none',
        }}
      />

      <ScrollReveal hAlign="center">
        <Stack
          gap={4}
          hAlign="center"
          style={{
            position: 'relative',
            zIndex: 1,
            maxWidth: 720,
            margin: '0 auto',
            paddingInline: 'var(--spacing-6)',
            textAlign: 'center',
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 14px',
              borderRadius: 999,
              backgroundColor: 'rgba(0, 107, 255, 0.08)',
              color: 'var(--color-accent, #006bff)',
              fontSize: 13,
              fontWeight: 600,
              border: '1px solid rgba(0, 107, 255, 0.12)',
            }}
          >
            <Sparkles size={14} />
            免费试听 · 个性化方案
          </span>

          <Heading
            level={2}
            justify="center"
            style={{
              color: 'var(--color-text-primary)',
              fontSize: 'clamp(32px, 4vw, 48px)',
              letterSpacing: '-0.03em',
            }}
          >
            开始你的提分之旅
          </Heading>
          <Text type="body" size="lg" color="secondary" justify="center" style={{ maxWidth: 480 }}>
            注册即可获取免费试听与个性化学习方案。顾问与教研团队会根据你的目标分数，定制可执行的备考节奏。
          </Text>

          <Stack
            direction="horizontal"
            gap={3}
            hAlign="center"
            wrap="wrap"
            style={{ marginTop: 'var(--spacing-5)' }}
          >
            <Link to="/register" style={{ textDecoration: 'none' }}>
              <Button
                label="立即注册"
                size="lg"
                style={{
                  backgroundColor: 'var(--color-accent, #006bff)',
                  color: '#fff',
                  boxShadow: '0 10px 28px rgba(0, 107, 255, 0.28)',
                  minWidth: 140,
                }}
              />
            </Link>

            <Button
              type="button"
              variant="secondary"
              size="lg"
              label="在线咨询"
              icon={<MessageCircle size={18} />}
              onClick={handleConsult}
              style={{
                backgroundColor: '#fff',
                border: '1px solid var(--color-border)',
                minWidth: 140,
              }}
            />
          </Stack>
        </Stack>
      </ScrollReveal>
    </section>
  );
}
