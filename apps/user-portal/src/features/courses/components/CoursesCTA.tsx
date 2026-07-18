import { Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { Button, Heading, Stack, Text } from '@qhxh/ui';

export function CoursesCTA() {
  return (
    <section
      style={{
        paddingBlock: 'calc(var(--spacing-12) + var(--spacing-4))',
        background:
          'linear-gradient(135deg, var(--geist-blue-100) 0%, var(--geist-background-200) 55%, var(--color-background-surface) 100%)',
      }}
    >
      <Stack
        gap={4}
        hAlign="center"
        style={{
          maxWidth: 720,
          margin: '0 auto',
          paddingInline: 'var(--spacing-6)',
          textAlign: 'center',
        }}
      >
        <Heading
          level={2}
          justify="center"
          style={{ fontSize: 'clamp(28px, 4vw, 40px)', letterSpacing: '-0.03em' }}
        >
          还不确定从哪门课开始？
        </Heading>
        <Text type="body" size="lg" color="secondary" justify="center">
          注册获取个性化学习规划，或直接咨询顾问，快速匹配适合你的课程组合。
        </Text>
        <Stack
          direction="horizontal"
          gap={3}
          hAlign="center"
          wrap="wrap"
          style={{ marginTop: 'var(--spacing-3)' }}
        >
          <Link to="/register" style={{ textDecoration: 'none' }}>
            <Button label="立即注册" size="lg" />
          </Link>
          <Link to="/login" style={{ textDecoration: 'none' }}>
            <Button
              label="咨询顾问"
              variant="secondary"
              size="lg"
              icon={<MessageCircle size={18} />}
            />
          </Link>
        </Stack>
      </Stack>
    </section>
  );
}
