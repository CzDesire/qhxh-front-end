import { Heading, Stack, Text } from '@qhxh/ui';
import type { CarouselDto } from '@qhxh/types';
import { PortalCarousel } from './PortalCarousel';

interface CarouselSectionProps {
  items: CarouselDto[];
}

export function CarouselSection({ items }: CarouselSectionProps) {
  if (items.length === 0) return null;

  return (
    <section
      style={{
        backgroundColor: 'var(--color-background-body)',
        paddingBlock: 'calc(var(--spacing-12) + var(--spacing-8))',
      }}
    >
      <div style={{ maxWidth: 1200, margin: '0 auto', paddingInline: 'var(--spacing-6)' }}>
        <Stack gap={2} hAlign="center" style={{ marginBottom: 'var(--spacing-10)' }}>
          <Text type="label" size="sm" color="accent" weight="semibold">
            精选内容
          </Text>
          <Heading level={2} justify="center">
            探索热门学习专题
          </Heading>
        </Stack>
        <PortalCarousel items={items} />
      </div>
    </section>
  );
}
