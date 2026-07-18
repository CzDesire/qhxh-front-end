import { Button, Heading, Stack, Text } from '@qhxh/ui';
import { ArrowLeft } from 'lucide-react';
import { Timer } from './Timer';

interface PracticeTopBarProps {
  title: string;
  remainingSeconds: number;
  onBack: () => void;
  onExit?: () => void;
  onExpire?: () => void;
  paused?: boolean;
  mockExamLabel?: string;
  rightExtra?: React.ReactNode;
}

export function PracticeTopBar({
  title,
  remainingSeconds,
  onBack,
  onExit,
  onExpire,
  paused,
  mockExamLabel,
  rightExtra,
}: PracticeTopBarProps) {
  return (
    <div
      style={{
        position: 'sticky',
        top: 64,
        zIndex: 20,
        backgroundColor: 'var(--color-background-surface)',
        borderBottom: '1px solid var(--color-border)',
        padding: 'var(--spacing-3) var(--spacing-4)',
      }}
    >
      <Stack direction="horizontal" hAlign="between" vAlign="center">
        <Stack direction="horizontal" gap={2} vAlign="center">
          <Button
            variant="ghost"
            size="sm"
            isIconOnly
            label="返回"
            icon={<ArrowLeft size={16} />}
            onClick={onBack}
          />
          <Heading level={4}>{title}</Heading>
          {mockExamLabel && (
            <Text type="supporting" style={{ marginLeft: 8 }}>
              {mockExamLabel}
            </Text>
          )}
        </Stack>
        <Stack direction="horizontal" gap={3} vAlign="center">
          {rightExtra}
          <Timer seconds={remainingSeconds} onExpire={onExpire} paused={paused} />
          {onExit && <Button variant="ghost" size="sm" label="退出" onClick={onExit} />}
        </Stack>
      </Stack>
    </div>
  );
}
