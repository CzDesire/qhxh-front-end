import { Center } from '@qhxh/ui';

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <Center
      width="100%"
      minHeight="100vh"
      style={{
        backgroundColor: 'var(--color-background-200)',
        padding: 'var(--spacing-4)',
      }}
    >
      {children}
    </Center>
  );
}
