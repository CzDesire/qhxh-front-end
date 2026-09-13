import { Thinking } from '@qhxh/ui';
import { useReviewPlan } from '../../features/vocabulary/hooks/useReviewPlan';
import { ReviewScheduler } from '../../features/vocabulary/components/ReviewScheduler';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';

export default function ReviewPage() {
  const { data: words = [], isLoading } = useReviewPlan();

  if (isLoading) return <Thinking variant="page" label="加载中…" />;

  return (
    <IeltsPageShell>
      <p className="shell-kicker">
        <i />
        复习
      </p>
      <h1 className="shell-display">今日复习</h1>
      {words.length === 0 ? (
        <div className="shell-empty">
          <p>今天没有待复习单词。</p>
        </div>
      ) : (
        <>
          <p style={{ margin: '0 0 16px', color: 'var(--shell-muted, #656565)' }}>
            共 {words.length} 个词，按掌握程度标记即可。
          </p>
          <ReviewScheduler words={words} />
        </>
      )}
    </IeltsPageShell>
  );
}
