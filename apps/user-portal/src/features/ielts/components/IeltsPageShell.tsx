import { Stack } from '@qhxh/ui';
import '../ielts.css';

interface IeltsPageShellProps {
  children: React.ReactNode;
  maxWidth?: number | string;
}

export function IeltsPageShell({ children, maxWidth = 1120 }: IeltsPageShellProps) {
  return (
    <div
      className="shell-page ielts-page"
      style={{ maxWidth, marginInline: 'auto', width: '100%' }}
    >
      <Stack gap={5} style={{ width: '100%' }}>
        {children}
      </Stack>
    </div>
  );
}
