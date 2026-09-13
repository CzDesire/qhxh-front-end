import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Card, Stack, Text, Thinking } from '@qhxh/ui';
import { ALEVEL_SUBJECT_LABELS, type AlevelSubject } from '@qhxh/types';
import { AlevelEmpty, AlevelPageShell } from '../../features/alevel/components/AlevelPageShell';
import { UnlockDialog } from '../../features/ielts/components/UnlockDialog';
import { useMembership } from '../../features/ielts/hooks/useMembership';
import {
  useAlevelWrongQuestions,
  useAlevelWrongStats,
  useMasterAlevelWrongQuestion,
} from '../../features/alevel/hooks/useWrongQuestions';
import { formatRelativeTime, subjectLabel } from '../../features/alevel/utils/labels';
import '../../features/alevel/alevel.css';

const STATUS_OPTIONS = [
  { value: 'all', label: '全部状态' },
  { value: 'unmastered', label: '未掌握' },
  { value: 'reviewing', label: '复习中' },
  { value: 'mastered', label: '已掌握' },
];

const SOURCE_LABEL: Record<string, string> = {
  online: '在线练习',
  paper_judge: '试卷研判',
  photo: '拍照批改',
  manual: '手动加入',
};

const TYPE_LABEL: Record<string, string> = {
  choice: '选择',
  fill: '填空',
  essay: '解答',
  proof: '证明',
};

export default function AlevelWrongQuestionsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { canPractice } = useMembership();
  const [unlockOpen, setUnlockOpen] = useState(false);

  const subject = searchParams.get('subject') || 'all';
  const status = searchParams.get('status') || 'all';
  const questionId = searchParams.get('questionId') || undefined;

  const { data: stats, isLoading: statsLoading } = useAlevelWrongStats();
  const { data, isLoading } = useAlevelWrongQuestions({
    subject: subject === 'all' ? undefined : subject,
    status: status === 'all' ? undefined : status,
    questionId,
  });
  const master = useMasterAlevelWrongQuestion();

  if (!canPractice) {
    return (
      <AlevelPageShell>
        <AlevelEmpty
          kicker="错题集"
          title="开通完整练习后可查看错题"
          description="开通会员后可查看 A-Level 错题集并复盘巩固。"
          action={
            <button type="button" className="shell-cta" onClick={() => setUnlockOpen(true)}>
              开通完整练习
            </button>
          }
        />
        <UnlockDialog open={unlockOpen} onOpenChange={setUnlockOpen} />
      </AlevelPageShell>
    );
  }

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);
    setSearchParams(next);
  };

  const subjects = Object.keys(ALEVEL_SUBJECT_LABELS) as AlevelSubject[];

  return (
    <AlevelPageShell>
      <div className="alevel-hero">
        <div>
          <div className="shell-kicker">
            <i /> 错题集
          </div>
          <h1 className="shell-display">A-Level 错题集</h1>
          <p className="alevel-hero-desc">
            研判丢分后自动收录。选择题可重做，解答题对照细则复盘后标记掌握。
          </p>
        </div>
      </div>

      {statsLoading ? (
        <Thinking variant="inline" label="加载中…" />
      ) : (
        <div className="alevel-stats">
          <div className="alevel-stat">
            <span className="l">错题总数</span>
            <span className="v">{stats?.total ?? 0}</span>
          </div>
          <div className="alevel-stat">
            <span className="l">未掌握</span>
            <span className="v">{stats?.unmastered ?? 0}</span>
          </div>
          <div className="alevel-stat">
            <span className="l">复习中</span>
            <span className="v">{stats?.reviewing ?? 0}</span>
          </div>
          <div className="alevel-stat">
            <span className="l">已掌握</span>
            <span className="v">{stats?.mastered ?? 0}</span>
          </div>
        </div>
      )}

      <Stack direction="horizontal" gap={3} wrap="wrap">
        <select
          value={subject}
          onChange={(e) => setParam('subject', e.target.value)}
          className="alevel-select"
        >
          <option value="all">全部科目</option>
          {subjects.map((s) => (
            <option key={s} value={s}>
              {subjectLabel(s)}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setParam('status', e.target.value)}
          className="alevel-select"
        >
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </Stack>

      {isLoading ? (
        <Thinking variant="inline" label="加载中…" />
      ) : !data?.rows?.length ? (
        <AlevelEmpty
          kicker="错题集"
          title="暂无错题"
          description="在线练习答错或试卷任务研判未满分后，会自动收入错题本。"
        />
      ) : (
        <Stack gap={3}>
          {data.rows.map((item) => {
            const id = String(item.wqId ?? item.id);
            return (
              <Card key={id} padding={4} className="alevel-panel">
                <Stack gap={2}>
                  <Text type="label" color="secondary">
                    {item.subject ? subjectLabel(item.subject) : 'A-Level'}
                    {item.paperTitle ? ` · ${item.paperTitle}` : ''}
                    {item.questionNo ? ` · Q${item.questionNo}` : ''}
                    {item.questionType
                      ? ` · ${TYPE_LABEL[item.questionType] ?? item.questionType}`
                      : ''}
                    {item.source ? ` · ${SOURCE_LABEL[item.source] ?? item.source}` : ''}
                  </Text>
                  <Text type="body">{item.stem || '（切图题，进入复盘查看）'}</Text>
                  <Text type="supporting">
                    {item.score != null && item.maxScore != null
                      ? `得分 ${item.score}/${item.maxScore} · `
                      : ''}
                    错 {item.wrongCount} 次
                    {item.lastWrongAt ? ` · ${formatRelativeTime(String(item.lastWrongAt))}` : ''}
                    {item.status === 'mastered'
                      ? ' · 已掌握'
                      : item.status === 'reviewing'
                        ? ' · 复习中'
                        : ' · 未掌握'}
                  </Text>
                  <Stack direction="horizontal" gap={2}>
                    <button
                      type="button"
                      className="shell-cta shell-cta-sm"
                      onClick={() => navigate(`/alevel/wrong-questions/${id}`)}
                    >
                      {item.retryable ? '重做' : '复盘'}
                    </button>
                    <button
                      type="button"
                      className="shell-cta shell-cta-sm shell-cta-ghost"
                      onClick={() =>
                        master.mutate({ wqId: id, mastered: item.status !== 'mastered' })
                      }
                    >
                      {item.status === 'mastered' ? '取消掌握' : '标记掌握'}
                    </button>
                  </Stack>
                </Stack>
              </Card>
            );
          })}
        </Stack>
      )}
    </AlevelPageShell>
  );
}
