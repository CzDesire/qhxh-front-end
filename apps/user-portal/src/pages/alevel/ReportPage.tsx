import { useNavigate, useParams } from 'react-router-dom';
import { Button, EmptyState, Thinking } from '@qhxh/ui';
import { Heading } from '@astryxdesign/core/Heading';
import { AlevelPageShell } from '../../features/alevel/components/AlevelPageShell';
import { AIReportCard } from '../../features/alevel/components/AIReportCard';
import { useAlevelReport } from '../../features/alevel/hooks/useAlevelReport';
import '../../features/alevel/alevel.css';

export default function ReportPage() {
  const { recordId } = useParams<{ recordId: string }>();
  const navigate = useNavigate();
  const { data: report, isLoading } = useAlevelReport(Number(recordId));

  if (isLoading) return <Thinking variant="page" label="加载报告…" />;

  if (!report) {
    return (
      <AlevelPageShell>
        <EmptyState title="报告不存在" description="记录可能已失效或尚未生成" />
        <Button label="返回报告列表" onClick={() => navigate('/alevel/reports')} />
      </AlevelPageShell>
    );
  }

  return (
    <AlevelPageShell maxWidth={800}>
      <div className="alevel-hero">
        <div>
          <div className="alevel-kicker">AI Grading Report</div>
          <Heading level={1}>练习报告详情</Heading>
        </div>
        <Button
          variant="ghost"
          size="sm"
          label="返回列表"
          onClick={() => navigate('/alevel/reports')}
        />
      </div>
      <AIReportCard report={report} />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <Button label="再练一套" onClick={() => navigate('/alevel/practice')} />
        <Button
          variant="secondary"
          label="查看错题集"
          onClick={() => navigate('/alevel/wrong-questions')}
        />
        <Button
          variant="secondary"
          label="知识点导航"
          onClick={() => navigate('/alevel/knowledge-points')}
        />
      </div>
    </AlevelPageShell>
  );
}
