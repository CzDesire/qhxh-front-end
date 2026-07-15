interface QuoteIconProps {
  size?: number;
  color?: string;
  style?: React.CSSProperties;
}

export function QuoteIcon({ size = 32, color = 'var(--color-accent)', style }: QuoteIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={color}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0, ...style }}
    >
      <path d="M4.583 17.321C3.553 16.227 3 15 3 13.011c0-3.5 2.457-6.637 6.03-8.188l.893 1.378c-3.182 1.384-4.232 3.813-4.35 5.255.424-.127.86-.203 1.33-.203 2.084 0 3.79 1.566 3.79 3.72 0 2.08-1.706 3.68-3.79 3.68-1.32 0-2.41-.66-3.12-1.632zm10 0C13.553 16.227 13 15 13 13.011c0-3.5 2.457-6.637 6.03-8.188l.893 1.378c-3.182 1.384-4.232 3.813-4.35 5.255.424-.127.86-.203 1.33-.203 2.084 0 3.79 1.566 3.79 3.72 0 2.08-1.706 3.68-3.79 3.68-1.32 0-2.41-.66-3.12-1.632z" />
    </svg>
  );
}
