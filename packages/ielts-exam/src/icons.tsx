import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function baseProps({ size = 16, ...rest }: IconProps) {
  return {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    focusable: false,
    ...rest,
  };
}

export function CheckCircleIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <circle cx="12" cy="12" r="9" />
      <path d="m8.4 12.3 2.3 2.3 4.9-5" />
    </svg>
  );
}

export function ExitIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M10 5H6.5A2.5 2.5 0 0 0 4 7.5v9A2.5 2.5 0 0 0 6.5 19H10" />
      <path d="M14.5 8.5 18 12l-3.5 3.5" />
      <path d="M18 12H9" />
    </svg>
  );
}

export function VolumeIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M11 5.5 6.8 9H4v6h2.8L11 18.5z" />
      <path d="M15 9.2a4 4 0 0 1 0 5.6" />
      <path d="M17.6 6.8a7.4 7.4 0 0 1 0 10.4" />
    </svg>
  );
}

export function BookmarkIcon({ filled = false, ...props }: IconProps & { filled?: boolean }) {
  return (
    <svg {...baseProps(props)} fill={filled ? 'currentColor' : 'none'}>
      <path d="M7 4.8A1.8 1.8 0 0 1 8.8 3h6.4A1.8 1.8 0 0 1 17 4.8V21l-5-3.4L7 21z" />
    </svg>
  );
}

export function BookIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M4 5.8A2.8 2.8 0 0 1 6.8 3H11v17H6.8A2.8 2.8 0 0 0 4 22z" />
      <path d="M20 5.8A2.8 2.8 0 0 0 17.2 3H13v17h4.2A2.8 2.8 0 0 1 20 22z" />
    </svg>
  );
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="m7 10 5 5 5-5" />
    </svg>
  );
}

export function HelpIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.7 9.2a2.4 2.4 0 0 1 4.7.5c0 1.6-2.4 1.9-2.4 3.5" />
      <path d="M12 17h.01" />
    </svg>
  );
}

export function HighlighterIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="m14.2 4.2 5.6 5.6-8.1 8.1H6.4l-2-2z" />
      <path d="M12 20h8" />
    </svg>
  );
}

export function EraserIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="m4.8 14.6 7.8-7.8a2 2 0 0 1 2.8 0l2.8 2.8a2 2 0 0 1 0 2.8l-6.2 6.2H7.2z" />
      <path d="m10 12.6 5 5" />
      <path d="M13 20h7" />
    </svg>
  );
}

export function ProgressLinesIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M4 7h16" />
      <path d="M4 12h10" />
      <path d="M4 17h13" />
    </svg>
  );
}

export function ClockIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.2 1.8" />
    </svg>
  );
}

export function ArrowLeftIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M19 12H5" />
      <path d="m10 7-5 5 5 5" />
    </svg>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M5 12h14" />
      <path d="m14 7 5 5-5 5" />
    </svg>
  );
}

export function AlertIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M10.3 4.2 2.9 17a2 2 0 0 0 1.7 3h14.8a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </svg>
  );
}
