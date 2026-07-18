import '../alevel.css';

interface AlevelPageShellProps {
  children: React.ReactNode;
  maxWidth?: number | string;
}

export function AlevelPageShell({ children, maxWidth = 1120 }: AlevelPageShellProps) {
  return (
    <div className="alevel-page">
      <div className="alevel-page-inner" style={{ maxWidth }}>
        {children}
      </div>
    </div>
  );
}
