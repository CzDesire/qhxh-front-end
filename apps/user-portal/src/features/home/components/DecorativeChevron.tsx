interface DecorativeChevronProps {
  size?: number;
  color?: string;
  style?: React.CSSProperties;
}

export function DecorativeChevron({
  size = 480,
  color = 'rgba(255, 255, 255, 0.08)',
  style,
}: DecorativeChevronProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0, ...style }}
    >
      <path
        d="M40 20 L140 100 L40 180"
        stroke={color}
        strokeWidth="18"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M80 20 L180 100 L80 180"
        stroke={color}
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
