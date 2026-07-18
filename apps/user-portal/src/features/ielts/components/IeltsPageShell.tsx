import { Stack } from '@qhxh/ui';
import '../ielts.css';

interface IeltsPageShellProps {
  children: React.ReactNode;
  maxWidth?: number | string;
}

export function IeltsPageShell({ children, maxWidth = 1120 }: IeltsPageShellProps) {
  return (
    <div style={{ padding: 'var(--spacing-4)' }}>
      <Stack gap={5} style={{ maxWidth, margin: '0 auto', width: '100%' }}>
        {children}
      </Stack>
    </div>
  );
}
