import { Star, User } from 'lucide-react';
import { Card, Stack, Text } from '@qhxh/ui';
import type { TestimonialDto } from '@qhxh/types';
import { QuoteIcon } from './QuoteIcon';

interface TestimonialCardProps {
  testimonial: TestimonialDto;
}

export function TestimonialCard({ testimonial }: TestimonialCardProps) {
  return (
    <Card
      padding={6}
      data-testid="testimonial-card"
      style={{
        height: '100%',
        backgroundColor: 'var(--color-background-surface)',
        border: '1px solid var(--color-border)',
      }}
    >
      <Stack gap={4} style={{ height: '100%' }}>
        <QuoteIcon size={28} />

        <Text
          data-testid="testimonial-body"
          type="body"
          size="lg"
          color="secondary"
          textWrap="wrap"
          style={{ flex: 1, lineHeight: 1.65 }}
        >
          {testimonial.content}
        </Text>

        <Stack direction="horizontal" gap={0.5}>
          {Array.from({ length: 5 }).map((_, idx) => (
            <Star
              key={idx}
              size={16}
              style={{
                fill: idx < testimonial.rating ? '#fbbf24' : 'transparent',
                color: idx < testimonial.rating ? '#fbbf24' : 'var(--color-gray-400)',
              }}
            />
          ))}
        </Stack>

        <Stack direction="horizontal" gap={3} vAlign="center">
          {testimonial.avatar ? (
            <img
              src={testimonial.avatar}
              alt={testimonial.nickname}
              style={{
                width: 44,
                height: 44,
                borderRadius: '50%',
                objectFit: 'cover',
              }}
            />
          ) : (
            <Stack
              vAlign="center"
              hAlign="center"
              style={{
                width: 44,
                height: 44,
                borderRadius: '50%',
                backgroundColor: 'var(--color-background-muted)',
              }}
            >
              <User size={20} color="var(--color-text-secondary)" />
            </Stack>
          )}
          <Stack gap={0.5} style={{ minWidth: 0 }}>
            <Text type="label" weight="medium" maxLines={1}>
              {testimonial.nickname}
            </Text>
            {testimonial.courseName && (
              <Text type="supporting" maxLines={1}>
                {testimonial.courseName}
              </Text>
            )}
          </Stack>
        </Stack>
      </Stack>
    </Card>
  );
}
