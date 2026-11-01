import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { BusinessError } from '@qhxh/api';
import {
  AudioPlayer,
  Badge,
  Button,
  Card,
  EmptyState,
  Grid,
  Heading,
  NumberInput,
  Stack,
  Table,
  Text,
  TextArea,
  Thinking,
} from '@qhxh/ui';
import type { TableColumn } from '@astryxdesign/core';
import { proportional } from '@astryxdesign/core';
import { ArrowLeft } from 'lucide-react';
import { PageHeader } from '../../features/teacher/components/PageHeader';
import {
  useTeacherAttempt,
  useTeacherNoteMutation,
  useTeacherScoreMutation,
} from '../../features/teacher/hooks/useTeacherIelts';
import type {
  TeacherAttemptDetail,
  TeacherAttemptItem,
  TeacherScore,
  TeacherScoreSkillValue,
} from '../../features/teacher/api/ieltsExamApi';
import {
  SCORE_DISCLAIMER,
  WRITING_SAVED_NOTICE,
  answerText,
  attemptKindLabel,
  attemptStatusLabel,
  examTypeLabel,
  formatDurationMs,
  formatEpochMs,
  isValidTeacherBand,
  teacherBandError,
  teacherScoreValue,
} from '../../features/teacher/utils/ieltsExam';

type ItemRow = TeacherAttemptItem & Record<string, unknown>;

const SKILL_LABEL: Record<string, string> = {
  listening: '听力',
  reading: '阅读',
  writing: '写作',
  speaking: '口语',
};

const LIVE_STATUS = new Set(['pending_playback', 'in_progress']);
const SCOREABLE_STATUS = new Set(['submitted', 'scoring', 'scored', 'score_failed']);

const TASK_CRITERIA: Record<1 | 2, Array<[string, string]>> = {
  1: [
    ['taskAchievement', '任务完成'],
    ['coherenceCohesion', '连贯衔接'],
    ['lexicalResource', '词汇资源'],
    ['grammaticalRange', '语法'],
  ],
  2: [
    ['taskResponse', '任务回应'],
    ['coherenceCohesion', '连贯衔接'],
    ['lexicalResource', '词汇资源'],
    ['grammaticalRange', '语法'],
  ],
};

function recordOf(value: unknown): Record<string, unknown> | null {
  return value != null && typeof value === 'object' ? (value as Record<string, unknown>) : null;
}

