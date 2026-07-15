import { Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { Button, Heading, Stack, Text } from '@qhxh/ui';
import { ScrollReveal } from './ScrollReveal';

interface CTASectionProps {
  onConsultClick?: () => void;
}

export function CTASection({ onConsultClick }: CTASectionProps) {
  return (
    <section
      style={{
        background:
          'linear-gradient(135deg, var(--color-accent-muted) 0%, var(--color-background-surface) 100%)',
        paddingBlock: 'calc(var(--spacing-12) + var(--spacing-8))',
      }}
    >
      <ScrollReveal hAlign="center">
        <Stack
          gap={4}
          hAlign="center"
          style={{
            maxWidth: 800,
            margin: '0 auto',
            paddingInline: 'var(--spacing-6)',
            textAlign: 'center',
          }}
        >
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
          <Text type="body" size="lg" color="secondary" justify="center">
            立即注册，获取免费试听与个性化学习方案
          </Text>

          <Stack
            direction="horizontal"
            gap={4}
            hAlign="center"
            wrap="wrap"
            style={{ marginTop: 'var(--spacing-6)' }}
          >
            <Link to="/register" style={{ textDecoration: 'none' }}>
              <Button label="立即注册" size="lg" />
            </Link>

            <Button
              type="button"
              variant="secondary"
              size="lg"
              label="在线咨询"
              icon={<MessageCircle size={20} />}
              onClick={onConsultClick}
              isDisabled={!onConsultClick}
            />
          </Stack>
        </Stack>
      </ScrollReveal>
    </section>
  );
}
