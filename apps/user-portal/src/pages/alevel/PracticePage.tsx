import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Button, QuestionCard, Thinking, Dialog, DialogHeader, Card, Stack, Text } from '@qhxh/ui';
import { Heading } from '@astryxdesign/core/Heading';
import { useAlevelPractice } from '../../features/alevel/hooks/useAlevelPractice';
import { useAIGrading } from '../../features/alevel/hooks/useAIGrading';
import { ImageUploader } from '../../features/alevel/components/ImageUploader';
import { useAlevelStore } from '../../features/alevel/stores/alevelStore';

export default function PracticePage() {
  const { paperId } = useParams<{ paperId: string }>();
  const { paper, isLoading, answers, setAnswer } = useAlevelPractice(Number(paperId));
  const grade = useAIGrading();
  const { setCurrentPaperId } = useAlevelStore();
  const [currentId, setCurrentId] = useState<number | null>(null);
  const [showSubmit, setShowSubmit] = useState(false);

  useEffect(() => {
    if (paper) {
      setCurrentPaperId(paper.id);
      setCurrentId(paper.questions[0]?.id || null);
    }
  }, [paper, setCurrentPaperId]);

  if (isLoading || !paper) return <Thinking variant="page" />;

  const currentQuestion = paper.questions.find((q) => q.id === currentId) || paper.questions[0];

  const buildPrompt = () => {
    const lines = [
      `You are grading the following A-Level ${paper.subject} paper: ${paper.title}.`,
      '',
      'For each question, provide a score and brief comment. Return strictly JSON.',
      '',
      'Questions:',
      ...paper.questions.map((q, idx) => {
        const answer = answers[q.id];
        return `Q${idx + 1}: ${q.content.text || ''}\nStudent answer: ${answer || '(empty)'}`;
      }),
    ];
    return lines.join('\n');
  };

  const attachments = Object.values(answers).filter(
    (v): v is string => typeof v === 'string' && v.startsWith('http'),
  );

  const handleSubmit = async () => {
    await grade.mutateAsync({
      messages: [{ role: 'user', content: buildPrompt() }],
      task: 'grading',
      attachments: attachments.map((url) => ({ type: 'image', url })),
    });
  };

  return (
    <Stack gap={4} style={{ padding: 'var(--spacing-4)' }}>
      <Card padding={4}>
        <Stack direction="horizontal" hAlign="between" vAlign="center">
          <Stack gap={1}>
            <Heading level={4}>{paper.title}</Heading>
            <Text type="label" color="secondary">
              {paper.questions.length} questions · AI grading enabled
            </Text>
          </Stack>
          <Button label="Submit for Grading" onClick={() => setShowSubmit(true)} />
        </Stack>
      </Card>

      <Stack gap={4}>
        {paper.questions.map((q, idx) => (
          <div
            key={q.id}
            style={{
              display: currentQuestion?.id === q.id ? 'block' : 'none',
            }}
          >
            <Text type="label" color="secondary" style={{ marginBottom: 'var(--spacing-2)' }}>
              Question {idx + 1}
            </Text>
            <QuestionCard
              question={q}
              answer={answers[q.id]}
              onChange={(value) => setAnswer(q.id, value)}
            />
            {paper.allowsImageAnswer && (
              <div style={{ marginTop: 'var(--spacing-2)' }}>
                <ImageUploader
                  value={answers[q.id] as string | undefined}
                  onChange={(url) => setAnswer(q.id, url)}
                />
              </div>
            )}
          </div>
        ))}
      </Stack>

      <Card padding={4}>
        <Stack direction="horizontal" hAlign="between">
          <Button
            variant="secondary"
            label="Prev"
            isDisabled={!paper.questions.some((q) => q.id < (currentId ?? Infinity))}
            onClick={() => {
              const idx = paper.questions.findIndex((q) => q.id === currentId);
              if (idx > 0) setCurrentId(paper.questions[idx - 1].id);
            }}
          />
          <Button
            label="Next"
            isDisabled={!paper.questions.some((q) => q.id > (currentId ?? -Infinity))}
            onClick={() => {
              const idx = paper.questions.findIndex((q) => q.id === currentId);
              if (idx < paper.questions.length - 1) setCurrentId(paper.questions[idx + 1].id);
            }}
          />
        </Stack>
      </Card>

      <Dialog isOpen={showSubmit} onOpenChange={setShowSubmit}>
        <DialogHeader
          title="Submit for AI Grading?"
          subtitle="AI will grade your answers within 60 seconds. Invalid or timeout responses will be sent to manual review."
          onOpenChange={setShowSubmit}
        />
        <div style={{ padding: 'var(--spacing-4)' }}>
          <Stack direction="horizontal" gap={2} hAlign="end">
            <Button variant="secondary" label="Continue" onClick={() => setShowSubmit(false)} />
            <Button
              label={grade.isPending ? 'Grading...' : 'Submit'}
              onClick={handleSubmit}
              isDisabled={grade.isPending}
            />
          </Stack>
        </div>
      </Dialog>
    </Stack>
  );
}