function textOf(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function numOf(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function errorText(error: unknown, fallback: string): string {
  if (error instanceof BusinessError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

function scoreText(value: number | null | undefined): string {
  return value == null ? '—' : String(value);
}

function boolText(value: boolean | null): string {
  if (value == null) return '—';
  return value ? '是' : '否';
}

function teacherBand(
  teacherScore: TeacherScore | null,
  skill: 'listening' | 'reading' | 'writing' | 'speaking',
): number | null {
  if (!teacherScore) return null;
  return teacherScoreValue(teacherScore[skill]);
}

/**
 * teacher-score 是整份替换：band 未变时把已有写作/口语 criteria 原样带回去，
 * 避免教师只改听力却清掉已有的分项估分。
 */
function preservedSkillBand(
  existing: TeacherScoreSkillValue | undefined,
  nextBand: number | null,
): TeacherScoreSkillValue {
  if (nextBand == null) return null;
  if (existing != null && typeof existing === 'object' && existing.band === nextBand) {
    return { band: nextBand, criteria: existing.criteria ?? null };
  }
  return nextBand;
}

function WritingDetail({ detail }: { detail: Record<string, unknown> | null }) {
  if (!detail) return null;
  const tasks = [
    { no: 1 as const, title: 'Task 1', data: recordOf(detail.task1) },
    { no: 2 as const, title: 'Task 2', data: recordOf(detail.task2) },
  ];
  const blocks = tasks.flatMap((task) => {
    if (!task.data) return [];
    const band = numOf(task.data.band);
    const comment = textOf(task.data.comment);
    const criteria = recordOf(task.data.criteria);
    const lines = criteria
      ? TASK_CRITERIA[task.no].flatMap(([key, label]) => {
          const value = numOf(criteria[key]);
          return value == null ? [] : [`${label} ${value}`];
        })
      : [];
    if (band == null && !comment && lines.length === 0) return [];
    return [{ ...task, band, comment, lines }];
  });
  const topBand = numOf(detail.band);
  if (topBand == null && blocks.length === 0) return null;
  return (
    <Card padding={4}>
      <Stack gap={3}>
        <Heading level={4}>写作小分</Heading>
        {topBand != null ? <Text type="body">写作 {topBand}</Text> : null}
        {blocks.map((block) => (
          <Stack key={block.title} gap={1}>
            <Text type="label">{block.title}</Text>
            {block.band != null ? <Text type="body">写作 {block.band}</Text> : null}
            {block.lines.map((line) => (
              <Text key={line} type="supporting">
                {line}
              </Text>
            ))}
            {block.comment ? <Text type="body">{block.comment}</Text> : null}
          </Stack>
        ))}
      </Stack>
    </Card>
  );
}

interface SpeakingTurn {
  seq: number | null;
  role: string;
  part: number | null;
  questionId: string | null;
  text: string;
  startMs: number | null;
  endMs: number | null;
}

interface SpeakingSuggestion {
  quote: string | null;
  category: string | null;
  text: string | null;
  turnSeq: number | null;
}

interface SpeakingRecording {
  questionId: string | null;
  part: number | null;
  qNo: number | null;
  url: string;
  durationMs: number | null;
}

interface SpeakingDetail {
  mode: string | null;
  state: string | null;
  band: number | null;
  criteria: Record<string, number> | null;
  comment: string | null;
  suggestions: SpeakingSuggestion[];
  turns: SpeakingTurn[];
  recordingUrl: string | null;
  recordings: SpeakingRecording[];
  failureReason: string | null;
  confidence: number | null;
  voiceMsByPart: Record<string, number> | null;
}

const SPEAKING_CRITERIA: Array<[string, string]> = [
  ['fluencyCoherence', '流利与连贯'],
  ['lexicalResource', '词汇资源'],
  ['grammaticalRange', '语法多样性'],
  ['pronunciation', '发音'],
];

function numberRecord(raw: unknown): Record<string, number> | null {
  const row = recordOf(raw);
  if (!row) return null;
  const out: Record<string, number> = {};
  for (const [key, value] of Object.entries(row)) {
    const number = numOf(value);
    if (number != null) out[key] = number;
  }
  return Object.keys(out).length > 0 ? out : null;
}

function asTurns(raw: unknown): SpeakingTurn[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    const row = recordOf(item);
    const text = row ? textOf(row.text) : null;
    if (!row || !text) return [];
    return [
      {
        seq: numOf(row.seq),
        role: typeof row.role === 'string' ? row.role : '',
        part: numOf(row.part),
        questionId: textOf(row.questionId),
        text,
        startMs: numOf(row.startMs),
        endMs: numOf(row.endMs),
      },
    ];
  });
}

function asSuggestions(raw: unknown): SpeakingSuggestion[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    const row = recordOf(item);
    if (!row) return [];
    const quote = textOf(row.quote);
    const text = textOf(row.text);
    if (!quote && !text) return [];
    return [
      {
        quote,
        category: textOf(row.category),
        text,
        turnSeq: numOf(row.turnSeq),
      },
    ];
  });
}

function asRecordings(raw: unknown): SpeakingRecording[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    const row = recordOf(item);
    const url = row ? textOf(row.url) : null;
    if (!row || !url) return [];
    return [
      {
        questionId: textOf(row.questionId),
        part: numOf(row.part),
        qNo: numOf(row.qNo),
        url,
        durationMs: numOf(row.durationMs),
      },
    ];
  });
}

/** 口语明细在 TeacherAttemptDetail 类型之外（WP7 只在本页增量渲染）。 */
function speakingDetailOf(data: TeacherAttemptDetail): SpeakingDetail | null {
  const raw = recordOf((data as unknown as Record<string, unknown>).speakingDetail);
  if (!raw) return null;
  return {
    mode: typeof raw.mode === 'string' ? raw.mode : null,
    state: typeof raw.state === 'string' ? raw.state : null,
    band: numOf(raw.band),
    criteria: numberRecord(raw.criteria),
    comment: textOf(raw.comment),
    suggestions: asSuggestions(raw.suggestions),
    turns: asTurns(raw.turns),
    recordingUrl: textOf(raw.recordingUrl),
    recordings: asRecordings(raw.recordings),
    failureReason: textOf(raw.failureReason),
    confidence: numOf(raw.confidence),
    voiceMsByPart: numberRecord(raw.voiceMsByPart),
  };
}

