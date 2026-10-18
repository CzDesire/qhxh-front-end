import { Link } from 'react-router-dom';
import { Stack } from '@qhxh/ui';
import { Daisy } from '../orionix-landing/components/Daisy';
import { BRAND_NAME } from './navConfig';
import '@fontsource-variable/fraunces/full.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import './product-shell.css';

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="product-shell"
      style={{
        minHeight: '100vh',
        background: 'var(--shell-bg, #f9f8f6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px 16px',
      }}
    >
      <Stack gap={5} vAlign="center" style={{ width: '100%', maxWidth: 440 }}>
        <Link to="/" className="shell-brand" aria-label={BRAND_NAME}>
          <Daisy size={22} />
          <span className="shell-brand-name">{BRAND_NAME}</span>
        </Link>
        {children}
      </Stack>
    </div>
  );
}
