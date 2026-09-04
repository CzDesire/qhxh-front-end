export function Daisy({ size = 28 }: { size?: number }) {
  const petals = 8;
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <g fill="#ff0000" transform="translate(16 16)">
        <circle r="2.35" />
        {Array.from({ length: petals }, (_, i) => (
          <ellipse
            key={i}
            cx="0"
            cy="-7.15"
            rx="2.2"
            ry="5.55"
            transform={`rotate(${(360 / petals) * i})`}
          />
        ))}
      </g>
    </svg>
  );
}
