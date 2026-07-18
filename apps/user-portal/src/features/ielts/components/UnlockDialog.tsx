import { Button, Dialog, DialogHeader, Stack, Text } from '@qhxh/ui';
import { useNavigate } from 'react-router-dom';

interface UnlockDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
}

export function UnlockDialog({
  open,
  onOpenChange,
  title = '解锁完整练习',
  description = '开通会员即可练习全部真题，获取 AI 智能评分与错题复盘。',
}: UnlockDialogProps) {
  const navigate = useNavigate();

  return (
    <Dialog isOpen={open} onOpenChange={onOpenChange}>
      <DialogHeader title={title} subtitle={description} onOpenChange={onOpenChange} />
      <div style={{ padding: 'var(--spacing-4)' }}>
        <Stack direction="horizontal" gap={2} hAlign="end">
          <Button variant="ghost" label="稍后再说" onClick={() => onOpenChange(false)} />
          <Button
            variant="primary"
            label="立即开通"
            onClick={() => {
              onOpenChange(false);
              navigate('/profile');
            }}
          />
        </Stack>
        <Text type="supporting" style={{ marginTop: 'var(--spacing-3)', display: 'block' }}>
          未登录用户将先引导登录。演示账号：demo / demo
        </Text>
      </div>
    </Dialog>
  );
}
