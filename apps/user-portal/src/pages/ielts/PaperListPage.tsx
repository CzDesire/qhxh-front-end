import { useParams, useNavigate } from 'react-router-dom';
import { Thinking, Grid, Stack, Text } from '@qhxh/ui';
import { usePapers } from '../../features/ielts/hooks/usePapers';
import { PaperCard } from '../../features/ielts/components/PaperCard';
import type { PaperDto } from '@qhxh/types';

export default function PaperListPage() {
  const { module } = useParams<{ module: string }>();
  const navigate = useNavigate();
  const { data: papers = [], isLoading } = usePapers(module || '');

  const handleClick = (paper: PaperDto) => {
    navigate(`/ielts/practice/${paper.id}`);
  };

  if (isLoading) return <Thinking variant="page" />;

  return (
    <Stack gap={4} style={{ padding: 'var(--spacing-4)' }}>
      <Text type="display-3" style={{ textTransform: 'capitalize' }}>
        {module} Papers
      </Text>
      <Grid columns={{ minWidth: 280, max: 2 }} gap={4}>
        {papers.map((paper: PaperDto) => (
          <PaperCard key={paper.id} paper={paper} onClick={handleClick} />
        ))}
      </Grid>
    </Stack>
  );
}
