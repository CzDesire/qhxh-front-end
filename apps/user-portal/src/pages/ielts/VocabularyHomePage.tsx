import { useNavigate } from 'react-router-dom';
import { Button, Card, Grid, Heading, Stack, Text, Thinking } from '@qhxh/ui';
import { Book } from 'lucide-react';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';
import { useWordBooks } from '../../features/vocabulary/hooks/useWordBooks';
import { useMembership } from '../../features/ielts/hooks/useMembership';
import { useState } from 'react';
import { UnlockDialog } from '../../features/ielts/components/UnlockDialog';

export default function VocabularyHomePage() {
  const navigate = useNavigate();
  const { data: books = [], isLoading } = useWordBooks();
  const { canPractice } = useMembership();
  const [unlockOpen, setUnlockOpen] = useState(false);

  if (isLoading) return <Thinking variant="page" />;

  return (
    <IeltsPageShell>
      <Stack gap={2}>
        <Heading level={1}>背单词</Heading>
        <Text type="supporting">选择单词书，开始新学或复习</Text>
      </Stack>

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
                  borderRadius: 6,
                }}
              />
            ) : (
              <Stack
                vAlign="center"
                hAlign="center"
                style={{
                  width: '100%',
                  aspectRatio: '4 / 3',
                  backgroundColor: 'var(--color-gray-100)',
                  borderRadius: 6,
                }}
              >
                <Book size={48} color="var(--color-text-secondary)" />
              </Stack>
            )}
            <Text type="label" weight="medium" style={{ marginTop: 12 }}>
              {book.name}
            </Text>
            <Text type="supporting">{book.wordCount} 词</Text>
            <Stack direction="horizontal" gap={2} style={{ marginTop: 16 }}>
              <Button
                label={canPractice ? '开始学习' : '🔒 解锁学习'}
                onClick={() => {
                  if (!canPractice) {
                    setUnlockOpen(true);
                    return;
                  }
                  navigate(`/ielts/vocabulary/learn?bookId=${book.id}&mode=new`);
                }}
                style={{ flex: 1 }}
                isDisabled={!canPractice}
              />
              <Button
                variant="secondary"
                label="复习"
                onClick={() => {
                  if (!canPractice) {
                    setUnlockOpen(true);
                    return;
                  }
                  navigate(`/ielts/vocabulary/learn?bookId=${book.id}&mode=review`);
                }}
                style={{ flex: 1 }}
              />
            </Stack>
          </Card>
        ))}
      </Grid>

      <Button
        variant="secondary"
        label="查看词汇统计"
        onClick={() => {
          if (!canPractice) setUnlockOpen(true);
          else navigate('/ielts/vocabulary/stats');
        }}
      />

      <UnlockDialog
        open={unlockOpen}
        onOpenChange={setUnlockOpen}
        title="解锁背单词"
        description="开通会员解锁艾宾浩斯复习计划与词汇掌握度统计"
      />
    </IeltsPageShell>
  );
}
