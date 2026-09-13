import '../alevel.css';

interface AlevelPageShellProps {
  children: React.ReactNode;
  maxWidth?: number | string;
}

export function AlevelPageShell({ children, maxWidth = 1120 }: AlevelPageShellProps) {
  return (
    <div
      className="shell-page alevel-page"
      style={{ maxWidth, marginInline: 'auto', width: '100%' }}
    >
      <div className="alevel-page-inner">{children}</div>
    </div>
  );
}

export function AlevelEmpty({
  kicker = 'A-Level',
  title,
  description,
  action,
}: {
  kicker?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="shell-empty">
      <div className="shell-kicker">
        <i /> {kicker}
      </div>
      <h2>{title}</h2>
      {description ? <p>{description}</p> : null}
      {action}
    </div>
  );
}
