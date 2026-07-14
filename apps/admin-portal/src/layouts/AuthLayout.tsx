import { Center } from '@qhxh/ui';

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <Center
      axis="both"
      width="100%"
      minHeight="100vh"
      style={{
        padding: 'var(--spacing-4)',
        backgroundColor: 'var(--color-background-body)',
      }}
    >
      {children}
    </Center>
  );
}
