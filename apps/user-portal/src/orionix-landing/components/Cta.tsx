import { Link } from 'react-router-dom';

type CtaProps = {
  href?: string;
  to?: string;
  children: string;
  variant?: 'dark' | 'light';
  className?: string;
  onClick?: () => void;
};

export function Cta({ href, to, children, variant = 'dark', className = '', onClick }: CtaProps) {
  const cls = `cta cta-${variant}${className ? ` ${className}` : ''}`;
  const inner = (
    <span className="cta-track">
      <span className="cta-label">{children}</span>
      <span className="cta-label" aria-hidden="true">
        {children}
      </span>
    </span>
  );

  if (to) {
    return (
      <Link className={cls} to={to} onClick={onClick}>
        {inner}
      </Link>
    );
  }

  return (
    <a className={cls} href={href} onClick={onClick}>
      {inner}
    </a>
  );
}
