import { Thinking, Stack, Heading } from '@qhxh/ui';
import { useReviewPlan } from '../../features/vocabulary/hooks/useReviewPlan';
import { ReviewScheduler } from '../../features/vocabulary/components/ReviewScheduler';

export default function ReviewPage() {
  const { data: words = [], isLoading } = useReviewPlan();

  if (isLoading) return <Thinking variant="page" />;

  return (
    <Stack gap={4} style={{ padding: 'var(--spacing-4)' }}>
      <Heading level={1}>Today&apos;s Review ({words.length})</Heading>
      <ReviewScheduler words={words} />
    </Stack>
  );
}
