import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button, Card, EmptyState, Grid, Heading, Stack, StatCard, Text, Thinking } from '@qhxh/ui';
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
      <div>
        <Heading level={2}>错题集</Heading>
        <Text type="supporting">汇总雅思真题与 A-Level 丢分题，复习时跳回对应模块。</Text>
      </div>

      {statsLoading ? (
        <Thinking />
      ) : (
        <Grid columns={{ minWidth: 120, max: 4 }} gap={3}>
          <StatCard title="合计" value={total?.total ?? 0} />
          <StatCard title="未掌握" value={total?.unmastered ?? 0} />
          <StatCard title="雅思" value={stats?.ielts?.total ?? 0} />
          <StatCard title="A-Level" value={stats?.alevel?.total ?? 0} />
        </Grid>
      )}

      <Stack direction="horizontal" gap={2} wrap="wrap">
        {EXAM_TABS.map((tab) => (
          <Button
            key={tab.value}
            size="sm"
            variant={examType === tab.value ? 'primary' : 'secondary'}
            label={tab.label}
            onClick={() => setParam('examType', tab.value)}
          />
        ))}
        <select
          value={status}
          onChange={(e) => setParam('status', e.target.value)}
          style={{
            height: 36,
            borderRadius: 6,
            border: '1px solid var(--color-border)',
            paddingInline: 12,
          }}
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
          title="还没有错题"
          description="完成雅思听/读或 A-Level 研判后，丢分题会自动出现在这里"
          actions={
            <Stack direction="horizontal" gap={2}>
              <Button size="sm" label="去雅思练习" onClick={() => navigate('/ielts/practice')} />
              <Button
                size="sm"
                variant="secondary"
                label="去 A-Level"
                onClick={() => navigate('/alevel/practice')}
              />
            </Stack>
          }
        />
      ) : (
        <Stack gap={3}>
          {data.rows.map((item) => {
            const path =
              item.detailPath ||
              (item.examType === 'ielts'
                ? `/ielts/wrong-questions/${item.wqId ?? item.id}`
                : `/alevel/wrong-questions/${item.wqId ?? item.id}`);
            return (
              <Card key={`${item.examType}-${item.id}`} padding={4}>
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
                  <Button size="sm" label="去复习" onClick={() => navigate(path)} />
                </Stack>
              </Card>
            );
          })}
        </Stack>
      )}
    </Stack>
  );
}
