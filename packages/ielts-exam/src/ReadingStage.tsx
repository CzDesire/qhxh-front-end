import { useEffect, useMemo, useState } from 'react';
import { Button, Heading, Layout, LayoutPanel, Stack, Text } from '@astryxdesign/core';
import { partsForSkill } from './answerEdit';
import { QuestionNav, scrollToQuestion } from './QuestionNav';
import type { ExamAnswerMap, ExamFont, ExamHighlight, ExamPart, ExamReadingPart } from './types';
import { ExamNotes, HighlightBlock, QuestionGroups, type QuestionHandlers } from './widgets';

export interface ReadingStageProps extends QuestionHandlers {
  parts: ExamPart[];
  font: ExamFont;
  answers: ExamAnswerMap;
  highlights: ExamHighlight[];
  notes: string;
  flags: Record<string, boolean>;
  focusQuestionId: string | null;
  canCheck: boolean;
  onNotes: (notes: string) => void;
  onHighlights: (highlights: ExamHighlight[]) => void;
  onOpenCheck: () => void;
  onFocus: (questionId: string) => void;
}

function isReading(part: ExamPart): part is ExamReadingPart {
  return part.skill === 'reading';
}

export function ReadingStage({
  parts,
  font,
  answers,
  highlights,
  notes,
  flags,
  focusQuestionId,
  canCheck,
  onAnswer,
  onFlag,
  onNotes,
  onHighlights,
  onOpenCheck,
  onFocus,
}: ReadingStageProps) {
  const reading = useMemo(() => partsForSkill(parts, 'reading').filter(isReading), [parts]);
  const [partKey, setPartKey] = useState<string | null>(reading[0]?.partKey ?? null);
  const current = reading.find((part) => part.partKey === partKey) ?? reading[0] ?? null;

  useEffect(() => {
    if (!focusQuestionId) return;
    const owner = reading.find((part) =>
      part.groups.some((group) =>
        group.questions.some((question) => question.questionId === focusQuestionId),
      ),
    );
    if (owner && owner.partKey !== partKey) {
      setPartKey(owner.partKey);
      return;
    }
    scrollToQuestion(focusQuestionId);
  }, [focusQuestionId, partKey, reading]);

  return (
    <Stack gap={3} style={{ height: '100%', minHeight: 0 }}>
      <Heading level={1}>阅读</Heading>
      {reading.length > 1 ? (
        <Stack direction="horizontal" gap={2} wrap="wrap">
          {reading.map((part) => (
            <Button
              key={part.partKey}
              label={part.title}
              size="sm"
              variant={current?.partKey === part.partKey ? 'primary' : 'secondary'}
              onClick={() => setPartKey(part.partKey)}
            />
          ))}
        </Stack>
      ) : null}
      <Layout
        height="fill"
        style={{ flex: '1 1 auto', minHeight: 0 }}
        start={
          <LayoutPanel width="48%" isScrollable hasDivider label="原文">
            <Stack gap={4}>
              <ExamNotes notes={notes} onNotes={onNotes} />
              {current?.passages.map((passage) => (
                <Stack key={passage.passageKey} gap={2}>
                  {passage.title ? <Text type="label">{passage.title}</Text> : null}
                  <HighlightBlock
                    passageKey={passage.passageKey}
                    html={passage.bodyHtml}
                    highlights={highlights}
                    font={font}
                    onHighlights={onHighlights}
                  />
                </Stack>
              ))}
            </Stack>
          </LayoutPanel>
        }
        footer={
          <Stack gap={3}>
            <QuestionNav
              mode="parts"
              parts={reading}
              tasks={[]}
              answers={answers}
              flags={flags}
              currentId={focusQuestionId}
              onSelect={(questionId) => {
                const owner = reading.find((part) =>
                  part.groups.some((group) =>
                    group.questions.some((question) => question.questionId === questionId),
                  ),
                );
                if (owner) setPartKey(owner.partKey);
                onFocus(questionId);
              }}
            />
            {canCheck ? <Button label="检查" variant="primary" onClick={onOpenCheck} /> : null}
          </Stack>
        }
      >
        <LayoutPanel isScrollable label="题目">
          {current ? (
            <QuestionGroups
              groups={current.groups}
              answers={answers}
              flags={flags}
              font={font}
              onAnswer={onAnswer}
              onFlag={onFlag}
            />
          ) : null}
        </LayoutPanel>
      </Layout>
    </Stack>
  );
}