function turnPartLabel(part: number | null): string | null {
  return part == null ? null : `Part ${part}`;
}

function turnRoleLabel(role: string): string {
  return role === 'examiner' ? '考官' : '考生';
}

/** startMs/endMs 是会话内偏移，不是时间戳。 */
function turnClock(ms: number | null): string {
  if (ms == null || !Number.isFinite(ms) || ms < 0) return '--:--';
  const total = Math.floor(ms / 1000);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function SpeakingDetailSection({ detail }: { detail: SpeakingDetail | null }) {
  const [highlightSeq, setHighlightSeq] = useState<number | null>(null);
  if (!detail) return null;

  const scored = detail.state === 'scored' && detail.band != null;
  const failed = detail.state === 'failed' || (!scored && Boolean(detail.failureReason));
  const voiceParts = detail.voiceMsByPart
    ? Object.entries(detail.voiceMsByPart).filter(([, value]) => value > 0)
    : [];

  const locate = (turnSeq: number | null) => {
    if (turnSeq == null) return;
    setHighlightSeq(turnSeq);
    document
      .getElementById(`speaking-turn-${turnSeq}`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <Card padding={4}>
      <Stack gap={3}>
        <Stack direction="horizontal" justify="between" vAlign="center" wrap="wrap">
          <Heading level={4}>口语详情</Heading>
          <Stack direction="horizontal" gap={2} wrap="wrap">
            {detail.mode === 'live' ? <Badge label="实时口语" variant="info" /> : null}
            {scored ? <Badge label={`Band ${detail.band}`} variant="success" /> : null}
            {failed ? <Badge label="口语评分失败" variant="error" /> : null}
          </Stack>
        </Stack>

        {failed && detail.failureReason ? (
          <Text type="body" style={{ color: 'var(--color-error)' }}>
            失败原因：{detail.failureReason}
          </Text>
        ) : null}
        {detail.comment ? <Text type="body">{detail.comment}</Text> : null}
        {detail.criteria ? (
          <Stack direction="horizontal" gap={3} wrap="wrap">
            {SPEAKING_CRITERIA.flatMap(([key, label]) => {
              const value = detail.criteria?.[key];
              return value == null ? [] : [[label, value] as const];
            }).map(([label, value]) => (
              <Text key={label} type="supporting">
                {label} {value}
              </Text>
            ))}
          </Stack>
        ) : null}
        {voiceParts.length > 0 ? (
          <Text type="supporting" color="secondary">
            {voiceParts.map(([part, value]) => `${part} ${Math.round(value / 1000)}s`).join(' · ')}
          </Text>
        ) : null}

        {detail.turns.length > 0 ? (
          <Stack gap={2}>
            <Stack direction="horizontal" justify="between" vAlign="center">
              <Text type="label">逐轮转写（{detail.turns.length} 轮）</Text>
              <Text type="supporting" color="secondary">
                点击右侧证据可定位到对应轮次
              </Text>
            </Stack>
            <Stack gap={1}>
              {detail.turns.map((turn, index) => {
                const highlighted = highlightSeq != null && turn.seq === highlightSeq;
                const meta = [turnRoleLabel(turn.role), turnPartLabel(turn.part)]
                  .filter(Boolean)
                  .join(' · ');
                return (
                  <Stack
                    key={`${turn.seq ?? 'turn'}-${index}`}
                    id={turn.seq == null ? undefined : `speaking-turn-${turn.seq}`}
                    gap={1}
                    padding={2}
                    style={{
                      borderLeft: `3px solid ${
                        highlighted ? 'var(--color-accent)' : 'var(--color-border)'
                      }`,
                      backgroundColor: highlighted ? 'var(--color-accent-muted)' : undefined,
                      borderRadius: 'var(--radius-sm)',
                    }}
                  >
                    <Stack direction="horizontal" gap={2} vAlign="center" wrap="wrap">
                      <Badge
                        label={turnRoleLabel(turn.role)}
                        variant={turn.role === 'examiner' ? 'info' : 'neutral'}
                      />
                      <Text type="supporting" color="secondary">
                        {meta}
                        {` · ${turnClock(turn.startMs)}–${turnClock(turn.endMs)}`}
                      </Text>
                    </Stack>
                    <Text type="body" style={{ whiteSpace: 'pre-wrap' }}>
                      {turn.text}
                    </Text>
                  </Stack>
                );
              })}
            </Stack>
          </Stack>
        ) : null}

        {detail.suggestions.length > 0 ? (
          <Stack gap={2}>
            <Text type="label">证据与建议</Text>
            {detail.suggestions.map((suggestion, index) => (
              <Stack
                key={`${suggestion.turnSeq ?? 's'}-${index}`}
                gap={1}
                padding={2}
                style={{
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-sm)',
                }}
              >
                {suggestion.quote ? <Text type="body">“{suggestion.quote}”</Text> : null}
                {suggestion.text ? <Text type="supporting">{suggestion.text}</Text> : null}
                <Stack direction="horizontal" gap={2} vAlign="center" wrap="wrap">
                  {suggestion.category ? (
                    <Badge label={suggestion.category} variant="neutral" />
                  ) : null}
                  {suggestion.turnSeq != null && detail.turns.length > 0 ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      label={`定位第 ${suggestion.turnSeq} 轮`}
                      onClick={() => locate(suggestion.turnSeq)}
                    />
                  ) : null}
                </Stack>
              </Stack>
            ))}
          </Stack>
        ) : null}

        {detail.recordingUrl ? (
          <Stack gap={2}>
            <Text type="label">整场录音</Text>
            <Text type="supporting" color="secondary">
              签名链接仅在本页使用，不写入浏览器存储。
            </Text>
            <AudioPlayer key={detail.recordingUrl} src={detail.recordingUrl} />
            <a href={detail.recordingUrl} target="_blank" rel="noreferrer">
              在新窗口打开录音
            </a>
          </Stack>
        ) : detail.recordings.length > 0 ? (
          <Stack gap={2}>
            <Text type="label">历史录音</Text>
            {detail.recordings.map((recording) => (
              <Stack
                key={`${recording.questionId ?? recording.url}-${recording.part ?? ''}`}
                gap={1}
              >
                <Text type="supporting" color="secondary">
                  {[
                    turnPartLabel(recording.part),
                    recording.qNo == null ? null : `第 ${recording.qNo} 题`,
                    formatDurationMs(recording.durationMs),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
                <a href={recording.url} target="_blank" rel="noreferrer">
                  打开录音
                </a>
              </Stack>
            ))}
          </Stack>
        ) : (
          <Text type="supporting" color="secondary">
            录音不可用（未上传或已过保留期）
          </Text>
        )}
      </Stack>
    </Card>
  );
}

function ScoreCards({ data }: { data: TeacherAttemptDetail }) {
  const rows = [
    { key: 'listening', label: '听力' },
    { key: 'reading', label: '阅读' },
    { key: 'writing', label: '写作' },
    { key: 'speaking', label: '口语' },
  ] as const;
  return (
    <Grid columns={{ minWidth: 140, max: 4 }} gap={3}>
      {rows.map((row) => {
        const ai = data.scores?.[row.key] ?? null;
        const estimate = teacherBand(data.teacherScore, row.key);
        return (
          <Card key={row.key} padding={4}>
            <Stack gap={1}>
              <Text type="label" color="secondary">
                {row.label}
              </Text>
              <Heading level={2}>{scoreText(ai)}</Heading>
              <Text type="supporting" color="secondary">
                AI 判分
              </Text>
              {estimate != null ? <Text type="supporting">教师估分 {estimate}</Text> : null}
            </Stack>
          </Card>
        );
      })}
      <Card padding={4}>
        <Stack gap={1}>
          <Text type="label" color="secondary">
            总分
          </Text>
          <Heading level={2}>{scoreText(data.scores?.overall)}</Heading>
          <Text type="supporting" color="secondary">
            服务端给分
          </Text>
        </Stack>
      </Card>
    </Grid>
  );
}

function AuditSection({ data }: { data: TeacherAttemptDetail }) {
  const clock = data.clock;
  const rows: Array<[string, string]> = [
    ['心跳时间', formatEpochMs(data.heartbeatAt)],
    ['排队待判', boolText(data.queuePending)],
    ['自动播放被拦截', boolText(data.autoplayBlocked)],
  ];
  if (clock) {
    rows.push(
      ['服务端时间', formatEpochMs(clock.serverNow)],
      [
        '考试状态',
        clock.status ? `${clock.status}${clock.section ? ` · ${clock.section}` : ''}` : '—',
      ],
      ['分区截止', formatEpochMs(clock.sectionDeadline)],
      ['分区切换截止', formatEpochMs(clock.transitionDeadline)],
      ['开始时间', formatEpochMs(clock.startedAt)],
      ['播放确认', formatEpochMs(clock.playbackAckAt)],
      ['上传截止', formatEpochMs(clock.uploadDeadline)],
      ['音频时长', formatDurationMs(clock.audioDurationMs) ?? '—'],
      ['音频位置', formatDurationMs(clock.audioPositionMs) ?? '—'],
      ['播放阶段', clock.playbackPhase ?? '—'],
      ['已封卷', clock.sealed ? '是' : '否'],
      ['会话纪元', clock.sessionEpoch == null ? '—' : String(clock.sessionEpoch)],
      ['交卷原因', clock.submitReason ?? '—'],
    );
  }
  return (
    <Card padding={4}>
      <Stack gap={3}>
        <Heading level={4}>时钟与提交审计</Heading>
        {data.clock == null ? (
          <Text type="supporting" color="secondary">
            该场次没有可用的时钟快照
          </Text>
        ) : null}
        <Stack gap={1}>
          {rows.map(([label, value]) => (
            <Stack key={label} direction="horizontal" gap={3} justify="between">
              <Text type="supporting" color="secondary">
                {label}
              </Text>
              <Text type="body">{value}</Text>
            </Stack>
          ))}
        </Stack>
      </Stack>
    </Card>
  );
}

function AiVersions({ data }: { data: TeacherAttemptDetail }) {
  return (
    <Card padding={4}>
      <Stack gap={3}>
        <Heading level={4}>AI 判分版本与失败原因</Heading>
        {data.scoreVersions.length === 0 ? (
          <Text type="supporting" color="secondary">
            暂无判分版本
          </Text>
        ) : (
          <Stack gap={1}>
            {data.scoreVersions.map((version) => (
              <Text key={version.id} type="body">
                版本 {version.id} · {version.source ?? '未知来源'} ·{' '}
                {formatEpochMs(version.createdAt)}
              </Text>
            ))}
          </Stack>
        )}
        {data.jobs.length > 0 ? (
          <Stack gap={1}>
            {data.jobs.map((job, index) => (
              <Text key={`${job.skill ?? 'job'}-${index}`} type="supporting">
                {[
                  job.skill ? (SKILL_LABEL[job.skill] ?? job.skill) : '判分任务',
                  job.status,
                  job.attemptNo == null ? null : `第 ${job.attemptNo} 次`,
                  job.lastError,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            ))}
          </Stack>
        ) : null}
        {data.status === 'score_failed' ? (
          <Text type="body" style={{ color: 'var(--color-error)' }}>
            该场次判分失败，原因以上方任务错误为准。
          </Text>
        ) : null}
      </Stack>
    </Card>
  );
}

function ItemsTable({ items }: { items: TeacherAttemptItem[] }) {
  const columns: TableColumn<ItemRow>[] = [
    {
      key: 'qNo',
      header: '题号',
      width: proportional(0.5),
      renderCell: (row) => (row.qNo == null ? '-' : String(row.qNo)),
    },
    {
      key: 'skill',
      header: '科目',
      width: proportional(0.7),
      renderCell: (row) => SKILL_LABEL[row.skill] ?? row.skill,
    },
    {
      key: 'userAnswer',
      header: '学员答案',
      width: proportional(1.2),
      renderCell: (row) => answerText(row.userAnswer),
    },
    {
      key: 'correctAnswer',
      header: '标准答案',
      width: proportional(1.2),
      renderCell: (row) => answerText(row.correctAnswer),
    },
    {
      key: 'correct',
      header: '正误',
      width: proportional(0.5),
      renderCell: (row) =>
        row.correct == null ? (
          '-'
        ) : (
          <Badge
            label={row.correct ? '正确' : '错误'}
            variant={row.correct ? 'success' : 'error'}
          />
        ),
    },
    {
      key: 'review',
      header: '定位 / 解析 / 错因',
      width: proportional(2.2),
      renderCell: (row) => (
        <Stack gap={0.5}>
          {row.locator ? <Text type="supporting">定位：{row.locator}</Text> : null}
          {row.explanation ? <Text type="supporting">解析：{row.explanation}</Text> : null}
          {row.diagnosis ? <Text type="supporting">错因：{row.diagnosis}</Text> : null}
          {!row.locator && !row.explanation && !row.diagnosis ? (
            <Text type="supporting" color="secondary">
              -
            </Text>
          ) : null}
        </Stack>
      ),
    },
  ];
  return (
    <Card padding={0}>
      <Stack gap={1} padding={4}>
        <Heading level={4}>客观题</Heading>
      </Stack>
      <Table<ItemRow>
        data={items as ItemRow[]}
        columns={columns}
        idKey="questionId"
        emptyState={<EmptyState title="暂无客观题数据" isCompact />}
      />
    </Card>
  );
}

function TeacherNoteForm({ attemptId, enabled }: { attemptId: string; enabled: boolean }) {
  const [draft, setDraft] = useState('');
  const mutation = useTeacherNoteMutation(attemptId);
  const error = mutation.error;

  return (
    <Card padding={4}>
      <Stack gap={3}>
        <Heading level={4}>教师旁注</Heading>
        <TextArea
          label="旁注内容"
          value={draft}
          onChange={setDraft}
          placeholder="写给自己的观察，不会覆盖 AI 判分"
          rows={4}
          isDisabled={!enabled || mutation.isPending}
        />
        <Stack direction="horizontal" gap={2} vAlign="center" wrap="wrap">
          <Button
            label="保存旁注"
            isDisabled={!enabled || mutation.isPending || !draft.trim()}
            isLoading={mutation.isPending}
            onClick={() => {
              const body = draft.trim();
              if (!body) return;
              mutation.mutate(body, {
                onSuccess: () => setDraft(''),
              });
            }}
          />
          {!enabled ? (
            <Text type="supporting" color="secondary">
              进行中、已作废或已取消的场次不可写旁注
            </Text>
          ) : null}
          {mutation.isSuccess ? <Text type="supporting">旁注已保存</Text> : null}
          {error ? (
            <Text type="supporting" style={{ color: 'var(--color-error)' }}>
              {errorText(error, '旁注保存失败')}
            </Text>
          ) : null}
        </Stack>
      </Stack>
    </Card>
  );
}

function TeacherScoreForm({ data, enabled }: { data: TeacherAttemptDetail; enabled: boolean }) {
  const [listening, setListening] = useState<number | null>(null);
  const [reading, setReading] = useState<number | null>(null);
  const [writing, setWriting] = useState<number | null>(null);
  const [speaking, setSpeaking] = useState<number | null>(null);
  const mutation = useTeacherScoreMutation(data.attemptId);

  const stamp = `${data.attemptId}:${data.teacherScore?.updatedAt ?? ''}`;
  useEffect(() => {
    const score = data.teacherScore;
    setListening(teacherBand(score, 'listening'));
    setReading(teacherBand(score, 'reading'));
    setWriting(teacherBand(score, 'writing'));
    setSpeaking(teacherBand(score, 'speaking'));
    // 只在服务端版本变化时回填，避免覆盖正在输入的值。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stamp]);

  const values = [listening, reading, writing, speaking];
  const invalid = values.some((value) => !isValidTeacherBand(value));
  const error = mutation.error;
  const errText = error ? errorText(error, '教师估分保存失败') : null;

  return (
    <Card padding={4}>
      <Stack gap={3}>
        <Stack gap={1}>
          <Heading level={4}>教师估分</Heading>
          <Text type="supporting" color="secondary">
            只写教师估分，不覆盖 AI 判分（scoreJson）。
          </Text>
        </Stack>
        <Grid columns={{ minWidth: 140, max: 4 }} gap={3}>
          <NumberInput
            label="听力"
            value={listening ?? undefined}
            onChange={setListening}
            min={0}
            max={9}
            step={0.5}
            hasClear
            isDisabled={!enabled || mutation.isPending}
            status={
              teacherBandError(listening)
                ? { type: 'error', message: teacherBandError(listening) ?? '' }
                : undefined
            }
          />
          <NumberInput
            label="阅读"
            value={reading ?? undefined}
            onChange={setReading}
            min={0}
            max={9}
            step={0.5}
            hasClear
            isDisabled={!enabled || mutation.isPending}
            status={
              teacherBandError(reading)
                ? { type: 'error', message: teacherBandError(reading) ?? '' }
                : undefined
            }
          />
          <NumberInput
            label="写作"
            value={writing ?? undefined}
            onChange={setWriting}
            min={0}
            max={9}
            step={0.5}
            hasClear
            isDisabled={!enabled || mutation.isPending}
            status={
              teacherBandError(writing)
                ? { type: 'error', message: teacherBandError(writing) ?? '' }
                : undefined
            }
          />
          <NumberInput
            label="口语"
            value={speaking ?? undefined}
            onChange={setSpeaking}
            min={0}
            max={9}
            step={0.5}
            hasClear
            isDisabled={!enabled || mutation.isPending}
            status={
              teacherBandError(speaking)
                ? { type: 'error', message: teacherBandError(speaking) ?? '' }
                : undefined
            }
          />
        </Grid>
        <Stack direction="horizontal" gap={2} vAlign="center" wrap="wrap">
          <Button
            label="保存教师估分"
            isDisabled={!enabled || mutation.isPending || invalid}
            isLoading={mutation.isPending}
            onClick={() =>
              mutation.mutate({
                listening,
                reading,
                writing: preservedSkillBand(data.teacherScore?.writing, writing),
                speaking: preservedSkillBand(data.teacherScore?.speaking, speaking),
              })
            }
          />
          {!enabled ? (
            <Text type="supporting" color="secondary">
              该状态不可估分；进行中、已作废或已取消的场次不支持。
            </Text>
          ) : null}
          {mutation.isSuccess ? <Text type="supporting">教师估分已保存</Text> : null}
          {errText ? (
            <Text type="supporting" style={{ color: 'var(--color-error)' }}>
              {errText}
            </Text>
          ) : null}
        </Stack>
      </Stack>
    </Card>
  );
}

function TeacherNoteList({ data }: { data: TeacherAttemptDetail }) {
  if (data.notesFromTeachers.length === 0 && !data.notes) return null;
  return (
    <Card padding={4}>
      <Stack gap={3}>
        {data.notes ? (
          <Stack gap={1}>
            <Heading level={4}>学员考场笔记</Heading>
            <Text type="body" style={{ whiteSpace: 'pre-wrap' }}>
              {data.notes}
            </Text>
          </Stack>
        ) : null}
        {data.notesFromTeachers.length > 0 ? (
          <Stack gap={2}>
            <Heading level={4}>教师旁注记录</Heading>
            {data.notesFromTeachers.map((note, index) => (
              <Stack
                key={`${note.authorId ?? 'teacher'}-${note.updatedAt ?? note.createdAt ?? index}`}
                gap={1}
                padding={2}
                style={{ borderTop: '1px solid var(--color-border)' }}
              >
                <Text type="label">
                  {note.authorName ?? '教师'}
                  {(note.updatedAt ?? note.createdAt)
                    ? ` · ${formatEpochMs(note.updatedAt ?? note.createdAt)}`
                    : ''}
                </Text>
                <Text type="body" style={{ whiteSpace: 'pre-wrap' }}>
                  {note.body}
                </Text>
              </Stack>
            ))}
          </Stack>
        ) : null}
      </Stack>
    </Card>
  );
}

export default function AttemptDetailPage() {
  const navigate = useNavigate();
  const { studentId = '', attemptId = '' } = useParams<{
    studentId: string;
    attemptId: string;
  }>();
  const { data, error, isLoading, refetch } = useTeacherAttempt(attemptId);

  if (isLoading) return <Thinking variant="page" />;

  if (error || !data) {
    return (
      <Stack gap={4} padding={0}>
        <Stack direction="horizontal" gap={3} vAlign="center">
          <Button
            label="返回"
            icon={<ArrowLeft size={16} />}
            variant="secondary"
            size="sm"
            isIconOnly
            onClick={() => navigate(`/progress/${studentId}/ielts`)}
          />
          <PageHeader title="雅思场次" description={`学员 ${studentId}`} />
        </Stack>
        <EmptyState title="无法查看该场次" />
        <Text type="body">{errorText(error, '场次不存在或无权访问')}</Text>
        <Stack direction="horizontal" gap={2} wrap="wrap">
          <Button
            label="返回学员雅思记录"
            variant="secondary"
            onClick={() => navigate(`/progress/${studentId}/ielts`)}
          />
          <Button label="重试" variant="ghost" onClick={() => void refetch()} />
        </Stack>
      </Stack>
    );
  }

  const live = LIVE_STATUS.has(data.status);
  const writable = SCOREABLE_STATUS.has(data.status);
  const notice =
    data.writingNotice ??
    (data.scores?.writing == null && data.scores?.writingState === 'deferred'
      ? WRITING_SAVED_NOTICE
      : null);
  const duration = formatDurationMs(data.durationMs);
  const meta = [
    attemptKindLabel(data.kind),
    attemptStatusLabel(data.status),
    examTypeLabel(data.examType),
    data.setId ? `套题 ${data.setId}` : null,
  ]
    .filter((item): item is string => Boolean(item))
    .join(' · ');

  return (
    <Stack gap={4} padding={0}>
      <Stack direction="horizontal" gap={3} vAlign="center">
        <Button
          label="返回"
          icon={<ArrowLeft size={16} />}
          variant="secondary"
          size="sm"
          isIconOnly
          onClick={() => navigate(`/progress/${studentId}/ielts`)}
        />
        <PageHeader
          title="雅思场次详情"
          description={`学员 ${studentId}${duration ? ` · 用时 ${duration}` : ''}`}
        />
      </Stack>

      <Stack gap={2}>
        <Stack direction="horizontal" gap={2} vAlign="center" wrap="wrap">
          <Badge
            label={attemptStatusLabel(data.status)}
            variant={data.status === 'score_failed' ? 'error' : 'info'}
          />
          <Text type="supporting" color="secondary">
            {meta}
          </Text>
        </Stack>
        <Text type="supporting" color="secondary">
          交卷 {formatEpochMs(data.submittedAt)}
          {data.voidReason ? ` · 作废原因：${data.voidReason}` : ''}
        </Text>
        <Text type="supporting" color="secondary">
          {data.disclaimer || SCORE_DISCLAIMER}
        </Text>
        {live ? (
          <Card padding={3}>
            <Text type="body">
              该场次仍在进行中，本页只读。教师不能替学员答题，也不能修改截止时间。
            </Text>
          </Card>
        ) : null}
        {notice ? <Text type="body">{notice}</Text> : null}
      </Stack>

      {data.status !== 'voided' && data.status !== 'cancelled' ? (
        <>
          <ScoreCards data={data} />
          <SpeakingDetailSection detail={speakingDetailOf(data)} />
          {data.audioReplay ? (
            <Stack gap={2}>
              <Heading level={4}>听力回放</Heading>
              <Text type="supporting" color="secondary">
                签名链接仅在本页使用，不写入浏览器存储。
              </Text>
              <AudioPlayer key={data.audioReplay.url} src={data.audioReplay.url} />
            </Stack>
          ) : null}
          {data.items && data.items.length > 0 ? <ItemsTable items={data.items} /> : null}
          <WritingDetail detail={data.writingDetail} />
          {data.essays && data.essays.length > 0 ? (
            <Card padding={4}>
              <Stack gap={3}>
                <Heading level={4}>作文</Heading>
                {data.essays.map((essay) => (
                  <Stack key={`${essay.questionId}-${essay.taskNo ?? ''}`} gap={1}>
                    <Text type="label">
                      Task {essay.taskNo ?? ''}
                      {essay.wordCount != null ? ` · 字数 ${essay.wordCount}` : ''}
                      {essay.minWords != null ? ` · 最低 ${essay.minWords} 词` : ''}
                    </Text>
                    <Text type="body" style={{ whiteSpace: 'pre-wrap' }}>
                      {essay.text.trim() || '未作答'}
                    </Text>
                  </Stack>
                ))}
              </Stack>
            </Card>
          ) : null}
        </>
      ) : null}

      <TeacherNoteList data={data} />

      {writable ? (
        <>
          <TeacherNoteForm attemptId={data.attemptId} enabled />
          <TeacherScoreForm data={data} enabled />
        </>
      ) : null}

      <AuditSection data={data} />
      <AiVersions data={data} />
    </Stack>
  );
}
