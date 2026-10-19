import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BusinessError } from '@qhxh/api';
import {
  Button,
  Card,
  CheckboxInput,
  Dialog,
  Selector,
  Stack,
  Text,
  TextArea,
  Thinking,
} from '@qhxh/ui';
import type { ExamClock } from '@qhxh/ielts-exam';
import {
  deleteAdminAttempt,
  fetchAdminAttempt,
  fetchAdminAttempts,
  voidAdminAttempt,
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

function actionError(error: unknown): string {
  if (error instanceof BusinessError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return '操作失败';
}

function AttemptActions({
  detail,
  onVoided,
  onDeleted,
}: {
  detail: AdminAttemptDetail;
  onVoided: () => void;
  onDeleted: () => void;
}) {
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<'void' | 'delete' | null>(null);
  const [reason, setReason] = useState('');
  const [modeLabel, setModeLabel] = useState('仅删除录音');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (detail.status === 'voided') return null;

  const mode = modeLabel === '删除全部学生内容' ? 'full' : 'recording';
  const reasonValid = reason.trim().length > 0 && reason.trim().length <= 500;

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin', 'ielts', 'attempts'] });
    await queryClient.invalidateQueries({
      queryKey: ['admin', 'ielts', 'attempt', detail.attemptId],
    });
  };

  const submitVoid = async () => {
    if (!reasonValid || pending) return;
    setPending(true);
    setMessage(null);
    try {
      await voidAdminAttempt(detail.attemptId, reason);
      setDialog(null);
      setReason('');
      setMessage('已作废，场次与答案保留');
      await refresh();
      onVoided();
    } catch (error) {
      setMessage(actionError(error));
    } finally {
      setPending(false);
    }
  };

  const submitDelete = async () => {
    if (!reasonValid || pending) return;
    setPending(true);
    setMessage(null);
    try {
      await deleteAdminAttempt(detail.attemptId, mode, reason);
      setDialog(null);
      setReason('');
      setMessage('已删除');
      await refresh();
      onDeleted();
    } catch (error) {
      setMessage(actionError(error));
    } finally {
      setPending(false);
    }
  };

  return (
    <Card padding={4}>
      <Stack gap={3}>
        <Stack gap={1}>
          <Text type="large">管理操作</Text>
          <Text type="supporting">
            作废保留场次和答案，只停止计入成绩；删除按范围清除录音或学生内容。两者都不是同一个动作。
          </Text>
        </Stack>
        <Stack direction="horizontal" gap={2} wrap="wrap">
          <Button
            type="button"
            label="作废"
            variant="secondary"
            onClick={() => {
              setMessage(null);
              setReason('');
              setDialog('void');
            }}
          />
          <Button
            type="button"
            label="删除"
            variant="destructive"
            onClick={() => {
              setMessage(null);
              setReason('');
              setModeLabel('仅删除录音');
              setDialog('delete');
            }}
          />
        </Stack>
        {message ? <Text type="body">{message}</Text> : null}
      </Stack>

      <Dialog
        isOpen={dialog === 'void'}
        onOpenChange={(open) => {
          if (!open) setDialog(null);
        }}
        purpose="info"
      >
        <Stack gap={4} padding={4}>
          <Stack gap={1}>
            <Text type="large">作废该场次？</Text>
            <Text type="supporting">
              作废后场次仍保留，答案和录音不删除；将停止计入画像并取消未完成的判分任务。
            </Text>
          </Stack>
          <TextArea
            label="作废原因"
            value={reason}
            onChange={setReason}
            rows={3}
            placeholder="必填，1–500 字"
            isDisabled={pending}
          />
          <Text type="supporting">{reason.trim().length}/500</Text>
          <Stack direction="horizontal" gap={2} justify="end">
            <Button
              type="button"
              label="取消"
              variant="ghost"
              isDisabled={pending}
              onClick={() => setDialog(null)}
            />
            <Button
              type="button"
              label="确认作废"
              variant="destructive"
              isDisabled={!reasonValid}
              isLoading={pending}
              onClick={() => void submitVoid()}
            />
          </Stack>
        </Stack>
      </Dialog>

      <Dialog
        isOpen={dialog === 'delete'}
        onOpenChange={(open) => {
          if (!open) setDialog(null);
        }}
        purpose="info"
      >
        <Stack gap={4} padding={4}>
          <Stack gap={1}>
            <Text type="large">合规删除该场次？</Text>
            <Text type="supporting">
              删除不等于作废。仅删除录音会保留答案和
              status；删除全部学生内容会清空答案、作文、笔记并隐藏场次行。
            </Text>
          </Stack>
          <Selector
            label="删除范围"
            options={['仅删除录音', '删除全部学生内容']}
            value={modeLabel}
            onChange={setModeLabel}
            isDisabled={pending}
          />
          <TextArea
            label="删除原因"
            value={reason}
            onChange={setReason}
            rows={3}
            placeholder="必填，1–500 字"
            isDisabled={pending}
          />
          <Text type="supporting">{reason.trim().length}/500</Text>
          <Stack direction="horizontal" gap={2} justify="end">
            <Button
              type="button"
              label="取消"
              variant="ghost"
              isDisabled={pending}
              onClick={() => setDialog(null)}
            />
            <Button
              type="button"
              label="确认删除"
              variant="destructive"
              isDisabled={!reasonValid}
              isLoading={pending}
              onClick={() => void submitDelete()}
            />
          </Stack>
        </Stack>
      </Dialog>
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
  const [deletedIds, setDeletedIds] = useState<Set<string>>(() => new Set());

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
      {list.data
        ?.filter((row) => !deletedIds.has(row.attemptId))
        .map((row) => (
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
      {detail.data ? (
        <>
          <AttemptDetail detail={detail.data} />
          <AttemptActions
            detail={detail.data}
            onVoided={() => {
              void detail.refetch();
              void list.refetch();
            }}
            onDeleted={() => {
              const attemptId = detail.data?.attemptId;
              if (attemptId) {
                setDeletedIds((prev) => new Set(prev).add(attemptId));
              }
              setSelectedId(null);
              void list.refetch();
            }}
          />
        </>
      ) : null}
    </Stack>
  );
}
