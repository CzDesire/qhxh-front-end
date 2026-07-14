import { useParams } from 'react-router-dom';
import { ReportCard, Thinking, Stack, Heading } from '@qhxh/ui';
import { useReport } from '../../features/ielts/hooks/useReport';

export default function ReportPage() {
  const { recordId } = useParams<{ recordId: string }>();
  const { data: report, isLoading } = useReport(Number(recordId));

  if (isLoading) return <Thinking variant="page" />;
  if (!report) return <div style={{ padding: 'var(--spacing-8)' }}>Report not found.</div>;

  return (
    <Stack gap={6} style={{ padding: 'var(--spacing-4)' }}>
      <Heading level={1}>Practice Report</Heading>
      <ReportCard report={report} />
    </Stack>
  );
}
