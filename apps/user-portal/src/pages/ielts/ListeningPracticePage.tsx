import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AudioPlayer,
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
import { useListeningPart } from '../../features/ielts/hooks/useSubjectContent';
import { usePracticeStore } from '../../features/ielts/stores/practiceStore';

const DRAFT_KEY = (setId: string) => `ielts_draft_${setId}_listening`;

export default function ListeningPracticePage() {
  const { setId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const part = Number(searchParams.get('part') || 1);
  const isMock = searchParams.get('mock') === '1';

  const { data, isLoading } = useListeningPart(setId, part);
  const submit = useSubmitPractice();
  const saveDraft = useSaveDraft();
  const { answers, setAnswer, setAnswers, setSession, clearSession, startAt } = usePracticeStore();

  const [currentId, setCurrentId] = useState<number | null>(null);
  const [showSubmit, setShowSubmit] = useState(false);
  const [showExit, setShowExit] = useState(false);
  const [paused, setPaused] = useState(false);
  const [audioTipDismissed, setAudioTipDismissed] = useState(
    () => sessionStorage.getItem('ielts_audio_tip') === '1',
  );

  useEffect(() => {
    setSession({ setId, subject: 'listening', part, mockExam: isMock });
    try {
      const raw = localStorage.getItem(DRAFT_KEY(setId));
      if (raw) setAnswers(JSON.parse(raw));
    } catch {
      /* ignore */
    }
  }, [setId, part, isMock, setSession, setAnswers]);

  useEffect(() => {
    if (data?.questions?.[0]) setCurrentId(data.questions[0].id);
  }, [data]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      localStorage.setItem(DRAFT_KEY(setId), JSON.stringify(answers));
    }, 500);
    return () => window.clearTimeout(timer);
  }, [answers, setId]);

  const remainingSeconds = useMemo(() => {
    if (!data) return 40 * 60;
    return data.durationSeconds + data.transferMinutes * 60;
  }, [data]);

  const currentQuestion =
    data?.questions.find((q) => q.id === currentId) || data?.questions[0];

  const answeredCount = data
    ? data.questions.filter((q) => {
        const v = answers[q.id] ?? answers[String(q.id)];
        return v !== undefined && v !== '';
      }).length
    : 0;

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
      answers,
      durationSeconds,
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

  if (isLoading || !data) return <Thinking variant="page" />;

  return (
    <div style={{ minHeight: 'calc(100vh - 64px)', display: 'flex', flexDirection: 'column' }}>
      <PracticeTopBar
        title={`听力 · 第 ${part} 部分`}
        remainingSeconds={remainingSeconds}
        paused={paused}
        mockExamLabel={isMock ? '模考中 · 第 1/4 科' : undefined}
        onBack={() => setShowExit(true)}
        onExit={() => setShowExit(true)}
        onExpire={onExpire}
        rightExtra={
          <Button
            size="sm"
            variant="secondary"
            label={paused ? '继续' : '暂停'}
            onClick={() => setPaused((p) => !p)}
            isDisabled={isMock}
          />
        }
      />

      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: 'minmax(280px, 320px) 1fr',
          gap: 'var(--spacing-4)',
          padding: 'var(--spacing-4)',
        }}
        className="ielts-listening-layout"
      >
        <Stack gap={3}>
          <AudioPlayer src={data.audioUrl} fallbackSrc={data.audioUrlFallback} />
          <PartTabs
            labels={['第 1 部分', '第 2 部分', '第 3 部分', '第 4 部分']}
            value={part}
            onChange={changePart}
          />
          {!audioTipDismissed && (
            <Card padding={3}>
              <Stack gap={2}>
                <Text type="supporting">音频仅播放一次，请仔细听题</Text>
                <Button
                  size="sm"
                  variant="ghost"
                  label="知道了"
                  onClick={() => {
                    sessionStorage.setItem('ielts_audio_tip', '1');
                    setAudioTipDismissed(true);
                  }}
                />
              </Stack>
            </Card>
          )}
        </Stack>

        <Stack gap={4}>
          <ProgressBar
            value={answeredCount}
            max={data.questions.length}
            showLabel
          />
          {currentQuestion && (
            <Stack gap={2}>
              <Text type="label" color="secondary">
                Q{data.questions.findIndex((q) => q.id === currentQuestion.id) + 1}
              </Text>
              <QuestionCard
                question={currentQuestion}
                answer={answers[currentQuestion.id] ?? answers[String(currentQuestion.id)]}
                onChange={(value) => setAnswer(currentQuestion.id, value)}
              />
            </Stack>
          )}
          <Stack direction="horizontal" gap={2} hAlign="between">
            <Button
              variant="secondary"
              label="上一题"
              isDisabled={!currentQuestion || data.questions[0]?.id === currentQuestion.id}
              onClick={() => {
                const idx = data.questions.findIndex((q) => q.id === currentQuestion?.id);
                if (idx > 0) setCurrentId(data.questions[idx - 1].id);
              }}
            />
            <Button
              variant="secondary"
              label="下一题"
              isDisabled={
                !currentQuestion ||
                data.questions[data.questions.length - 1]?.id === currentQuestion.id
              }
              onClick={() => {
                const idx = data.questions.findIndex((q) => q.id === currentQuestion?.id);
                if (idx < data.questions.length - 1) setCurrentId(data.questions[idx + 1].id);
              }}
            />
          </Stack>
          <AnswerSheet
            questions={data.questions}
            answers={answers}
            currentId={currentId ?? undefined}
            onSelect={setCurrentId}
          />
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
        <Stack direction="horizontal" gap={2} hAlign="between" vAlign="center">
          <Stack direction="horizontal" gap={2}>
            <Button
              variant="ghost"
              label="上一 Part"
              isDisabled={part <= 1}
              onClick={() => changePart(part - 1)}
            />
            <Button
              variant="secondary"
              label="下一 Part"
              isDisabled={part >= 4}
              onClick={() => changePart(part + 1)}
            />
          </Stack>
          <Stack direction="horizontal" gap={2}>
            <Button
              variant="ghost"
              label={saveDraft.isPending ? '保存中...' : '保存进度'}
              onClick={handleSave}
              isDisabled={saveDraft.isPending}
            />
            <Button
              variant="primary"
              label="提交答案"
              onClick={() => setShowSubmit(true)}
            />
          </Stack>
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
              isDisabled={submit.isPending}
              isLoading={submit.isPending}
            />
          </Stack>
        </div>
      </Dialog>

      <Dialog isOpen={showExit} onOpenChange={setShowExit}>
        <DialogHeader
          title="退出练习"
          subtitle="退出将保存当前进度，是否继续？"
          onOpenChange={setShowExit}
        />
        <div style={{ padding: 'var(--spacing-4)' }}>
          <Stack direction="horizontal" gap={2} hAlign="end">
            <Button variant="ghost" label="取消" onClick={() => setShowExit(false)} />
            <Button
              variant="primary"
              label="保存并退出"
              onClick={async () => {
                await handleSave();
                navigate(`/ielts/practice/${setId}`);
              }}
            />
          </Stack>
        </div>
      </Dialog>

      <style>{`
        @media (max-width: 768px) {
          .ielts-listening-layout {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
