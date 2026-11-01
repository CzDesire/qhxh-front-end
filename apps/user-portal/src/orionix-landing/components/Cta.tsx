import { Link } from 'react-router-dom';

type CtaProps = {
  href?: string;
  to?: string;
  children: string;
  variant?: 'dark' | 'light';
  className?: string;
  onClick?: () => void;
  /** 弹窗入口标记，仅在渲染 <button> 时生效 */
  ariaHasPopup?: 'dialog';
};

export function Cta({
  href,
  to,
  children,
  variant = 'dark',
  className = '',
  onClick,
  ariaHasPopup,
}: CtaProps) {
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

  // 没有跳转目标时作为按钮使用（如打开预约咨询弹窗）
  if (!href) {
    return (
      <button type="button" className={cls} onClick={onClick} aria-haspopup={ariaHasPopup}>
        {inner}
      </button>
    );
  }

  return (
    <a className={cls} href={href} onClick={onClick}>
      {inner}
    </a>
  );
}
