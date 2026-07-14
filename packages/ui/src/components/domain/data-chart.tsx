import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';

interface DataChartProps {
  title?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}

export function DataChart({ title, style, children }: DataChartProps) {
  const contentStyle: React.CSSProperties = { minHeight: 200 };
  if (title) {
    contentStyle.marginTop = 'var(--spacing-4)';
  }

  return (
    <Card padding={4} style={style}>
      {title && <Heading level={3}>{title}</Heading>}
      <div style={contentStyle}>{children}</div>
    </Card>
  );
}
