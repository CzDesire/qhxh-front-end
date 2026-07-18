import { Button, Stack, Text } from '@qhxh/ui';
import { Plus } from 'lucide-react';

interface PageHeaderProps {
  title: string;
  description?: string;
  createLabel?: string;
  onCreate?: () => void;
  extra?: React.ReactNode;
}

export function PageHeader({
  title,
  description,
  createLabel = '新建',
  onCreate,
  extra,
}: PageHeaderProps) {
  return (
    <Stack direction="horizontal" gap={4} vAlign="center" justify="between">
      <Stack gap={1}>
        <Text type="display-2" as="h1">
          {title}
        </Text>
        {description ? <Text type="supporting">{description}</Text> : null}
      </Stack>
      <Stack direction="horizontal" gap={2} vAlign="center">
        {extra}
        {onCreate ? (
          <Button label={createLabel} icon={<Plus size={16} />} onClick={onCreate} />
        ) : null}
      </Stack>
    </Stack>
  );
}
