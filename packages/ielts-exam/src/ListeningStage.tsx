import { useEffect } from 'react';
import { Button, Heading, Stack } from '@astryxdesign/core';
import { partsForSkill } from './answerEdit';
import { QuestionNav, scrollToQuestion } from './QuestionNav';
import type { ExamAnswerMap, ExamFont, ExamPart, ExamPlaybackPhase } from './types';
import { ExamNotes, QuestionGroups, type QuestionHandlers } from './widgets';

function listeningTitle(phase: ExamPlaybackPhase): string {
  if (phase === 'review') return '听力检查';
  if (phase === 'none') return '等待播放';
  return '听力';
}

export interface ListeningStageProps extends QuestionHandlers {
  parts: ExamPart[];
  playbackPhase: ExamPlaybackPhase;
  font: ExamFont;
  answers: ExamAnswerMap;
  notes: string;
  flags: Record<string, boolean>;
  focusQuestionId: string | null;
  canCheck: boolean;
  onNotes: (notes: string) => void;
  onOpenCheck: () => void;
  onFocus: (questionId: string) => void;
}

/**
 * Question surface only. Formal audio stays on the room page.
 * `playbackPhase=review` does not create an audio element. Neither does playing.
 */
export function ListeningStage({
  parts,
  playbackPhase,
  font,
  answers,
  notes,
  flags,
  focusQuestionId,
  canCheck,
  onAnswer,
  onFlag,
  onNotes,
  onOpenCheck,
  onFocus,
}: ListeningStageProps) {
  const listening = partsForSkill(parts, 'listening');

  useEffect(() => {
    if (!focusQuestionId) return;
    scrollToQuestion(focusQuestionId);
  }, [focusQuestionId]);

  return (
    <Stack gap={4} data-playback-phase={playbackPhase} data-audio-element="false">
      <Heading level={1}>{listeningTitle(playbackPhase)}</Heading>
      <ExamNotes notes={notes} onNotes={onNotes} />
      {listening.map((part) => (
        <Stack key={part.partKey} gap={3}>
          <Heading level={2}>{part.title}</Heading>
          <QuestionGroups
            groups={part.groups}
            answers={answers}
            flags={flags}
            font={font}
            onAnswer={onAnswer}
            onFlag={onFlag}
          />
        </Stack>
      ))}
      <QuestionNav
        mode="parts"
        parts={listening}
        tasks={[]}
        answers={answers}
        flags={flags}
        currentId={focusQuestionId}
        onSelect={onFocus}
      />
      {canCheck ? <Button label="检查" variant="primary" onClick={onOpenCheck} /> : null}
    </Stack>
  );
}
