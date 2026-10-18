import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BusinessError } from '@qhxh/api';
import { Banner, Button, Card, Stack, Text } from '@qhxh/ui';
import {
  readActiveAttemptId,
  readActiveKind,
  startPreviewExam,
  type ExamPublishResult,
  type ExamPublishTarget,
} from '../../features/content/api/ieltsExamAdmin';
import { useIeltsExamPublish } from '../../features/content/hooks/useIeltsExamPublish';
import { examPublishStatusLabel } from './examLabels';

const TARGETS: { target: ExamPublishTarget; label: string }[] = [
  { target: 'draft', label: '设为草稿' },
  { target: 'ready', label: '设为可考' },
  { target: 'reviewable', label: '设为可复盘' },
  { target: 'archived', label: '下架' },
];

function speakingLabel(ready: boolean): string {
  return ready ? '口语就绪' : '口语未就绪';
}

export function ExamPublishPanel({
  setId,
  examPublishStatus,
  speakingReady,
}: {
  setId: number;
  examPublishStatus?: string | null;
  speakingReady?: boolean;
}) {
  const navigate = useNavigate();
  const { readiness, publish } = useIeltsExamPublish(setId);
  const [result, setResult] = useState<ExamPublishResult | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [conflictId, setConflictId] = useState<string | null>(null);
  const [conflictKind, setConflictKind] = useState<string | null>(null);
  const [width, setWidth] = useState(() => window.innerWidth);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const widthOk = Number.isFinite(width) && width >= 1024;
  const status = result?.examPublishStatus ?? examPublishStatus ?? 'draft';
  const speaking = result ? result.speakingReady : speakingReady === true;
  const busy = readiness.isPending || publish.isPending || starting;

  const showError = (error: unknown) => {
    if (error instanceof BusinessError) {
      if (error.code === 40901) {
        setConflictId(readActiveAttemptId(error.data));
        setConflictKind(readActiveKind(error.data));
        setNotice(error.message || '已有进行中场次');
        return;
      }
      if (error.code === 42203) {
        setNotice('请使用电脑');
        return;
      }
      setNotice(error.message);
      return;
    }
    setNotice('请求失败');
  };

  const runReadiness = () => {
    setNotice(null);
    readiness.mutate(undefined, {
      onSuccess: (next) => {
        setResult(next);
        setNotice('清单已更新，状态未改');
      },
      onError: showError,
    });
  };

  const runPublish = (target: ExamPublishTarget) => {
    setNotice(null);
    publish.mutate(target, {
      onSuccess: (next) => {
        setResult(next);
        const label = examPublishStatusLabel(next.examPublishStatus);
        setNotice(next.applied ? `已改为${label}` : `未改变状态，当前仍是${label}`);
      },
      onError: showError,
    });
  };

  const runPreview = () => {
    const viewportWidth = window.innerWidth;
    if (!Number.isFinite(viewportWidth) || viewportWidth < 1024) {
      setNotice('请使用电脑');
      return;
    }
    setNotice(null);
    setConflictId(null);
    setStarting(true);
    void startPreviewExam(setId, viewportWidth)
      .then((started) => {
        const attemptId = started?.attemptId == null ? '' : String(started.attemptId);
        if (!attemptId) {
          setNotice('试考没有返回场次');
          return;
        }
        navigate(`/content/ielts-sets/${setId}/preview/${attemptId}`);
      })
      .catch(showError)
      .finally(() => setStarting(false));
  };

  return (
    <Card padding={6}>
      <Stack gap={3}>
        <Text type="large">考试上架</Text>
        <Text type="body">
          {`状态 ${examPublishStatusLabel(status)} · ${speakingLabel(speaking)}`}
        </Text>
        <Text type="supporting">
          口语未就绪只说明口语清单。笔试能否可考看本次请求是否生效，不在页面上另判。
        </Text>
        <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
          <Button
            type="button"
            label="查看上架清单"
            variant="secondary"
            isDisabled={busy}
            onClick={runReadiness}
          />
          {TARGETS.map((item) => (
            <Button
              key={item.target}
              type="button"
              label={item.label}
              variant={item.target === 'ready' ? 'primary' : 'secondary'}
              isDisabled={busy}
              onClick={() => runPublish(item.target)}
            />
          ))}
          <Button
            type="button"
            label={widthOk ? '试考' : '请使用电脑'}
            variant="secondary"
            isDisabled={!widthOk || busy}
            onClick={runPreview}
          />
        </Stack>
        {!widthOk ? <Text type="supporting">视口宽度不足 1024，不能开始试考。</Text> : null}
        {notice ? <Banner status="info" title={notice} /> : null}
        {conflictId ? (
          <Stack direction="horizontal" gap={2} vAlign="center">
            <Text type="supporting">
              {`进行中场次 ${conflictId}${conflictKind ? `（${conflictKind}）` : ''}`}
            </Text>
            <Button
              type="button"
              size="sm"
              label="打开该场次"
              variant="secondary"
              onClick={() => navigate(`/content/ielts-sets/${setId}/preview/${conflictId}`)}
            />
          </Stack>
        ) : null}
        {result && result.failures.length > 0 ? (
          <Stack gap={1}>
            {result.failures.map((failure, index) => (
              <Text key={`${failure.code}-${failure.path}-${index}`} type="supporting">
                {failure.path ? `${failure.message}（${failure.path}）` : failure.message}
              </Text>
            ))}
          </Stack>
        ) : null}
        {result && result.failures.length === 0 ? (
          <Text type="supporting">清单里没有失败项。</Text>
        ) : null}
      </Stack>
    </Card>
  );
}
