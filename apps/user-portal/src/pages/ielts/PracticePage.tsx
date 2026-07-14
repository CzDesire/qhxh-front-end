import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Button, QuestionCard, Thinking, Dialog, DialogHeader, Card, Stack, Text } from '@qhxh/ui';
import { Heading } from '@astryxdesign/core/Heading';
import { usePractice } from '../../features/ielts/hooks/usePractice';
import { useSubmitPractice } from '../../features/ielts/hooks/useSubmitPractice';
import { usePracticeStore } from '../../features/ielts/stores/practiceStore';
import { AnswerSheet } from '../../features/ielts/components/AnswerSheet';
import { Timer } from '../../features/ielts/components/Timer';

export default function PracticePage() {
  const { paperId } = useParams<{ paperId: string }>();
  const { paper, isLoading, answers, setAnswer } = usePractice(Number(paperId));
  const submit = useSubmitPractice();
  const { setPractice, startAt, clearPractice } = usePracticeStore();
  const [currentId, setCurrentId] = useState<number | null>(null);
  const [showSubmit, setShowSubmit] = useState(false);

  useEffect(() => {
    if (paper) {
      setPractice(paper.id);
      setCurrentId(paper.questions[0]?.id || null);
    }
  }, [paper, setPractice]);

  if (isLoading || !paper) return <Thinking variant="page" />;

  const currentQuestion = paper.questions.find((q) => q.id === currentId) || paper.questions[0];
  const durationSeconds = startAt ? Math.floor((Date.now() - startAt) / 1000) : 0;

  const handleSubmit = async () => {
    await submit.mutateAsync({
      paperId: paper.id,
      answers,
      durationSeconds,
    });
    clearPractice();
  };

  const handleExpire = () => {
    setShowSubmit(true);
  };

  return (
    <div
      style={{
        display: 'flex',
        minHeight: 'calc(100vh - 144px)',
        flexDirection: 'column',
        gap: 'var(--spacing-6)',
        padding: 'var(--spacing-4)',
      }}
    >
      <Stack gap={4} style={{ flex: 1 }}>
        <Card padding={4}>
          <Stack direction="horizontal" hAlign="between" vAlign="center">
            <Stack gap={1}>
              <Heading level={4}>{paper.title}</Heading>
              <Text type="label" color="secondary">
                {paper.questions.length} questions
              </Text>
            </Stack>
            <Timer seconds={paper.durationSeconds - durationSeconds} onExpire={handleExpire} />
          </Stack>
        </Card>

        {currentQuestion && (
          <QuestionCard
            question={currentQuestion}
            answer={answers[currentQuestion.id]}
            onChange={(value) => setAnswer(currentQuestion.id, value)}
          />
        )}
      </Stack>

      <Stack gap={4} style={{ width: '100%' }}>
        <AnswerSheet
          questions={paper.questions}
          answers={answers}
          currentId={currentId || undefined}
          onSelect={setCurrentId}
        />
        <Button label="Submit" onClick={() => setShowSubmit(true)} style={{ width: '100%' }} />
      </Stack>

      <Dialog isOpen={showSubmit} onOpenChange={setShowSubmit}>
        <DialogHeader
          title="Submit Practice?"
          subtitle={`You have answered ${Object.keys(answers).filter((k) => answers[Number(k)] !== '').length} of ${paper.questions.length} questions.`}
          onOpenChange={setShowSubmit}
        />
        <div style={{ padding: 'var(--spacing-4)' }}>
          <Stack direction="horizontal" gap={2} hAlign="end">
            <Button variant="secondary" label="Continue" onClick={() => setShowSubmit(false)} />
            <Button
              label={submit.isPending ? 'Submitting...' : 'Submit'}
              onClick={handleSubmit}
              isDisabled={submit.isPending}
            />
          </Stack>
        </div>
      </Dialog>
    </div>
  );
}
