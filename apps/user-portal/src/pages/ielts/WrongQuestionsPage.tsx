import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Button,
  Card,
  EmptyState,
  Grid,
  Heading,
  Stack,
  StatCard,
  Text,
  Thinking,
} from '@qhxh/ui';
import { IELTS_SUBJECT_LABELS } from '@qhxh/types';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';
import { PartTabs } from '../../features/ielts/components/PartTabs';
import { UnlockDialog } from '../../features/ielts/components/UnlockDialog';
import { useMembership } from '../../features/ielts/hooks/useMembership';
import {
  useMasterWrongQuestion,
  useWrongQuestionStats,
  useWrongQuestions,
} from '../../features/ielts/hooks/useWrongQuestions';

const SUBJECT_TABS = ['全部', '听力', '阅读', '写作', '口语'];
const SUBJECT_VALUES = ['all', 'listening', 'reading', 'writing', 'speaking'];
const STATUS_OPTIONS = [
  { value: 'all', label: '全部状态' },
  { value: 'unmastered', label: '未掌握' },
  { value: 'reviewing', label: '复习中' },
  { value: 'mastered', label: '已掌握' },
];

export default function WrongQuestionsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { canPractice } = useMembership();
  const [unlockOpen, setUnlockOpen] = useState(false);

  const subject = searchParams.get('subject') || 'all';
  const status = searchParams.get('status') || 'all';
  const sort = searchParams.get('sort') || 'last_wrong';

  const { data: stats, isLoading: statsLoading } = useWrongQuestionStats();
  const { data, isLoading } = useWrongQuestions({
    subject: subject === 'all' ? undefined : subject,
    status: status === 'all' ? undefined : status,
    sort,
  });
  const master = useMasterWrongQuestion();

  if (!canPractice) {
    return (
      <IeltsPageShell>
        <EmptyState
          title="该功能需要付费解锁"
          description="开通会员后可查看错题集并重做巩固"
          actions={<Button label="了解会员" onClick={() => setUnlockOpen(true)} />}
        />
        <UnlockDialog open={unlockOpen} onOpenChange={setUnlockOpen} />
      </IeltsPageShell>
    );
  }

  const subjectIndex = Math.max(0, SUBJECT_VALUES.indexOf(subject));

  return (
    <IeltsPageShell>
      <Stack gap={2}>
        <Heading level={1}>错题集</Heading>
        <Text type="supporting">复盘错题、标记掌握、定向巩固</Text>
      </Stack>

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
        <PartTabs
          labels={SUBJECT_TABS}
          value={subjectIndex + 1}
          onChange={(v) => {
            const next = new URLSearchParams(searchParams);
            const val = SUBJECT_VALUES[v - 1];
            if (val === 'all') next.delete('subject');
            else next.set('subject', val);
            setSearchParams(next);
          }}
        />
        <select
          value={status}
          onChange={(e) => {
            const next = new URLSearchParams(searchParams);
            if (e.target.value === 'all') next.delete('status');
            else next.set('status', e.target.value);
            setSearchParams(next);
          }}
          style={selectStyle}
        >
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select
          value={sort}
          onChange={(e) => {
            const next = new URLSearchParams(searchParams);
            next.set('sort', e.target.value);
            setSearchParams(next);
          }}
          style={selectStyle}
        >
          <option value="last_wrong">最近错误</option>
          <option value="wrong_count">错误次数</option>
        </select>
      </Stack>

      {isLoading ? (
        <Thinking />
      ) : !data?.rows?.length ? (
        <EmptyState title="暂无错题" description="继续练习后，错题会自动收录" />
      ) : (
        <Stack gap={3}>
          {data.rows.map((item) => (
            <Card key={item.wqId} padding={4}>
              <Stack gap={2}>
                <Stack direction="horizontal" hAlign="between" vAlign="start">
                  <Stack gap={1} style={{ flex: 1 }}>
                    <Text type="label" color="secondary">
                      {IELTS_SUBJECT_LABELS[item.subject]} · {item.setId}
                      {item.knowledgePoint ? ` · ${item.knowledgePoint}` : ''}
                    </Text>
                    <Text type="body">{item.stem}</Text>
                    <Text type="supporting">
                      错 {item.wrongCount} 次 · 最近{' '}
                      {new Date(item.lastWrongAt).toLocaleDateString()} ·{' '}
                      {item.status === 'mastered'
                        ? '已掌握'
                        : item.status === 'reviewing'
                          ? '复习中'
                          : '未掌握'}
                    </Text>
                  </Stack>
                </Stack>
                <Stack direction="horizontal" gap={2}>
                  <Button
                    size="sm"
                    label="重做"
                    onClick={() => navigate(`/ielts/wrong-questions/${item.wqId}`)}
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    label={item.status === 'mastered' ? '取消掌握' : '标记掌握'}
                    onClick={() =>
                      master.mutate({
                        wqId: item.wqId,
                        mastered: item.status !== 'mastered',
                      })
                    }
                  />
                </Stack>
              </Stack>
            </Card>
          ))}
        </Stack>
      )}
    </IeltsPageShell>
  );
}

const selectStyle: React.CSSProperties = {
  height: 36,
  borderRadius: 6,
  border: '1px solid var(--color-border)',
  paddingInline: 12,
};
