const PALETTES = [
  { bg: '#E8F1FF', fg: '#0059EC', edge: '#dbeafe' },
  { bg: '#ECFDF5', fg: '#047857', edge: '#d1fae5' },
  { bg: '#F5F3FF', fg: '#6D28D9', edge: '#ede9fe' },
  { bg: '#FFF7ED', fg: '#C2410C', edge: '#ffedd5' },
  { bg: '#FDF2F8', fg: '#BE185D', edge: '#fce7f3' },
  { bg: '#F0FDFA', fg: '#0F766E', edge: '#ccfbf1' },
];

function hashName(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i += 1) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return h;
}

function initialOf(name: string) {
  const trimmed = name.trim();
  if (!trimmed) return '?';
  if (/^[A-Za-z]/.test(trimmed)) return trimmed[0]!.toUpperCase();
  return trimmed[0]!;
}

interface TeacherAvatarProps {
  name: string;
  src?: string | null;
  alt?: string;
  /** `fill` for poster cards; a number for circular chips. */
  size?: number | 'fill';
}

export function TeacherAvatar({ name, src, alt, size = 'fill' }: TeacherAvatarProps) {
  const palette = PALETTES[hashName(name) % PALETTES.length]!;
  const initial = initialOf(name);
  const fill = size === 'fill';
  const px = fill ? undefined : size;
  const fontSize = fill ? 'clamp(56px, 8vw, 80px)' : Math.max(14, Math.round((px ?? 48) * 0.42));

  const frame: React.CSSProperties = fill
    ? { width: '100%', height: '100%' }
    : {
        width: px,
        height: px,
        borderRadius: '50%',
        overflow: 'hidden',
        flexShrink: 0,
      };

  if (src) {
    return (
      <div style={frame}>
        <img
          src={src}
          alt={alt || name}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
          }}
        />
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={alt || name}
      style={{
        ...frame,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: `radial-gradient(ellipse at 50% 35%, ${palette.bg} 0%, ${palette.edge} 70%, #f8fafc 100%)`,
        position: 'relative',
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          width: '68%',
          height: '68%',
          borderRadius: '50%',
          backgroundColor: '#fff',
          opacity: 0.55,
          top: '14%',
        }}
      />
      <span
        style={{
          position: 'relative',
          zIndex: 1,
          fontSize,
          fontWeight: 600,
          color: palette.fg,
          letterSpacing: '-0.04em',
          lineHeight: 1,
          opacity: 0.95,
          fontFamily: 'Georgia, "Songti SC", serif',
        }}
      >
        {initial}
      </span>
    </div>
  );
}
