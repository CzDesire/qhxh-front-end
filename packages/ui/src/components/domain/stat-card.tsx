import { Card } from '@astryxdesign/core/Card';
import { Stack } from '@astryxdesign/core/Stack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';

interface StatCardProps {
  title: string;
  value: string | number;
  change?: string;
  style?: React.CSSProperties;
}

export function StatCard({ title, value, change, style }: StatCardProps) {
  return (
    <Card padding={5} style={style}>
      <Stack gap={1}>
        <Text type="label" color="secondary">
          {title}
        </Text>
        <Heading level={2}>{value}</Heading>
        {change && (
          <Text type="label" color="accent">
            {change}
          </Text>
        )}
      </Stack>
    </Card>
  );
}
