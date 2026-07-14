import { useNavigate } from 'react-router-dom';
import { Button, Card, Grid, Heading, Stack, Text, Thinking } from '@qhxh/ui';
import { Book } from 'lucide-react';
import { useWordBooks } from '../../features/vocabulary/hooks/useWordBooks';

export default function WordBookListPage() {
  const navigate = useNavigate();
  const { data: books = [], isLoading } = useWordBooks();

  if (isLoading) return <Thinking variant="page" />;

  return (
    <Stack gap={4} style={{ padding: 'var(--spacing-4)' }}>
      <Heading level={1}>Word Books</Heading>
      <Grid columns={{ minWidth: 240, max: 3 }} gap={4}>
        {books.map((book) => (
          <Card key={book.id} padding={4}>
            {book.coverUrl ? (
              <img
                src={book.coverUrl}
                alt={book.name}
                style={{
                  width: '100%',
                  aspectRatio: '4 / 3',
                  objectFit: 'cover',
                  borderRadius: 'var(--radius-inner)',
                }}
              />
            ) : (
              <Stack
                vAlign="center"
                hAlign="center"
                style={{
                  width: '100%',
                  aspectRatio: '4 / 3',
                  backgroundColor: 'var(--color-background-muted)',
                  borderRadius: 'var(--radius-inner)',
                }}
              >
                <Book size={48} color="var(--color-text-secondary)" />
              </Stack>
            )}
            <Text type="label" weight="medium" style={{ marginTop: 'var(--spacing-3)' }}>
              {book.name}
            </Text>
            <Text type="supporting">{book.wordCount} words</Text>
            <Stack direction="horizontal" gap={2} style={{ marginTop: 'var(--spacing-4)' }}>
              <Button
                label="Study"
                onClick={() => navigate(`/vocabulary/study/${book.id}`)}
                style={{ flex: 1 }}
              />
              <Button
                variant="secondary"
                label="Review"
                onClick={() => navigate('/vocabulary/review')}
                style={{ flex: 1 }}
              />
            </Stack>
          </Card>
        ))}
      </Grid>
    </Stack>
  );
}
