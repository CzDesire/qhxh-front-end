import { Button, EmptyState, Stack } from '@qhxh/ui';

interface PracticeLoadErrorProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  onBack?: () => void;
}

export function PracticeLoadError({
  title = '题目加载失败',
  description = '请检查网络后重试，或返回题库重新选择。',
  onRetry,
  onBack,
}: PracticeLoadErrorProps) {
  return (
    <div style={{ padding: 48 }}>
      <EmptyState title={title} description={description} />
      <Stack direction="horizontal" gap={2} hAlign="center">
        {onRetry ? <Button size="sm" variant="primary" label="重试" onClick={onRetry} /> : null}
        {onBack ? <Button size="sm" variant="secondary" label="返回" onClick={onBack} /> : null}
      </Stack>
    </div>
  );
}
