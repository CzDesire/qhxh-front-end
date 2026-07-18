import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Button,
  Card,
  Dialog,
  DialogHeader,
  ProgressBar,
  QuestionCard,
  Stack,
  Text,
  Thinking,
} from '@qhxh/ui';
import { AnswerSheet } from '../../features/ielts/components/AnswerSheet';
import { PartTabs } from '../../features/ielts/components/PartTabs';
import { PracticeTopBar } from '../../features/ielts/components/PracticeTopBar';
import {
  useSaveDraft,
  useSubmitPractice,
} from '../../features/ielts/hooks/usePracticeActions';
import { useReadingPassage } from '../../features/ielts/hooks/useSubjectContent';
import { usePracticeStore } from '../../features/ielts/stores/practiceStore';

export default function ReadingPracticePage() {
  const { setId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const passage = Number(searchParams.get('passage') || 1);
  const isMock = searchParams.get('mock') === '1';

  const { data, isLoading } = useReadingPassage(setId, passage);
  const submit = useSubmitPractice();
  const saveDraft = useSaveDraft();
  const { answers, setAnswer, setSession, clearSession, startAt } = usePracticeStore();
  const [currentId, setCurrentId] = useState<number | null>(null);
  const [showSubmit, setShowSubmit] = useState(false);
  const [mobileTab, setMobileTab] = useState<'passage' | 'questions'>('passage');

  useEffect(() => {
    setSession({ setId, subject: 'reading', part: passage, mockExam: isMock });
  }, [setId, passage, isMock, setSession]);

  useEffect(() => {
    if (data?.questions?.[0]) setCurrentId(data.questions[0].id);
  }, [data]);

  const remainingSeconds = useMemo(() => (data?.durationMinutes ?? 20) * 60, [data]);
  const currentQuestion =
    data?.questions.find((q) => q.id === currentId) || data?.questions[0];
  const answeredCount = data
    ? data.questions.filter((q) => {
        const v = answers[q.id] ?? answers[String(q.id)];
        return v !== undefined && v !== '';
      }).length
    : 0;

  const changePassage = (next: number) => {
    const params = new URLSearchParams(searchParams);
    params.set('passage', String(next));
    setSearchParams(params);
  };

  const handleSubmit = async () => {
    await submit.mutateAsync({
      setId,
      subject: 'reading',
      part: passage,
      answers,
      durationSeconds: startAt ? Math.floor((Date.now() - startAt) / 1000) : 0,
    });
    clearSession();
  };

  if (isLoading || !data) return <Thinking variant="page" />;

  return (
    <div style={{ minHeight: 'calc(100vh - 64px)', display: 'flex', flexDirection: 'column' }}>
      <PracticeTopBar
        title={`阅读 · 文章 ${passage}`}
        remainingSeconds={remainingSeconds}
        mockExamLabel={isMock ? '模考中 · 第 2/4 科' : undefined}
        onBack={() => navigate(`/ielts/practice/${setId}`)}
        onExit={() => navigate(`/ielts/practice/${setId}`)}
        onExpire={() => setShowSubmit(true)}
      />

      <div style={{ padding: 'var(--spacing-4)' }}>
        <Stack gap={3}>
          <PartTabs
            labels={['文章 1', '文章 2', '文章 3']}
            value={passage}
            onChange={changePassage}
          />
          <div className="ielts-reading-mobile-tabs" style={{ display: 'none', gap: 8 }}>
            <Button
              size="sm"
              variant={mobileTab === 'passage' ? 'primary' : 'secondary'}
              label="文章"
              onClick={() => setMobileTab('passage')}
            />
            <Button
              size="sm"
              variant={mobileTab === 'questions' ? 'primary' : 'secondary'}
              label="题目"
              onClick={() => setMobileTab('questions')}
            />
          </div>
          <div
            className="ielts-reading-layout"
            style={{
              display: 'grid',
              gridTemplateColumns: '55% 45%',
              gap: 'var(--spacing-4)',
              minHeight: 480,
            }}
          >
            <Card
              padding={4}
              className="ielts-reading-passage"
              style={{
                overflow: 'auto',
                maxHeight: 'calc(100vh - 260px)',
                display: mobileTab === 'questions' ? undefined : undefined,
              }}
            >
              <Stack gap={3}>
                <Text type="large" weight="medium">
                  {data.title}
                </Text>
                <div
                  style={{
                    fontSize: 16,
                    lineHeight: 1.75,
                    color: 'var(--color-text-primary)',
                  }}
                  dangerouslySetInnerHTML={{ __html: data.bodyHtml }}
                />
              </Stack>
            </Card>

            <Stack gap={3} className="ielts-reading-questions" style={{ maxHeight: 'calc(100vh - 260px)', overflow: 'auto' }}>
              <ProgressBar value={answeredCount} max={data.questions.length} />
              {currentQuestion && (
                <QuestionCard
                  question={currentQuestion}
                  answer={answers[currentQuestion.id] ?? answers[String(currentQuestion.id)]}
                  onChange={(value) => setAnswer(currentQuestion.id, value)}
                />
              )}
              <AnswerSheet
                questions={data.questions}
                answers={answers}
                currentId={currentId ?? undefined}
                onSelect={setCurrentId}
              />
            </Stack>
          </div>
        </Stack>
      </div>

      <div
        style={{
          position: 'sticky',
          bottom: 0,
          borderTop: '1px solid var(--color-border)',
          background: 'var(--color-background-surface)',
          padding: 'var(--spacing-3) var(--spacing-4)',
        }}
      >
        <Stack direction="horizontal" gap={2} hAlign="end">
          <Button
            variant="ghost"
            label="保存进度"
            onClick={() =>
              saveDraft.mutate({ setId, subject: 'reading', part: passage, answers })
            }
          />
          <Button variant="primary" label="提交答案" onClick={() => setShowSubmit(true)} />
        </Stack>
      </div>

      <Dialog isOpen={showSubmit} onOpenChange={setShowSubmit}>
        <DialogHeader
          title="提交答案"
          subtitle={`提交后不可修改。已答 ${answeredCount}/${data.questions.length} 题，确认提交？`}
          onOpenChange={setShowSubmit}
        />
        <div style={{ padding: 'var(--spacing-4)' }}>
          <Stack direction="horizontal" gap={2} hAlign="end">
            <Button variant="ghost" label="继续作答" onClick={() => setShowSubmit(false)} />
            <Button
              variant="primary"
              label={submit.isPending ? '提交中...' : '确认提交'}
              onClick={handleSubmit}
              isLoading={submit.isPending}
            />
          </Stack>
        </div>
      </Dialog>

      <style>{`
        @media (max-width: 768px) {
          .ielts-reading-layout { grid-template-columns: 1fr !important; }
          .ielts-reading-mobile-tabs { display: flex !important; }
          .ielts-reading-passage { display: ${'var(--show-passage)'}; }
        }
      `}</style>
    </div>
  );
}
