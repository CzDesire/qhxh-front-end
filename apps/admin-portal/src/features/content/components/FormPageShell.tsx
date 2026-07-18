import { Button, Card, Stack, Text } from '@qhxh/ui';
import { ArrowLeft } from 'lucide-react';

interface FormPageShellProps {
  title: string;
  onBack: () => void;
  children: React.ReactNode;
  maxWidth?: string | number;
}

export function FormPageShell({ title, onBack, children, maxWidth = '48rem' }: FormPageShellProps) {
  return (
    <Stack gap={6} style={{ maxWidth, marginInline: 'auto' }} padding={0}>
      <Stack direction="horizontal" gap={3} vAlign="center">
        <Button
          label="返回"
          icon={<ArrowLeft size={16} />}
          variant="secondary"
          size="sm"
          isIconOnly
          onClick={onBack}
        />
        <Text type="display-2" as="h1">
          {title}
        </Text>
      </Stack>
      <Card padding={6}>{children}</Card>
    </Stack>
  );
}
