import type { ReactNode } from 'react';
import { Card, Heading, Stack, Text } from '@qhxh/ui';

export interface TranscriptTurn {
  seq: number;
  role: 'examiner' | 'candidate';
  part: number | null;
  text: string | null;
  startMs: number | null;
  endMs?: number | null;
}

export interface TranscriptPanelProps {
  turns: TranscriptTurn[] | null;
  /** §8.7 transcript：turns 缺失时的纯文本兜底。 */
  transcript: string | null;
  /** 证据原句，命中就高亮。 */
  quotes: string[];
  onSeek: (turnSeq: number | null, startMs: number | null) => void;
  /** §8.7 turns 超出 200 条时后端标 truncated。 */
  truncated?: boolean;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** 把证据原句包成 <mark>；多个 quote 时长的优先，避免短句先吃掉长句。 */
function highlight(text: string, quotes: string[]): ReactNode {
  const active = Array.from(new Set(quotes.map((quote) => quote.trim())))
    .filter((quote) => quote.length > 0 && text.includes(quote))
    .sort((left, right) => right.length - left.length);
  if (active.length === 0) return text;
  const pattern = new RegExp(`(${active.map(escapeRegExp).join('|')})`, 'g');
  return text.split(pattern).map((chunk, index) =>
    active.includes(chunk) ? (
      <mark
        key={`${index}-${chunk}`}
        style={{
          background: 'var(--shell-highlight, #fff3b0)',
          color: 'inherit',
          padding: '0 2px',
          borderRadius: 2,
        }}
      >
        {chunk}
      </mark>
    ) : (
      <span key={`${index}-plain`}>{chunk}</span>
    ),
  );
}

function clockText(ms: number | null): string | null {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms < 0) return null;
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function roleLabel(role: 'examiner' | 'candidate'): string {
  return role === 'examiner' ? '考官' : '考生';
}

function rowMeta(turn: TranscriptTurn): string {
  const role = roleLabel(turn.role);
  const part = turn.part === 1 || turn.part === 2 || turn.part === 3 ? ` · Part ${turn.part}` : '';
  return `${role}${part}`;
}

/**
 * 报告第 7 块：分角色转写 + 证据高亮 + 点击把录音 seek 到该轮。
 * turns 为空时退回 transcript 纯文本（recorded 字段也走这里）。
 */
export function TranscriptPanel({
  turns,
  transcript,
  quotes,
  onSeek,
  truncated = false,
}: TranscriptPanelProps) {
  const rows = (turns ?? []).filter((turn) => Boolean(turn && turn.role));
  const fallback = typeof transcript === 'string' ? transcript : '';

  return (
    <Card padding={4}>
      <Stack gap={3}>
        <Stack direction="horizontal" hAlign="between" vAlign="center" gap={2} wrap="wrap">
          <Heading level={3}>转写</Heading>
          <Text type="supporting">点击任一行，录音跳到对应位置</Text>
        </Stack>
        {rows.length > 0 ? (
          <Stack gap={0}>
            {rows.map((turn) => {
              const clock = clockText(turn.startMs);
              const canSeek = turn.startMs != null;
              return (
                <button
                  key={turn.seq}
                  type="button"
                  onClick={() => onSeek(turn.seq, turn.startMs)}
                  disabled={!canSeek}
                  title={canSeek ? '播放这一轮录音' : '这一轮没有录音时间戳'}
                  style={{
                    appearance: 'none',
                    width: '100%',
                    display: 'flex',
                    gap: 12,
                    alignItems: 'flex-start',
                    padding: '10px 0',
                    border: 0,
                    borderBottom: '1px solid var(--shell-hairline-strong, #00000014)',
                    background: 'transparent',
                    textAlign: 'left',
                    font: 'inherit',
                    color: 'inherit',
                    cursor: canSeek ? 'pointer' : 'default',
                  }}
                >
                  <span
                    style={{
                      flex: '0 0 72px',
                      fontSize: 12,
                      lineHeight: '20px',
                      color:
                        turn.role === 'examiner'
                          ? 'var(--shell-muted, #656565)'
                          : 'var(--shell-ink, #141414)',
                      fontWeight: turn.role === 'candidate' ? 600 : 400,
                    }}
                  >
                    {rowMeta(turn)}
                  </span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span
                      style={{
                        display: 'block',
                        fontSize: 14,
                        lineHeight: 1.6,
                        whiteSpace: 'pre-wrap',
                        color: 'var(--shell-ink, #141414)',
                      }}
                    >
                      {turn.text ? highlight(turn.text, quotes) : '（未识别到内容）'}
                    </span>
                    <span
                      style={{
                        display: 'block',
                        marginTop: 2,
                        fontSize: 12,
                        color: 'var(--shell-muted-2, #a4a4a4)',
                      }}
                    >
                      {clock ? `跳到 ${clock}` : '无时间戳'}
                    </span>
                  </span>
                </button>
              );
            })}
          </Stack>
        ) : fallback ? (
          <Text type="body" style={{ whiteSpace: 'pre-wrap' }}>
            {fallback.split('\n').map((line, index) => (
              <span key={index} style={{ display: 'block' }}>
                {highlight(line, quotes)}
              </span>
            ))}
          </Text>
        ) : (
          <Text type="supporting">本场没有转写。</Text>
        )}
        {truncated ? <Text type="supporting">转写最多保留 200 轮，后面的内容已截断。</Text> : null}
      </Stack>
    </Card>
  );
}
