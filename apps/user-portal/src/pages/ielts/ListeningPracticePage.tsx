import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AudioPlayer,
  Card,
  Dialog,
  DialogHeader,
  QuestionCard,
  Stack,
  Text,
  Thinking,
} from '@qhxh/ui';
import { AnswerSheet } from '../../features/ielts/components/AnswerSheet';
import { ListeningPaper } from '../../features/ielts/components/ListeningPaper';
import { ExamSplitPane } from '../../features/ielts/components/ExamSplitPane';
import { ExamFooterNav } from '../../features/ielts/components/ExamFooterNav';
import { PracticeTopBar } from '../../features/ielts/components/PracticeTopBar';
import { useSaveDraft, useSubmitPractice } from '../../features/ielts/hooks/usePracticeActions';
import { useListeningPart } from '../../features/ielts/hooks/useSubjectContent';
import { usePracticeStore } from '../../features/ielts/stores/practiceStore';
import { PracticeLoadError } from '../../features/ielts/components/PracticeLoadError';
import { lockAudioTrack } from '../../features/ielts/utils/audio';
import { availablePartsOf, flattenPracticeAnswers } from '../../features/ielts/utils/score';
import type { ListeningPartContent } from '@qhxh/types';
import type { QuestionDto } from '@qhxh/types';

const DRAFT_KEY = (setId: string) => `ielts_draft_${setId}_listening`;

function isFill(q: QuestionDto) {
  return q.type === 'fill_blank';
}

