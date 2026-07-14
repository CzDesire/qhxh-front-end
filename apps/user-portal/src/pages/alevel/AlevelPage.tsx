import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Grid, Stack, Text, Thinking } from '@qhxh/ui';
import { useAlevelPapers } from '../../features/alevel/hooks/useAlevelPapers';
import type { AlevelPaperDto, AlevelSubject } from '@qhxh/types';
import { PaperCard } from '../../features/ielts/components/PaperCard';

const SUBJECTS: { key: AlevelSubject; label: string }[] = [
  { key: 'math', label: 'Math' },
  { key: 'physics', label: 'Physics' },
  { key: 'chemistry', label: 'Chemistry' },
  { key: 'biology', label: 'Biology' },
  { key: 'economics', label: 'Economics' },
];

export default function AlevelPage() {
  const navigate = useNavigate();
  const [subject, setSubject] = useState<AlevelSubject>('math');
  const { data: papers = [], isLoading } = useAlevelPapers(subject);

  const handleClick = (paper: AlevelPaperDto) => {
    navigate(`/alevel/practice/${paper.id}`);
  };

  return (
    <Stack gap={4} style={{ padding: 'var(--spacing-4)' }}>
      <Text type="display-3">A-Level Practice</Text>

      <Stack direction="horizontal" gap={2} wrap="wrap">
        {SUBJECTS.map((s) => (
          <Button
            key={s.key}
            variant={subject === s.key ? 'primary' : 'secondary'}
            size="sm"
            label={s.label}
            onClick={() => setSubject(s.key)}
          />
        ))}
      </Stack>

      {isLoading ? (
        <Thinking variant="page" />
      ) : (
        <Grid columns={{ minWidth: 280, max: 2 }} gap={4}>
          {papers.map((paper: AlevelPaperDto) => (
            <PaperCard key={paper.id} paper={paper} onClick={handleClick} />
          ))}
        </Grid>
      )}
    </Stack>
  );
}
