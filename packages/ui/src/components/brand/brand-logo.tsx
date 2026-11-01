import type { CSSProperties } from 'react';

/** 公司 Logo，静态资源位于各端 public/logo.png */
const LOGO_SRC = `${import.meta.env.BASE_URL}logo.png`;

interface BrandLogoProps {
  size?: number;
  alt?: string;
  className?: string;
  style?: CSSProperties;
}

export function BrandLogo({ size = 28, alt = '', className, style }: BrandLogoProps) {
  return (
    <img
      src={LOGO_SRC}
      alt={alt}
      width={size}
      height={size}
      className={className}
      draggable={false}
      style={{
        display: 'block',
        width: size,
        height: size,
        objectFit: 'contain',
        flexShrink: 0,
        ...style,
      }}
    />
  );
}
