import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BusinessError } from '@qhxh/api';
import { Button, Card, CheckboxInput, Stack, Text, Thinking } from '@qhxh/ui';
import type { ExamClock } from '@qhxh/ielts-exam';
import {
  fetchAdminAttempt,
  fetchAdminAttempts,
  type AdminAttemptDetail,
  type AdminAttemptRow,
  type AdminAttemptScores,
} from '../../features/content/api/ieltsExamAdmin';
import { examTypeLabel } from '../ieltsSets/examLabels';

function formatEpoch(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '—';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function scoreText(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  return String(value);
}

function scoreLine(scores: AdminAttemptScores | null): string {
  if (!scores) return '尚未出分';
  return [
    `听力 ${scoreText(scores.listening)}`,
    `阅读 ${scoreText(scores.reading)}`,
    `写作 ${scoreText(scores.writing)}`,
    `口语 ${scoreText(scores.speaking)}`,
    `总分 ${scoreText(scores.overall)}`,
  ].join(' · ');
}

function answerText(value: string | string[] | null): string {
  if (typeof value === 'string') return value.trim() || '未作答';
  if (Array.isArray(value)) {
    const parts = value.map((item) => item.trim()).filter(Boolean);
    return parts.length ? parts.join('、') : '未作答';
  }
  return '未作答';
}

function yesNo(value: boolean | null): string {
  if (value == null) return '—';
  return value ? '是' : '否';
}

function statusLabel(status: string): string {
  if (status === 'pending_playback' || status === 'in_progress') return '进行中';
  if (status === 'preview_ended') return '试考结束';
  if (status === 'submitted' || status === 'scoring') return '判分中';
  if (status === 'scored') return '已出分';
  if (status === 'score_failed') return '判分失败';
  if (status === 'voided') return '已作废';
  if (status === 'cancelled') return '已取消';
  return status || '—';
}

function kindLabel(kind: string): string {
  if (kind === 'lrw') return '笔试';
  if (kind === 'speaking') return '口语';
  if (kind === 'preview') return '试考';
  return kind || '—';
}

function ongoing(status: string): boolean {
  return status === 'pending_playback' || status === 'in_progress';
}

function ClockBlock({ clock }: { clock: ExamClock | null }) {
  if (!clock) return <Text type="supporting">没有时钟</Text>;
  return (
    <Stack gap={1}>
      <Text type="supporting">{`状态 ${clock.status || '—'} · 科目 ${clock.section ?? '—'}`}</Text>
      <Text type="supporting">{`serverNow ${formatEpoch(clock.serverNow)}`}</Text>
      <Text type="supporting">{`sectionDeadline ${formatEpoch(clock.sectionDeadline)}`}</Text>
      <Text type="supporting">{`transitionDeadline ${formatEpoch(clock.transitionDeadline)}`}</Text>
      <Text type="supporting">{`startedAt ${formatEpoch(clock.startedAt)}`}</Text>
      <Text type="supporting">{`playbackAckAt ${formatEpoch(clock.playbackAckAt)}`}</Text>
      <Text type="supporting">
        {`playbackPhase ${clock.playbackPhase || '—'} · sealed ${clock.sealed ? '是' : '否'} · epoch ${typeof clock.sessionEpoch === 'number' ? clock.sessionEpoch : '—'}`}
      </Text>
      <Text type="supporting">
        {`audioPositionMs ${typeof clock.audioPositionMs === 'number' ? clock.audioPositionMs : '—'}`}
      </Text>
    </Stack>
  );
}

function AttemptDetail({ detail }: { detail: AdminAttemptDetail }) {
  const live = ongoing(detail.status);
  const typeLabel = examTypeLabel(detail.examType);
  return (
    <Card padding={4}>
      <Stack gap={3}>
        <Text type="large">{`场次 ${detail.attemptId}`}</Text>
        {live ? <Text type="body">进行中，只读。不能代答，也不能改截止时间。</Text> : null}
        <Text type="supporting">
          {`${kindLabel(detail.kind)} · ${statusLabel(detail.status)}${typeLabel ? ` · ${typeLabel}` : ''}`}
        </Text>
        <Text type="supporting">{`交卷 ${formatEpoch(detail.submittedAt)}`}</Text>
        <Text type="body">{scoreLine(detail.scores)}</Text>
        {detail.writingNotice ? <Text type="body">{detail.writingNotice}</Text> : null}
        <Text type="label">时钟</Text>
        <ClockBlock clock={detail.clock} />
        <Text type="supporting">{`心跳 ${formatEpoch(detail.heartbeatAt)}`}</Text>
        <Text type="supporting">{`queuePending ${yesNo(detail.queuePending)}`}</Text>
        <Text type="supporting">{`autoplayBlocked ${yesNo(detail.autoplayBlocked)}`}</Text>
        <Text type="label">答案</Text>
        {detail.items.length === 0 ? (
          <Text type="supporting">没有题目答案</Text>
        ) : (
          detail.items.map((item) => (
            <Text key={item.questionId} type="supporting">
              {`${item.qNo ?? '—'} ${item.skill} ${answerText(item.userAnswer)}`}
            </Text>
          ))
        )}
        <Text type="label">作文</Text>
        {detail.essays.length === 0 ? (
          <Text type="supporting">没有作文</Text>
        ) : (
          detail.essays.map((essay) => (
            <Stack key={essay.questionId || String(essay.taskNo)} gap={1}>
              <Text type="supporting">
                {`Task ${essay.taskNo ?? '—'} · ${typeof essay.wordCount === 'number' ? `${essay.wordCount} 词` : '字数 —'}${typeof essay.minWords === 'number' ? ` / 至少 ${essay.minWords}` : ''}`}
              </Text>
              <Text type="body">{essay.text || '未作答'}</Text>
            </Stack>
          ))
        )}
      </Stack>
    </Card>
  );
}

function AttemptRow({
  row,
  selected,
  onOpen,
}: {
  row: AdminAttemptRow;
  selected: boolean;
  onOpen: () => void;
}) {
  const typeLabel = examTypeLabel(row.examType);
  return (
    <Stack direction="horizontal" gap={3} vAlign="center" justify="between">
      <Stack gap={1}>
        <Text type="body">
          {`${row.setTitle || row.setId || '套题'} · ${kindLabel(row.kind)} · ${statusLabel(row.status)}`}
        </Text>
        <Text type="supporting">
          {`${formatEpoch(row.submittedAt)}${typeLabel ? ` · ${typeLabel}` : ''} · ${scoreLine(row.scores)}`}
        </Text>
      </Stack>
      <Button
        type="button"
        size="sm"
        label={selected ? '已打开' : '查看'}
        variant="secondary"
        onClick={onOpen}
      />
    </Stack>
  );
}

export default function StudentIeltsPage() {
  const navigate = useNavigate();
  const { userId = '' } = useParams();
  const [includeStaff, setIncludeStaff] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const list = useQuery({
    queryKey: ['admin', 'ielts', 'attempts', userId, includeStaff ? '1' : '0'],
    enabled: Boolean(userId),
    queryFn: () =>
      fetchAdminAttempts({
        userId,
        ...(includeStaff ? { includeStaff: '1' as const } : {}),
      }),
  });

  const detail = useQuery({
    queryKey: ['admin', 'ielts', 'attempt', selectedId],
    enabled: Boolean(selectedId),
    retry: (count, error) => !(error instanceof BusinessError) && count < 1,
    queryFn: () => fetchAdminAttempt(selectedId || ''),
  });

  if (!userId) {
    return <Text type="body">缺少学员</Text>;
  }

  return (
    <Stack gap={4}>
      <Stack direction="horizontal" gap={3} vAlign="center" justify="between">
        <Stack gap={1}>
          <Text type="display-2" as="h1">
            学员雅思场次
          </Text>
          <Text type="supporting">{`userId ${userId}`}</Text>
        </Stack>
        <Button
          type="button"
          label="返回学员"
          variant="secondary"
          onClick={() => navigate(`/people/students/${userId}`)}
        />
      </Stack>
      <CheckboxInput
        label="包含试考和员工（includeStaff=1）"
        value={includeStaff}
        onChange={setIncludeStaff}
      />
      {list.isLoading ? <Thinking variant="page" /> : null}
      {list.isError ? (
        <Text type="body">
          {list.error instanceof BusinessError ? list.error.message : '场次列表加载失败'}
        </Text>
      ) : null}
      {list.data && list.data.length === 0 ? <Text type="supporting">没有场次</Text> : null}
      {list.data?.map((row) => (
        <AttemptRow
          key={row.attemptId}
          row={row}
          selected={selectedId === row.attemptId}
          onOpen={() => setSelectedId(row.attemptId)}
        />
      ))}
      {detail.isLoading ? <Thinking variant="page" /> : null}
      {detail.isError ? (
        <Text type="body">
          {detail.error instanceof BusinessError ? detail.error.message : '场次详情加载失败'}
        </Text>
      ) : null}
      {detail.data ? <AttemptDetail detail={detail.data} /> : null}
    </Stack>
  );
}
