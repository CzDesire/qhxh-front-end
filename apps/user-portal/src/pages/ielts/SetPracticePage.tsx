import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Button,
  Card,
  Dialog,
  DialogHeader,
  Grid,
  Heading,
  ProgressBar,
  Stack,
  Text,
  Thinking,
} from '@qhxh/ui';
import { Play } from 'lucide-react';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';
import { DifficultyStars } from '../../features/ielts/components/DifficultyStars';
import { SubjectEntryCard } from '../../features/ielts/components/SubjectEntryCard';
import { UnlockDialog } from '../../features/ielts/components/UnlockDialog';
import { useIeltsSetDetail } from '../../features/ielts/hooks/useIeltsSetDetail';
import { useMembership } from '../../features/ielts/hooks/useMembership';
import type { IeltsSetDetail, IeltsSubject, SubjectMeta } from '@qhxh/types';
import { setDisplayTitle } from '../../features/ielts/utils/score';

const SUBJECT_PATH: Record<IeltsSubject, string> = {
  listening: 'listening',
  reading: 'reading',
  writing: 'writing',
  speaking: 'speaking',
};

const MOCK_FREE_SET_IDS = ['2024-01-13', '2024-02-03', '2024-03-09'];

function setHeading(detail: IeltsSetDetail) {
  const date = detail.date?.trim() ?? '';
  if (/^\d{4}-\d{2}-\d{2}/.test(date)) {
    return `${date.slice(0, 4)}年${Number(date.slice(5, 7))}月${Number(date.slice(8, 10))}日`;
  }
  return setDisplayTitle(detail);
}

export default function SetPracticePage() {
  const { setId = '' } = useParams();
  const navigate = useNavigate();
  const { data: detail, isLoading, isError, refetch } = useIeltsSetDetail(setId);
  const { canPractice } = useMembership();
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [mockOpen, setMockOpen] = useState(false);

  if (isLoading) return <Thinking variant="page" />;
  if (isError || !detail) {
    return (
      <IeltsPageShell>
        <Text>套题不存在或加载失败</Text>
        <Stack direction="horizontal" gap={2}>
          <Button label="重试" onClick={() => refetch()} />
          <Button
            label="返回列表"
            variant="secondary"
            onClick={() => navigate('/ielts/practice')}
          />
        </Stack>
      </IeltsPageShell>
    );
  }

  const isFreeSet = Boolean(detail.isFree) || MOCK_FREE_SET_IDS.includes(detail.setId);
  const history = detail.history ?? [];
  const heading = setHeading(detail);

  const goSubject = (meta: SubjectMeta) => {
    if (!canPractice && !isFreeSet) {
      setUnlockOpen(true);
      return;
    }
    // 免费套题也可进入套题页，但答题需付费（PRD：前 3 套可进套题页，开始答题拦截）
    if (!canPractice) {
      setUnlockOpen(true);
      return;
    }
    navigate(`/ielts/practice/${detail.setId}/${SUBJECT_PATH[meta.subject]}`);
  };

  const startMock = () => {
    if (!canPractice) {
      setUnlockOpen(true);
      return;
    }
    const first = (detail.subjects ?? []).find((s) => (s.questionCount ?? 0) > 0);
    if (!first) {
      setMockOpen(false);
      return;
    }
    setMockOpen(false);
    navigate(`/ielts/practice/${detail.setId}/${SUBJECT_PATH[first.subject]}?mock=1`);
  };

  return (
    <IeltsPageShell>
      <Stack gap={1}>
        <Text type="supporting">
          <Link to="/ielts/practice" style={{ color: 'var(--geist-blue-700, #006bff)' }}>
            真题练习
          </Link>
          {' / '}
          {heading}
        </Text>
        <Heading level={1}>{heading}</Heading>
        <Stack direction="horizontal" gap={3} vAlign="center" wrap="wrap">
          <Text type="supporting">
            {detail.examType} · {detail.region}
          </Text>
          <DifficultyStars value={detail.difficulty} />
          {detail.difficultyLabel ? (
            <Text type="supporting">难度：{detail.difficultyLabel}</Text>
          ) : null}
        </Stack>
      </Stack>

      <Card padding={4}>
        <Stack gap={2}>
          <Text type="label" color="secondary">
            本套进度
          </Text>
          <ProgressBar value={(detail.overallProgress ?? 0) * 100} max={100} />
        </Stack>
      </Card>

      <Grid columns={{ minWidth: 220, max: 4 }} gap={4}>
        {(detail.subjects ?? [])
          .filter((meta) => (meta.questionCount ?? 0) > 0)
          .map((meta) => (
            <SubjectEntryCard key={meta.subject} meta={meta} onAction={goSubject} />
          ))}
      </Grid>
      {(detail.subjects ?? []).every((m) => (m.questionCount ?? 0) === 0) && (
        <Text type="supporting">该套题尚未录入分科题目，请改练其他套题或进入单科题库。</Text>
      )}

      <Card padding={5}>
        <Stack gap={3}>
          <Heading level={3}>完整模考</Heading>
          <Text type="supporting">
            按真实考试顺序完成全部四科，限时约 2 小时 45 分钟。中途退出可保存进度，但计时不会暂停。
          </Text>
          <Button
            label="开始完整模考"
            variant="primary"
            size="lg"
            icon={<Play size={16} />}
            onClick={() => setMockOpen(true)}
          />
        </Stack>
      </Card>

      {history.length > 0 && (
        <Card padding={4}>
          <Stack gap={3}>
            <Heading level={4}>历史练习记录（{history.length} 次）</Heading>
            {history.map((h) => (
              <Stack
                key={h.recordId}
                direction="horizontal"
                hAlign="between"
                vAlign="center"
                style={{
                  paddingBlock: 8,
                  borderBottom: '1px solid var(--color-border)',
                  cursor: 'pointer',
                }}
                onClick={() => navigate(`/ielts/practice/report/${h.recordId}`)}
              >
                <Text type="body">{h.date}</Text>
                <Text type="supporting">
                  {(h.subjects ?? []).length} 科 · {Math.round((h.durationSeconds ?? 0) / 60)} 分钟
                  · 总分 {h.totalScore}
                </Text>
              </Stack>
            ))}
          </Stack>
        </Card>
      )}

      <Dialog isOpen={mockOpen} onOpenChange={setMockOpen}>
        <DialogHeader
          title="开始完整模考"
          subtitle="完整模考将按听力 → 阅读 → 写作 → 口语的顺序进行，总时长约 2 小时 45 分钟。中途退出可保存进度，但计时不会暂停。确认开始？"
          onOpenChange={setMockOpen}
        />
        <div style={{ padding: 'var(--spacing-4)' }}>
          <Stack direction="horizontal" gap={2} hAlign="end">
            <Button variant="ghost" label="取消" onClick={() => setMockOpen(false)} />
            <Button variant="primary" label="确认开始" onClick={startMock} />
          </Stack>
        </div>
      </Dialog>

      <UnlockDialog open={unlockOpen} onOpenChange={setUnlockOpen} />
    </IeltsPageShell>
  );
}
