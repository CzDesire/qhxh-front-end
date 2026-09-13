import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Dialog, DialogHeader, QuestionCard, Stack, Text, Thinking } from '@qhxh/ui';
import { AnswerSheet } from '../../features/ielts/components/AnswerSheet';
import { ExamSplitPane } from '../../features/ielts/components/ExamSplitPane';
import { ExamFooterNav } from '../../features/ielts/components/ExamFooterNav';
import { PracticeTopBar } from '../../features/ielts/components/PracticeTopBar';
import { ReadingQuestionGroups } from '../../features/ielts/components/ReadingQuestionGroups';
import { useSaveDraft, useSubmitPractice } from '../../features/ielts/hooks/usePracticeActions';
import { useReadingPassage } from '../../features/ielts/hooks/useSubjectContent';
import { usePracticeStore } from '../../features/ielts/stores/practiceStore';
import { PracticeLoadError } from '../../features/ielts/components/PracticeLoadError';
import { availablePartsOf, flattenPracticeAnswers } from '../../features/ielts/utils/score';
import type { ReadingPassageContent } from '@qhxh/types';

export default function ReadingPracticePage() {
  const { setId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const passage = Number(searchParams.get('passage') || 1);
  const isMock = searchParams.get('mock') === '1';

  // 拉取全部 Passage，用于底部导航显示各 Part 答题进度
  const passage1 = useReadingPassage(setId, 1);
  const passage2 = useReadingPassage(setId, 2);
  const passage3 = useReadingPassage(setId, 3);
  const passageQueries = [passage1, passage2, passage3];
  const currentQuery = passageQueries[Math.max(0, passage - 1)];
  const data: ReadingPassageContent | undefined = currentQuery?.data;
  const catalog = data ?? passage1.data ?? passage2.data ?? passage3.data;

  const submit = useSubmitPractice();
  const saveDraft = useSaveDraft();
  const { answers, setAnswer, setSession, clearSession, startAt } = usePracticeStore();
  const [currentId, setCurrentId] = useState<number | null>(null);
  const [showSubmit, setShowSubmit] = useState(false);

  useEffect(() => {
    setSession({ setId, subject: 'reading', part: passage, mockExam: isMock });
  }, [setId, passage, isMock, setSession]);

  useEffect(() => {
    if (data?.questions?.[0]) setCurrentId(data.questions[0].id);
  }, [data]);

  const remainingSeconds = useMemo(() => (data?.durationMinutes ?? 20) * 60, [data]);
  const currentQuestion = data?.questions?.find((q) => q.id === currentId) || data?.questions?.[0];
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
      answers: flattenPracticeAnswers(answers),
      durationSeconds: startAt ? Math.floor((Date.now() - startAt) / 1000) : 0,
    });
    clearSession();
  };

  const parts = availablePartsOf({
    availableParts: catalog?.availableParts,
    passage: catalog?.passage,
  });
  const questions = data?.questions ?? [];
  const questionGroups = data?.questionGroups ?? [];
  const grouped = questionGroups.length > 0;
  const passageIndex = parts.indexOf(passage);

  const selectQuestion = (id: number) => {
    setCurrentId(id);
    if (grouped) {
      document
        .getElementById(`reading-q-${id}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const isLoading = !catalog && passageQueries.some((q) => q.isLoading);
  const isError = !catalog && Boolean(currentQuery?.isError);

  if (isLoading) return <Thinking variant="page" />;
  if (isError || !catalog) {
    return (
      <PracticeLoadError
        onRetry={() => currentQuery?.refetch()}
        onBack={() => navigate('/ielts/practice?subject=reading')}
      />
    );
  }

  const partAnswered = (block?: ReadingPassageContent) =>
    block
      ? block.questions.filter((q) => {
          const v = answers[q.id] ?? answers[String(q.id)];
          return v !== undefined && v !== '';
        }).length
      : 0;

  return (
    <div className="exam-page exam-session">
      <PracticeTopBar
        title={`阅读 · 文章 ${passage}`}
        remainingSeconds={remainingSeconds}
        mockExamLabel={isMock ? '模考中 · 第 2/4 科' : undefined}
        onBack={() => navigate(`/ielts/practice/${setId}`)}
        onExit={() => navigate(`/ielts/practice/${setId}`)}
        onExpire={() => setShowSubmit(true)}
        onSubmit={() => setShowSubmit(true)}
        rightExtra={
          <button
            type="button"
            className="shell-cta shell-cta-sm shell-cta-ghost"
            onClick={() => saveDraft.mutate({ setId, subject: 'reading', part: passage, answers })}
          >
            保存进度
          </button>
        }
      />

      <ExamSplitPane
        defaultRatio={0.55}
        mobileLabels={{ left: '文章', right: '题目' }}
        left={
          data ? (
            <div>
              <h2 className="exam-reading-passage__title">{data.title}</h2>
              <div
                className="exam-reading-passage__body"
                dangerouslySetInnerHTML={{ __html: data.bodyHtml }}
              />
            </div>
          ) : (
            <Thinking variant="page" label="加载中…" />
          )
        }
        right={
          <Stack gap={3}>
            <div className="exam-panel-progress">
              已答 {answeredCount} / {questions.length} 题
            </div>
            {questions.length === 0 && <Text type="supporting">该文章暂无题目。</Text>}
            {grouped ? (
              <ReadingQuestionGroups
                groups={questionGroups}
                questions={questions}
                answers={answers}
                currentId={currentId}
                onChange={(id, value) => setAnswer(id, value)}
                onSelect={selectQuestion}
              />
            ) : currentQuestion ? (
              <QuestionCard
                question={currentQuestion}
                answer={answers[currentQuestion.id] ?? answers[String(currentQuestion.id)]}
                onChange={(value) => setAnswer(currentQuestion.id, value)}
              />
            ) : null}
            <AnswerSheet
              questions={questions}
              answers={answers}
              currentId={currentId ?? undefined}
              onSelect={selectQuestion}
            />
          </Stack>
        }
      />

      <ExamFooterNav
        items={parts.map((p) => {
          const block = passageQueries[p - 1]?.data;
          return {
            key: p,
            label: `Part ${p}`,
            active: p === passage,
            done:
              Boolean(block) &&
              partAnswered(block) === block!.questions.length &&
              block!.questions.length > 0,
            summary: block
              ? `Part ${p}: ${partAnswered(block)} of ${block.questions.length} questions`
              : `Part ${p}`,
            dots:
              p === passage
                ? questions.map((q, idx) => ({
                    key: q.id,
                    label: idx + 1,
                    answered:
                      (answers[q.id] ?? answers[String(q.id)]) !== undefined &&
                      (answers[q.id] ?? answers[String(q.id)]) !== '',
                    current: q.id === currentId,
                    onClick: () => selectQuestion(q.id),
                  }))
                : undefined,
            onClick: () => changePassage(p),
          };
        })}
        onPrev={() => changePassage(parts[Math.max(0, passageIndex - 1)] ?? passage)}
        onNext={() => changePassage(parts[Math.min(parts.length - 1, passageIndex + 1)] ?? passage)}
        canPrev={passageIndex > 0}
        canNext={passageIndex >= 0 && passageIndex < parts.length - 1}
      />

      <Dialog isOpen={showSubmit} onOpenChange={setShowSubmit}>
        <DialogHeader
          title="提交答案"
          subtitle={`提交后不可修改。已答 ${answeredCount}/${data?.questions.length ?? 0} 题，确认提交？`}
          onOpenChange={setShowSubmit}
        />
        <div className="exam-dialog-actions">
          <button
            type="button"
            className="shell-cta shell-cta-sm shell-cta-ghost"
            onClick={() => setShowSubmit(false)}
          >
            继续作答
          </button>
          <button
            type="button"
            className="shell-cta shell-cta-sm"
            onClick={handleSubmit}
            disabled={submit.isPending}
          >
            {submit.isPending ? '提交中...' : '确认提交'}
          </button>
        </div>
      </Dialog>
    </div>
  );
}
