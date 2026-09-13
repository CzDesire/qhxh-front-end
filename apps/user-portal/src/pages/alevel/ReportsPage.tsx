import { useNavigate } from 'react-router-dom';
import { Thinking } from '@qhxh/ui';
import { AlevelEmpty, AlevelPageShell } from '../../features/alevel/components/AlevelPageShell';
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
          <div className="shell-kicker">
            <i /> 练习报告
          </div>
          <h1 className="shell-display">练习报告</h1>
          <p className="alevel-hero-desc">按套卷查看批改结果与知识点掌握度</p>
        </div>
        <button
          type="button"
          className="shell-cta shell-cta-sm shell-cta-ghost"
          onClick={() => navigate('/alevel')}
        >
          返回
        </button>
      </div>

      {isLoading ? (
        <Thinking variant="inline" label="加载中…" />
      ) : rows.length === 0 ? (
        <AlevelEmpty
          kicker="报告"
          title="还没有练习报告"
          description="完成一套真题练习后，报告会出现在这里。"
          action={
            <button
              type="button"
              className="shell-cta shell-cta-sm"
              onClick={() => navigate('/alevel/practice')}
            >
              去真题库
            </button>
          }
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
