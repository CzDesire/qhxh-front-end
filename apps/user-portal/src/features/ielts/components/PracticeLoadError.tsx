interface PracticeLoadErrorProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  onBack?: () => void;
}

export function PracticeLoadError({
  title = '题目加载失败',
  description = '请检查网络后重试，或返回题库重新选择。',
  onRetry,
  onBack,
}: PracticeLoadErrorProps) {
  return (
    <div className="shell-page">
      <div className="shell-empty">
        <p className="shell-kicker">
          <i />
          加载失败
        </p>
        <h1 className="shell-display">{title}</h1>
        <p>{description}</p>
        {onRetry ? (
          <button type="button" className="shell-cta shell-cta-sm" onClick={onRetry}>
            重试
          </button>
        ) : null}
        {onBack ? (
          <button type="button" className="shell-cta shell-cta-sm shell-cta-ghost" onClick={onBack}>
            返回
          </button>
        ) : null}
      </div>
    </div>
  );
}
