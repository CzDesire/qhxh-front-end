import { Stack } from '@qhxh/ui';

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <Stack
      justify="center"
      vAlign="center"
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--color-background-body)',
        paddingInline: 'var(--spacing-4)',
      }}
    >
      {children}
    </Stack>
  );
}
