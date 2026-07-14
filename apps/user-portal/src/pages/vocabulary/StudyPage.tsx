import { useParams, Link } from 'react-router-dom';
import { Thinking, ProgressBar, EmptyState, Button, Stack } from '@qhxh/ui';
import { useStudySession } from '../../features/vocabulary/hooks/useStudySession';
import { FlashCard } from '../../features/vocabulary/components/FlashCard';

export default function StudyPage() {
  const { bookId } = useParams<{ bookId: string }>();
  const { currentWord, isLoading, handleRate, progress } = useStudySession(Number(bookId));

  if (isLoading) return <Thinking variant="page" />;

  if (!currentWord) {
    return (
      <Stack style={{ padding: 'var(--spacing-4)' }}>
        <EmptyState
          title="Session Complete"
          description="Great job! Go review to reinforce memory."
          actions={
            <Link to="/vocabulary/review" style={{ textDecoration: 'none' }}>
              <Button label="Start Review" />
            </Link>
          }
        />
      </Stack>
    );
  }

  return (
    <Stack gap={6} style={{ padding: 'var(--spacing-4)' }}>
      <ProgressBar value={progress} />
      <FlashCard word={currentWord} onRate={handleRate} />
    </Stack>
  );
}
