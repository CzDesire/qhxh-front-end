interface LionIconProps {
  size?: number;
  color?: string;
}

export function LionIcon({ size = 20, color = 'currentColor' }: LionIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <g stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        {/* Mane */}
        <path d="M12 2C9.5 4 6 5 4 8c0 3 1 6 3 8.5 1.5 1.8 3.5 3.5 5 3.5s3.5-1.7 5-3.5C19 14 20 11 20 8c-2-3-5.5-4-8-6z" />
        {/* Inner face contour */}
        <path d="M8 9c0-2.2 1.8-4 4-4s4 1.8 4 4v3c0 2-1.5 4.5-4 4.5S8 14 8 12V9z" />
        {/* Eyes */}
        <circle cx="10" cy="10.5" r="0.9" fill={color} />
        <circle cx="14" cy="10.5" r="0.9" fill={color} />
        {/* Nose / mouth */}
        <path d="M11 13h2l-1 1.5-1-1.5z" fill={color} />
        <path d="M12 14.5v1.5" />
        <path d="M10 15.5c.7.6 1.3.8 2 .8s1.3-.2 2-.8" />
      </g>
    </svg>
  );
}