export default function ListeningPracticePage() {
  const { setId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const part = Number(searchParams.get('part') || 1);
  const isMock = searchParams.get('mock') === '1';

  const part1 = useListeningPart(setId, 1);
  const part2 = useListeningPart(setId, 2);
  const part3 = useListeningPart(setId, 3);
  const part4 = useListeningPart(setId, 4);
  const partQueries = [part1, part2, part3, part4];
  const currentQuery = partQueries[Math.max(0, part - 1)];
  const data: ListeningPartContent | undefined = currentQuery?.data;
  const catalog = data ?? part1.data ?? part2.data ?? part3.data ?? part4.data;

  const submit = useSubmitPractice();
  const saveDraft = useSaveDraft();
  const { answers, setAnswer, setAnswers, setSession, clearSession, startAt } = usePracticeStore();

  const [showSubmit, setShowSubmit] = useState(false);
  const [showExit, setShowExit] = useState(false);
  const [paused, setPaused] = useState(false);
  const [saved, setSaved] = useState(true);
  const [audioTipDismissed, setAudioTipDismissed] = useState(
    () => sessionStorage.getItem('ielts_audio_tip') === '1',
  );
  const audioTrackRef = useRef<ReturnType<typeof lockAudioTrack>>(null);
  const audioSetIdRef = useRef(setId);
  if (audioSetIdRef.current !== setId) {
    audioSetIdRef.current = setId;
    audioTrackRef.current = null;
  }

  useEffect(() => {
    setSession({ setId, subject: 'listening', part, mockExam: isMock });
  }, [setId, part, isMock, setSession]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY(setId));
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, unknown>;
        setAnswers({ ...parsed, ...usePracticeStore.getState().answers });
      }
    } catch {
      /* ignore */
    }
    // only hydrate when switching set
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setId, setAnswers]);

  useEffect(() => {
    setSaved(false);
    const timer = window.setTimeout(() => {
      localStorage.setItem(DRAFT_KEY(setId), JSON.stringify(answers));
      setSaved(true);
    }, 500);
    return () => window.clearTimeout(timer);
  }, [answers, setId]);

  const allQuestions = useMemo(
    () => partQueries.flatMap((q) => q.data?.questions ?? []),
    [part1.data, part2.data, part3.data, part4.data],
  );

  const remainingSeconds = useMemo(() => {
    const block = catalog;
    if (!block) return 40 * 60;
    return (Number(block.durationSeconds) || 1800) + (Number(block.transferMinutes) || 0) * 60;
  }, [catalog]);

  const questions = data?.questions ?? [];
  const answeredCount = allQuestions.filter((q) => {
    const v = answers[q.id] ?? answers[String(q.id)];
    return v !== undefined && v !== '';
  }).length;

  const handleSave = async () => {
    await saveDraft.mutateAsync({
      setId,
      subject: 'listening',
      part,
      answers,
    });
  };

  const handleSubmit = async () => {
    const durationSeconds = startAt ? Math.floor((Date.now() - startAt) / 1000) : 0;
    await submit.mutateAsync({
      setId,
      subject: 'listening',
      part,
      answers: flattenPracticeAnswers(answers),
      durationSeconds,
      finish: true,
    });
    clearSession();
    localStorage.removeItem(DRAFT_KEY(setId));
  };

  const changePart = (next: number) => {
    const params = new URLSearchParams(searchParams);
    params.set('part', String(next));
    setSearchParams(params);
  };

  const onExpire = useCallback(() => setShowSubmit(true), []);

  const parts = availablePartsOf(catalog);
  const isInitialLoading = !catalog && partQueries.some((q) => q.isLoading);
  const currentPartLoading = !data && Boolean(currentQuery?.isLoading || currentQuery?.isFetching);
  const isError = !catalog && Boolean(currentQuery?.isError);
  const lastPart = parts.length ? parts[parts.length - 1] : 4;
  const partIndex = parts.indexOf(part);
  const hasPaper = Boolean(data?.bodyHtml);
  const extraQuestions = hasPaper ? questions.filter((q) => !isFill(q)) : questions;
  const incomingAudio =
    (data?.audioUrl ? data : null) ??
    [part1.data, part2.data, part3.data, part4.data].find((block) => block?.audioUrl);
  audioTrackRef.current = lockAudioTrack(
    audioTrackRef.current,
    incomingAudio?.audioUrl,
    incomingAudio?.audioUrlFallback,
  );
  const audioTrack = audioTrackRef.current;

  if (isInitialLoading) return <Thinking variant="page" label="加载中…" />;
  if (isError || !catalog) {
    return (
      <PracticeLoadError
        onRetry={() => currentQuery?.refetch()}
        onBack={() => navigate('/ielts/practice?subject=listening')}
      />
    );
  }

  const partAnswered = (block?: ListeningPartContent) =>
    block
      ? block.questions.filter((q) => {
          const v = answers[q.id] ?? answers[String(q.id)];
          return v !== undefined && v !== '';
        }).length
      : 0;

  return (
    <div className="exam-page exam-session">
      <PracticeTopBar
        title={`听力 · 第 ${part} 部分`}
        remainingSeconds={remainingSeconds}
        paused={paused}
        mockExamLabel={isMock ? '模考中 · 第 1/4 科' : undefined}
        saved={saved}
        onBack={() => setShowExit(true)}
        onExit={() => setShowExit(true)}
        onExpire={onExpire}
        onSubmit={part === lastPart ? () => setShowSubmit(true) : undefined}
        submitLabel="Submit"
        rightExtra={
          <>
            <button
              type="button"
              className="shell-cta shell-cta-sm shell-cta-ghost"
              onClick={() => setPaused((p) => !p)}
              disabled={isMock}
            >
              {paused ? '继续' : '暂停'}
            </button>
            {part !== lastPart && (
              <button
                type="button"
                className="shell-cta shell-cta-sm shell-cta-ghost"
                onClick={async () => {
                  await handleSave();
                  const next = parts[Math.min(parts.length - 1, parts.indexOf(part) + 1)] ?? part;
                  changePart(next);
                }}
              >
                保存并下一 Part
              </button>
            )}
          </>
        }
      />

      <ExamSplitPane
        defaultRatio={0.38}
        minRatio={0.25}
        maxRatio={0.6}
        mobileLabels={{ left: '音频', right: '题目' }}
        left={
          <Stack gap={3}>
            {audioTrack?.src ? (
              <AudioPlayer
                src={audioTrack.src}
                fallbackSrc={audioTrack.fallbackSrc}
                paused={paused}
                ratesEnabled={!isMock}
              />
            ) : (
              <Card padding={3}>
                <Text type="supporting">音频加载失败，请刷新后重试。题目仍可作答。</Text>
              </Card>
            )}
            {!audioTipDismissed && (
              <Card padding={3}>
                <Stack gap={2}>
                  <Text type="supporting">
                    练习模式可暂停、倍速和回听。模考模式按考试规则播放。
                  </Text>
                  <button
                    type="button"
                    className="shell-cta shell-cta-sm shell-cta-ghost"
                    onClick={() => {
                      sessionStorage.setItem('ielts_audio_tip', '1');
                      setAudioTipDismissed(true);
                    }}
                  >
                    知道了
                  </button>
                </Stack>
              </Card>
            )}
          </Stack>
        }
        right={
          <Stack gap={4}>
            <div className="exam-panel-progress">
              已答 {answeredCount} / {allQuestions.length || questions.length} 题
            </div>
            {currentPartLoading ? (
              <Thinking variant="page" label="加载中…" />
            ) : !data ? (
              <PracticeLoadError
                title="该部分加载失败"
                onRetry={() => currentQuery?.refetch()}
                onBack={() => navigate('/ielts/practice?subject=listening')}
              />
            ) : (
              <>
                {data.instruction && !hasPaper ? (
                  <Text type="supporting">{data.instruction}</Text>
                ) : null}
                {questions.length === 0 && (
                  <Text type="supporting">该部分暂无题目，请切换其他 Part 或返回题库。</Text>
                )}
                {hasPaper && (
                  <ListeningPaper
                    instruction={data.instruction}
                    bodyHtml={data.bodyHtml}
                    images={data.images}
                    questions={questions}
                    answers={answers}
                    onChange={setAnswer}
                  />
                )}
                {extraQuestions.map((q) => (
                  <Stack key={q.id} gap={2}>
                    <Text type="label" color="secondary">
                      Q{q.qNo ?? q.sortOrder ?? q.id}
                    </Text>
                    <QuestionCard
                      question={q}
                      answer={answers[q.id] ?? answers[String(q.id)]}
                      onChange={(value) => setAnswer(q.id, value)}
                    />
                  </Stack>
                ))}
              </>
            )}
            <AnswerSheet
              questions={allQuestions.length ? allQuestions : questions}
              answers={answers}
              onSelect={(id) => {
                const idx = allQuestions.findIndex((q) => q.id === id);
                if (idx < 0) return;
                const targetPart =
                  [part1.data, part2.data, part3.data, part4.data].findIndex((block) =>
                    block?.questions?.some((q) => q.id === id),
                  ) + 1;
                if (targetPart >= 1 && targetPart !== part) changePart(targetPart);
              }}
            />
          </Stack>
        }
      />

      <ExamFooterNav
        items={parts.map((p) => {
          const block = partQueries[p - 1]?.data;
          return {
            key: p,
            label: `Part ${p}`,
            active: p === part,
            done:
              Boolean(block) &&
              block!.questions.length > 0 &&
              partAnswered(block) === block!.questions.length,
            summary: block
              ? `Part ${p}: ${partAnswered(block)} of ${block.questions.length} questions`
              : `Part ${p}`,
            dots:
              p === part
                ? questions.map((q, idx) => ({
                    key: q.id,
                    label: q.qNo ?? idx + 1,
                    answered:
                      (answers[q.id] ?? answers[String(q.id)]) !== undefined &&
                      (answers[q.id] ?? answers[String(q.id)]) !== '',
                  }))
                : undefined,
            onClick: () => changePart(p),
          };
        })}
        onPrev={() => changePart(parts[Math.max(0, partIndex - 1)] ?? part)}
        onNext={() => changePart(parts[Math.min(parts.length - 1, partIndex + 1)] ?? part)}
        canPrev={partIndex > 0}
        canNext={partIndex >= 0 && partIndex < parts.length - 1}
      />

      <Dialog isOpen={showSubmit} onOpenChange={setShowSubmit}>
        <DialogHeader
          title="提交整卷"
          subtitle={`提交后不可修改。已答 ${answeredCount}/${allQuestions.length || questions.length} 题，确认提交？`}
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

      <Dialog isOpen={showExit} onOpenChange={setShowExit}>
        <DialogHeader
          title="退出练习"
          subtitle="退出将保存当前进度，是否继续？"
          onOpenChange={setShowExit}
        />
        <div className="exam-dialog-actions">
          <button
            type="button"
            className="shell-cta shell-cta-sm shell-cta-ghost"
            onClick={() => setShowExit(false)}
          >
            取消
          </button>
          <button
            type="button"
            className="shell-cta shell-cta-sm"
            onClick={async () => {
              await handleSave();
              navigate(`/ielts/practice/${setId}`);
            }}
          >
            保存并退出
          </button>
        </div>
      </Dialog>
    </div>
  );
}
