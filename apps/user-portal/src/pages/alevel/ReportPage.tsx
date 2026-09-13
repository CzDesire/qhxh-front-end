import { useNavigate, useParams } from 'react-router-dom';
import { Thinking } from '@qhxh/ui';
import { AlevelEmpty, AlevelPageShell } from '../../features/alevel/components/AlevelPageShell';
import { AIReportCard } from '../../features/alevel/components/AIReportCard';
import { useAlevelReport } from '../../features/alevel/hooks/useAlevelReport';
import '../../features/alevel/alevel.css';

export default function ReportPage() {
  const { recordId } = useParams<{ recordId: string }>();
  const navigate = useNavigate();
  const { data: report, isLoading } = useAlevelReport(Number(recordId));

  if (isLoading) return <Thinking variant="page" label="加载中…" />;

  if (!report) {
    return (
      <AlevelPageShell>
        <AlevelEmpty
          kicker="报告"
          title="报告不存在"
          description="记录可能已失效或尚未生成。"
          action={
            <button
              type="button"
              className="shell-cta shell-cta-sm"
              onClick={() => navigate('/alevel/reports')}
            >
              返回报告列表
            </button>
          }
        />
      </AlevelPageShell>
    );
  }

  return (
    <AlevelPageShell maxWidth={800}>
      <div className="alevel-hero">
        <div>
          <div className="shell-kicker">
            <i /> 练习报告
          </div>
          <h1 className="shell-display">练习报告详情</h1>
        </div>
        <button
          type="button"
          className="shell-cta shell-cta-sm shell-cta-ghost"
          onClick={() => navigate('/alevel/reports')}
        >
          返回列表
        </button>
      </div>
      <AIReportCard report={report} />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="shell-cta" onClick={() => navigate('/alevel/practice')}>
          再练一套
        </button>
        <button
          type="button"
          className="shell-cta shell-cta-ghost"
          onClick={() => navigate('/alevel/wrong-questions')}
        >
          查看错题集
        </button>
        <button
          type="button"
          className="shell-cta shell-cta-ghost"
          onClick={() => navigate('/alevel/knowledge-points')}
        >
          知识点导航
        </button>
      </div>
    </AlevelPageShell>
  );
}
