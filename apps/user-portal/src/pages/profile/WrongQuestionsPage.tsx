import { useNavigate, useSearchParams } from 'react-router-dom';
import { Stack, Text, Thinking } from '@qhxh/ui';
import {
  useMeWrongQuestions,
  useMeWrongStats,
} from '../../features/profile/hooks/useMeWrongQuestions';
import { formatRelativeTime, subjectLabel } from '../../features/alevel/utils/labels';
import { IELTS_SUBJECT_LABELS, type IeltsSubject } from '@qhxh/types';

const EXAM_TABS = [
  { value: 'all', label: '全部' },
  { value: 'ielts', label: '雅思' },
  { value: 'alevel', label: 'A-Level' },
];

const STATUS_OPTIONS = [
  { value: 'all', label: '全部状态' },
  { value: 'unmastered', label: '未掌握' },
  { value: 'reviewing', label: '复习中' },
  { value: 'mastered', label: '已掌握' },
];

function examLabel(examType?: string) {
  if (examType === 'ielts') return '雅思';
  if (examType === 'alevel') return 'A-Level';
  return examType || '';
}

function subjectText(examType: string | undefined, subject?: string) {
  if (!subject) return '';
  if (examType === 'ielts') {
    return IELTS_SUBJECT_LABELS[subject as IeltsSubject] ?? subject;
  }
  return subjectLabel(subject);
}

export default function ProfileWrongQuestionsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const examType = searchParams.get('examType') || 'all';
  const status = searchParams.get('status') || 'all';

  const { data: stats, isLoading: statsLoading } = useMeWrongStats();
  const { data, isLoading } = useMeWrongQuestions({
    examType: examType === 'all' ? undefined : examType,
    status: status === 'all' ? undefined : status,
  });

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);
    setSearchParams(next);
  };

  const total = stats?.total;

  return (
    <Stack gap={4}>
      <style>{`
        .profile-wq-tabs {
          display: flex;
          flex-wrap: wrap;
          gap: 28px;
          border-bottom: 1px solid var(--shell-hairline-strong);
        }
        .profile-wq-tab {
          appearance: none;
          border: 0;
          background: transparent;
          padding: 0 0 14px;
          margin-bottom: -1px;
          border-bottom: 1px solid transparent;
          font: inherit;
          font-size: 14px;
          color: var(--shell-muted);
          cursor: pointer;
        }
        .profile-wq-tab.is-on {
          color: var(--shell-ink);
          border-bottom-color: var(--shell-ink);
        }
        .profile-wq-stats {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 8px;
        }
        .profile-wq-stat {
          padding: 12px 14px;
          border: 1px solid var(--shell-hairline-strong);
          border-radius: var(--shell-radius);
          background: var(--shell-paper);
        }
        .profile-wq-stat span {
          display: block;
          font-size: 12px;
          color: var(--shell-muted);
        }
        .profile-wq-stat strong {
          display: block;
          margin-top: 4px;
          font-size: 20px;
          font-weight: 500;
          letter-spacing: -0.03em;
        }
        .profile-wq-row {
          display: block;
          padding: 16px 18px;
          border: 1px solid var(--shell-hairline-strong);
          border-radius: var(--shell-radius);
          background: var(--shell-surface);
        }
        .profile-wq-row + .profile-wq-row { margin-top: 8px; }
        .profile-wq-select {
          height: 36px;
          border-radius: var(--shell-radius);
          border: 1px solid var(--shell-hairline-strong);
          padding-inline: 12px;
          background: var(--shell-surface);
          color: var(--shell-ink);
          font: inherit;
        }
        @media (max-width: 720px) {
          .profile-wq-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
      `}</style>
      <div>
        <h2 style={{ margin: 0, fontSize: 22, fontWeight: 500, letterSpacing: '-0.03em' }}>
          错题集
        </h2>
        <Text type="supporting">汇总雅思真题与 A-Level 丢分题，复习时跳回对应模块。</Text>
      </div>

      {statsLoading ? (
        <Thinking />
      ) : (
        <div className="profile-wq-stats">
          <div className="profile-wq-stat">
            <span>合计</span>
            <strong>{total?.total ?? 0}</strong>
          </div>
          <div className="profile-wq-stat">
            <span>未掌握</span>
            <strong>{total?.unmastered ?? 0}</strong>
          </div>
          <div className="profile-wq-stat">
            <span>雅思</span>
            <strong>{stats?.ielts?.total ?? 0}</strong>
          </div>
          <div className="profile-wq-stat">
            <span>A-Level</span>
            <strong>{stats?.alevel?.total ?? 0}</strong>
          </div>
        </div>
      )}

      <Stack direction="horizontal" gap={3} wrap="wrap" vAlign="center">
        <div className="profile-wq-tabs" role="tablist" aria-label="考试类型">
          {EXAM_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              className={`profile-wq-tab${examType === tab.value ? ' is-on' : ''}`}
              onClick={() => setParam('examType', tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <select
          value={status}
          onChange={(e) => setParam('status', e.target.value)}
          className="profile-wq-select"
        >
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </Stack>

      {isLoading ? (
        <Thinking />
      ) : !data?.rows?.length ? (
        <div className="shell-empty">
          <h2>还没有错题</h2>
          <p>完成雅思听/读或 A-Level 研判后，丢分题会自动出现在这里。</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="shell-cta shell-cta-sm"
              onClick={() => navigate('/ielts/practice')}
            >
              去雅思练习
            </button>
            <button
              type="button"
              className="shell-cta shell-cta-sm shell-cta-ghost"
              onClick={() => navigate('/alevel/practice')}
            >
              去 A-Level
            </button>
          </div>
        </div>
      ) : (
        <div>
          {data.rows.map((item) => {
            const path =
              item.detailPath ||
              (item.examType === 'ielts'
                ? `/ielts/wrong-questions/${item.wqId ?? item.id}`
                : `/alevel/wrong-questions/${item.wqId ?? item.id}`);
            return (
              <article key={`${item.examType}-${item.id}`} className="profile-wq-row">
                <Stack gap={2}>
                  <Text type="label" color="secondary">
                    {examLabel(item.examType)}
                    {item.subject ? ` · ${subjectText(item.examType, item.subject)}` : ''}
                    {item.paperTitle || item.setTitle
                      ? ` · ${item.paperTitle || item.setTitle}`
                      : ''}
                    {item.questionNo ? ` · Q${item.questionNo}` : ''}
                  </Text>
                  <Text type="body">{item.stem || '（进入详情查看题干）'}</Text>
                  <Text type="supporting">
                    {item.score != null && item.maxScore != null
                      ? `${item.score}/${item.maxScore} · `
                      : ''}
                    错 {item.wrongCount ?? 1} 次
                    {item.lastWrongAt ? ` · ${formatRelativeTime(String(item.lastWrongAt))}` : ''}
                    {item.status === 'mastered'
                      ? ' · 已掌握'
                      : item.status === 'reviewing'
                        ? ' · 复习中'
                        : ' · 未掌握'}
                  </Text>
                  <button
                    type="button"
                    className="shell-cta shell-cta-sm"
                    onClick={() => navigate(path)}
                  >
                    去复习
                  </button>
                </Stack>
              </article>
            );
          })}
        </div>
      )}
    </Stack>
  );
}
