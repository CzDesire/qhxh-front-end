import { useNavigate } from 'react-router-dom';
import { Button, EmptyState, Thinking } from '@qhxh/ui';
import { Heading } from '@astryxdesign/core/Heading';
import { AlevelPageShell } from '../../features/alevel/components/AlevelPageShell';
import { useAlevelReports } from '../../features/alevel/hooks/useAlevelReport';
import { formatRelativeTime, subjectLabel } from '../../features/alevel/utils/labels';
import '../../features/alevel/alevel.css';

export default function ReportsPage() {
  const navigate = useNavigate();
  const { data, isLoading } = useAlevelReports();
  const rows = data?.rows ?? [];

  return (
    <AlevelPageShell>
      <div className="alevel-hero">
        <div>
          <div className="alevel-kicker">Practice Reports</div>
          <Heading level={1}>练习报告</Heading>
          <p className="alevel-hero-desc">按套卷查看 AI 批改与知识点掌握度分析</p>
        </div>
        <Button variant="ghost" size="sm" label="返回" onClick={() => navigate('/alevel')} />
      </div>

      {isLoading ? (
        <Thinking variant="inline" label="加载报告…" />
      ) : rows.length === 0 ? (
        <EmptyState
          title="还没有练习报告"
          description="完成一套真题练习后，报告会出现在这里"
        />
      ) : (
        <div className="alevel-activity-list">
          {rows.map((report) => (
            <button
              key={report.recordId}
              type="button"
              className="alevel-activity-item"
              onClick={() => navigate(`/alevel/report/${report.recordId}`)}
            >
              <span className="dot" aria-hidden />
              <span className="body">
                <div className="title">{report.title}</div>
                <div className="sub">
                  {report.subject ? subjectLabel(report.subject) : 'A-Level'} · {report.score}/
                  {report.totalScore}
                  {report.manualReview ? ' · 人工复核' : ''}
                </div>
              </span>
              <span className="time">
                {report.createdAt ? formatRelativeTime(report.createdAt) : ''}
              </span>
            </button>
          ))}
        </div>
      )}
    </AlevelPageShell>
  );
}
