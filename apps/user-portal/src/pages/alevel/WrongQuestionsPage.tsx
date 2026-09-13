import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button, Card, EmptyState, Grid, Stack, StatCard, Text, Thinking } from '@qhxh/ui';
import { Heading } from '@astryxdesign/core/Heading';
import { ALEVEL_SUBJECT_LABELS, type AlevelSubject } from '@qhxh/types';
import { AlevelPageShell } from '../../features/alevel/components/AlevelPageShell';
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
        <EmptyState
          title="该功能需要付费解锁"
          description="开通会员后可查看 A-Level 错题集并复盘巩固"
          actions={<Button label="了解会员" onClick={() => setUnlockOpen(true)} />}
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
          <div className="alevel-kicker">Wrong Book</div>
          <Heading level={1}>A-Level 错题集</Heading>
          <p className="alevel-hero-desc">
            研判丢分后自动收录。选择题可重做，解答题对照细则复盘后标记掌握。
          </p>
        </div>
      </div>

      {statsLoading ? (
        <Thinking />
      ) : (
        <Grid columns={{ minWidth: 140, max: 4 }} gap={3}>
          <StatCard title="错题总数" value={stats?.total ?? 0} />
          <StatCard title="未掌握" value={stats?.unmastered ?? 0} />
          <StatCard title="复习中" value={stats?.reviewing ?? 0} />
          <StatCard title="已掌握" value={stats?.mastered ?? 0} />
        </Grid>
      )}

      <Stack direction="horizontal" gap={3} wrap="wrap">
        <select
          value={subject}
          onChange={(e) => setParam('subject', e.target.value)}
          style={selectStyle}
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
          style={selectStyle}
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
        <EmptyState
          title="暂无错题"
          description="在线练习答错或试卷任务 AI 研判未满分后，会自动收入错题本"
        />
      ) : (
        <Stack gap={3}>
          {data.rows.map((item) => {
            const id = String(item.wqId ?? item.id);
            return (
              <Card key={id} padding={4}>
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
                    错 {item.wrongCount} 次 ·{' '}
                    {item.lastWrongAt ? formatRelativeTime(String(item.lastWrongAt)) : ''} ·{' '}
                    {item.status === 'mastered'
                      ? '已掌握'
                      : item.status === 'reviewing'
                        ? '复习中'
                        : '未掌握'}
                  </Text>
                  <Stack direction="horizontal" gap={2}>
                    <Button
                      size="sm"
                      label={item.retryable ? '重做' : '复盘'}
                      onClick={() => navigate(`/alevel/wrong-questions/${id}`)}
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      label={item.status === 'mastered' ? '取消掌握' : '标记掌握'}
                      onClick={() =>
                        master.mutate({ wqId: id, mastered: item.status !== 'mastered' })
                      }
                    />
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

const selectStyle: React.CSSProperties = {
  height: 36,
  borderRadius: 6,
  border: '1px solid var(--color-border)',
  paddingInline: 12,
};
