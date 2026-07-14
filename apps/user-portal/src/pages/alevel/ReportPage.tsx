import { useParams } from 'react-router-dom';
import { Thinking, Stack, Heading } from '@qhxh/ui';
import { useAlevelReport } from '../../features/alevel/hooks/useAlevelReport';
import { AIReportCard } from '../../features/alevel/components/AIReportCard';

export default function ReportPage() {
  const { recordId } = useParams<{ recordId: string }>();
  const { data: report, isLoading } = useAlevelReport(Number(recordId));

  if (isLoading) return <Thinking variant="page" />;
  if (!report) return <div style={{ padding: 'var(--spacing-8)' }}>Report not found.</div>;

  return (
    <Stack gap={6} style={{ padding: 'var(--spacing-4)' }}>
      <Heading level={1}>AI Grading Report</Heading>
      <AIReportCard report={report} />
    </Stack>
  );
}
