import { useEffect, useMemo, useState } from 'react';
import type { ExamSpeakingPaper } from '@qhxh/ielts-exam';
import { Stack, Text, TextArea } from '@qhxh/ui';
import {
  findSpeakingPart,
  findSpeakingQuestion,
  speakingQuestionsOfPart,
} from '../../exam/speaking';

export interface ExaminerStageProps {
  paper: ExamSpeakingPaper | null;
  part: number;
  section: string | null;
  questionId: string | null;
  examinerSpeaking: boolean;
  examinerName?: string;
  disclosure?: string;
  notes: string;
  onNotesChange: (value: string) => void;
}

function sectionHint(section: string | null): string {
  switch (section) {
    case 'part1':
      return '请听考官提问，然后自然作答。';
    case 'part2_prep':
      return '你有 1 分钟准备时间，可以做简短笔记。';
    case 'part2_speak':
      return '请围绕卡片上的话题连续陈述 1–2 分钟。';
    case 'part2_followup':
      return '请回答考官的追问。';
    case 'part3':
      return '请展开回答，给出理由和例子。';
    default:
      return '请听考官提问，然后作答。';
  }
}

const WAVE_BARS = 15;

/**
 * Examiner panel: AI disclosure, speaking waveform, current question and the
 * Part 2 cue card/notes. It never renders candidate transcripts or scores.
 */
export function ExaminerStage({
  paper,
  part,
  section,
  questionId,
  examinerSpeaking,
  examinerName = 'AI Examiner',
  disclosure = 'AI 考官 · 合成语音',
  notes,
  onNotesChange,
}: ExaminerStageProps) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!examinerSpeaking) return;
    const timer = window.setInterval(() => setTick((value) => (value + 1) % 1_000), 120);
    return () => window.clearInterval(timer);
  }, [examinerSpeaking]);

  const cueCard = part === 2 ? (findSpeakingPart(paper, 2)?.cueCard ?? null) : null;
  const question = useMemo(() => findSpeakingQuestion(paper, questionId), [paper, questionId]);
  const questionIndex = useMemo(() => {
    if (part === 2) return -1;
    const partNo = part === 1 || part === 3 ? part : 1;
    const questions = speakingQuestionsOfPart(paper, partNo);
    return questions.findIndex((item) => item.questionId === questionId);
  }, [paper, part, questionId]);
  const questionCount = part === 1 || part === 3 ? speakingQuestionsOfPart(paper, part).length : 0;

  return (
    <Stack gap={3} style={{ width: '100%' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          padding: '16px 18px',
          borderRadius: 18,
          border: `1px solid ${
            examinerSpeaking ? 'var(--color-accent, #2f6fed)' : 'var(--color-border)'
          }`,
          background: examinerSpeaking
            ? 'linear-gradient(135deg, rgba(47,111,237,0.10), var(--color-background-surface))'
            : 'var(--color-background-surface)',
          boxShadow: examinerSpeaking
            ? '0 0 0 4px rgba(47,111,237,0.08), 0 12px 30px rgba(20,32,60,0.08)'
            : '0 8px 24px rgba(20,32,60,0.05)',
          transition: 'border-color 200ms ease, box-shadow 200ms ease, background 200ms ease',
        }}
      >
        <div
          aria-hidden
          style={{
            width: 56,
            height: 56,
            flex: '0 0 56px',
            borderRadius: '50%',
            display: 'grid',
            placeItems: 'center',
            color: '#fff',
            fontWeight: 650,
            letterSpacing: '0.02em',
            background: examinerSpeaking
              ? 'linear-gradient(145deg, #2f6fed, #6ea8ff)'
              : 'linear-gradient(145deg, #5f6b7a, #8b96a5)',
            transition: 'background 200ms ease',
          }}
        >
          AI
        </div>
        <Stack gap={1} style={{ minWidth: 0, flex: 1 }}>
          <Stack direction="horizontal" gap={2} vAlign="center" wrap="wrap">
            <Text type="label" weight="medium">
              {examinerName}
            </Text>
            <span
              style={{
                fontSize: 11,
                lineHeight: '18px',
                padding: '0 8px',
                borderRadius: 999,
                border: '1px solid var(--color-border)',
                color: 'var(--color-text-secondary)',
              }}
            >
              {disclosure}
            </span>
          </Stack>
          <Text type="supporting" role="status">
            {examinerSpeaking ? '考官正在说话…' : '请作答'}
          </Text>
        </Stack>
        <div
          aria-hidden
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 3,
            height: 38,
            flex: '0 0 auto',
          }}
        >
          {Array.from({ length: WAVE_BARS }, (_, index) => {
            const wave = Math.abs(Math.sin(tick * 0.55 + index * 0.72));
            const height = examinerSpeaking ? 6 + wave * 28 : 6;
            return (
              <span
                key={index}
                style={{
                  width: 3,
                  height,
                  borderRadius: 999,
                  background: examinerSpeaking
                    ? 'var(--color-accent, #2f6fed)'
                    : 'var(--color-border)',
                  opacity: examinerSpeaking ? 0.55 + wave * 0.45 : 0.7,
                  transition: 'height 120ms linear, opacity 120ms linear',
                }}
              />
            );
          })}
        </div>
      </div>

      <div
        style={{
          padding: '18px 20px',
          borderRadius: 16,
          border: '1px solid var(--color-border)',
          background: 'var(--color-background-surface)',
        }}
      >
        <Stack gap={3}>
          <Stack direction="horizontal" gap={2} vAlign="center" hAlign="between" wrap="wrap">
            <Text type="label" weight="medium">
              {part === 2 ? 'Part 2 · 个人陈述' : `Part ${part}`}
            </Text>
            {questionIndex >= 0 && questionCount > 0 ? (
              <Text type="supporting" hasTabularNumbers>
                第 {questionIndex + 1} 题 / 共 {questionCount} 题
              </Text>
            ) : null}
          </Stack>

          {cueCard ? (
            <Stack gap={3}>
              <Text type="body" weight="medium">
                {cueCard.topic}
              </Text>
              <ul style={{ margin: 0, paddingLeft: 20, color: 'var(--color-text-secondary)' }}>
                {cueCard.prompts.map((prompt, index) => (
                  <li key={`${index}-${prompt}`} style={{ marginBottom: 4 }}>
                    {prompt}
                  </li>
                ))}
              </ul>
            </Stack>
          ) : question && question.stem.trim() ? (
            <Text type="body">{question.stem}</Text>
          ) : (
            <Text type="body" style={{ color: 'var(--color-text-secondary)' }}>
              {sectionHint(section)}
            </Text>
          )}

          {part === 2 ? (
            <TextArea
              label="Part 2 笔记（本场临时）"
              value={notes}
              onChange={onNotesChange}
              rows={5}
              placeholder="记录关键词，不必写完整句子…"
            />
          ) : null}
        </Stack>
      </div>
    </Stack>
  );
}
