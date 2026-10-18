import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Card, Grid, Heading, Stack, StatCard, Text, Thinking } from '@qhxh/ui';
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
import '../../features/ielts/exam.css';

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
        <div className="shell-empty">
          <p className="shell-kicker">
            <i />
            会员
          </p>
          <h1 className="shell-display">该功能需要开通完整练习</h1>
          <p>开通后可查看错题集和解析。</p>
          <button type="button" className="shell-cta" onClick={() => setUnlockOpen(true)}>
            了解会员
          </button>
        </div>
        <UnlockDialog open={unlockOpen} onOpenChange={setUnlockOpen} />
      </IeltsPageShell>
    );
  }

  const subjectIndex = Math.max(0, SUBJECT_VALUES.indexOf(subject));

  return (
    <IeltsPageShell>
      <Stack gap={2}>
        <Heading level={1} className="shell-display">
          错题集
        </Heading>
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
          className="exam-select"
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
          className="exam-select"
        >
          <option value="last_wrong">最近错误</option>
          <option value="wrong_count">错误次数</option>
        </select>
      </Stack>

      {isLoading ? (
        <Thinking />
      ) : !data?.rows?.length ? (
        <div className="shell-empty">
          <p className="shell-kicker">
            <i />
            错题
          </p>
          <h1 className="shell-display">暂无错题</h1>
          <p>继续练习后，错题会自动收录。</p>
        </div>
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
                  <button
                    type="button"
                    className="shell-cta shell-cta-sm"
                    onClick={() => navigate(`/ielts/wrong-questions/${item.wqId}`)}
                  >
                    查看解析
                  </button>
                  <button
                    type="button"
                    className="shell-cta shell-cta-sm shell-cta-ghost"
                    onClick={() =>
                      master.mutate({
                        wqId: item.wqId,
                        mastered: item.status !== 'mastered',
                      })
                    }
                  >
                    {item.status === 'mastered' ? '取消掌握' : '标记掌握'}
                  </button>
                </Stack>
              </Stack>
            </Card>
          ))}
        </Stack>
      )}
    </IeltsPageShell>
  );
}
