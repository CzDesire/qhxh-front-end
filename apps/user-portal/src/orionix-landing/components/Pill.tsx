export function Pill({ children }: { children: string }) {
  return (
    <div className="pill">
      <span className="pill-dot" aria-hidden="true" />
      <span className="pill-label">{children}</span>
    </div>
  );
}
