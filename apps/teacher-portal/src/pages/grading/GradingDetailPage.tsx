import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  Dialog,
  NumberInput,
  Stack,
  Text,
  Thinking,
} from '@qhxh/ui';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { CommentEditor } from '../../features/teacher/components/CommentEditor';
import {
  useGradingDetail,
  useSubmitGrade,
} from '../../features/teacher/hooks/useGrading';
import { formatDateTime } from '../../features/teacher/utils/format';

const QUICK_COMMENTS = ['优秀', '思路清晰', '需加强语法', '注意拼写', '结构完整', '论点可加强'];

export default function GradingDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const submissionId = Number(id);
  const { data, isLoading, isError, refetch } = useGradingDetail(submissionId);
  const gradeMutation = useSubmitGrade();

  const [score, setScore] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [dirty, setDirty] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [descOpen, setDescOpen] = useState(true);

  useEffect(() => {
    if (data) {
      setScore(data.score ?? null);
      setComment(data.comment || '');
      setDirty(false);
    }
  }, [data]);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        handleSaveDraft();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [score, comment, submissionId]);

  if (isLoading) return <Thinking variant="page" />;
  if (isError || !data) {
    return (
      <Stack gap={4}>
        <Text type="display-2">内容不存在</Text>
        <Button label="返回列表" onClick={() => navigate('/grading')} />
        <Button label="重试" variant="secondary" onClick={() => refetch()} />
      </Stack>
    );
  }

  const isGraded = data.status === 'graded';

  const handleSaveDraft = async () => {
    if (score == null) return;
    await gradeMutation.mutateAsync({
      id: submissionId,
      payload: {
        score,
        maxScore: data.maxScore ?? 100,
        comment,
        status: 'draft',
      },
    });
    setDirty(false);
  };

  const handleComplete = async () => {
    if (score == null) return;
    await gradeMutation.mutateAsync({
      id: submissionId,
      payload: {
        score,
        maxScore: data.maxScore ?? 100,
        comment,
        status: 'graded',
      },
    });
    setDirty(false);
    setConfirmOpen(false);
    if (data.siblings?.nextId) {
      navigate(`/grading/${data.siblings.nextId}`);
    } else {
      navigate('/grading');
    }
  };

  const goSibling = (target?: number | null) => {
    if (!target) return;
    if (dirty && !window.confirm('有未保存的修改，确认离开？')) return;
    navigate(`/grading/${target}`);
  };

  return (
    <Stack gap={4} padding={0}>
      <Stack direction="horizontal" gap={3} vAlign="center" justify="between" wrap="wrap">
        <Stack direction="horizontal" gap={3} vAlign="center">
          <Button
            label="返回"
            icon={<ArrowLeft size={16} />}
            variant="secondary"
            size="sm"
            isIconOnly
            onClick={() => {
              if (dirty && !window.confirm('有未保存的修改，确认离开？')) return;
              navigate('/grading');
            }}
          />
          <Stack gap={0.5}>
            <Text type="display-2" as="h1">
              {data.homeworkTitle || '批改详情'}
            </Text>
            <Text type="supporting">
              {data.studentName}
              {data.isLate ? ' · 迟交' : ''}
            </Text>
          </Stack>
        </Stack>
        <Stack direction="horizontal" gap={2}>
          <Button
            label="上一条"
            icon={<ChevronLeft size={16} />}
            variant="secondary"
            size="sm"
            isDisabled={!data.siblings?.prevId}
            onClick={() => goSibling(data.siblings?.prevId)}
          />
          <Button
            label="下一条"
            endContent={<ChevronRight size={16} />}
            variant="secondary"
            size="sm"
            isDisabled={!data.siblings?.nextId}
            onClick={() => goSibling(data.siblings?.nextId)}
          />
          <Button
            label="保存草稿"
            variant="secondary"
            size="sm"
            isDisabled={score == null || gradeMutation.isPending}
            isLoading={gradeMutation.isPending}
            onClick={handleSaveDraft}
          />
          <Button
            label={isGraded ? '更新批改' : '完成批改'}
            size="sm"
            isDisabled={score == null || gradeMutation.isPending}
            onClick={() => setConfirmOpen(true)}
          />
        </Stack>
      </Stack>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 3fr) minmax(280px, 2fr)',
          gap: 'var(--spacing-6)',
        }}
      >
        <Stack gap={4}>
          <Card padding={4}>
            <Stack gap={3}>
              <Stack direction="horizontal" gap={2} vAlign="center">
                <Text type="large" as="h2">
                  {data.studentName}
                </Text>
                {data.isLate ? <Badge label="迟交" variant="error" /> : null}
                {isGraded ? <Badge label="已批改" variant="success" /> : <Badge label="待批改" variant="warning" />}
              </Stack>
              <Text type="supporting" color="secondary">
                提交时间：{formatDateTime(data.submittedAt)}
              </Text>
            </Stack>
          </Card>

          <Card padding={4}>
            <Stack gap={2}>
              <Stack direction="horizontal" justify="between" vAlign="center">
                <Text type="large" as="h2">
                  作业要求
                </Text>
                <Button
                  label={descOpen ? '收起' : '展开'}
                  size="sm"
                  variant="ghost"
                  onClick={() => setDescOpen((v) => !v)}
                />
              </Stack>
              {descOpen ? (
                <Text type="body" style={{ whiteSpace: 'pre-wrap' }}>
                  {data.homeworkDescription || '（无说明）'}
                </Text>
              ) : null}
            </Stack>
          </Card>

          <Card padding={4}>
            <Stack gap={3}>
              <Text type="large" as="h2">
                提交正文
              </Text>
              {data.content ? (
                <Text type="body" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>
                  {data.content}
                </Text>
              ) : (
                <Text type="supporting" color="secondary">
                  学生未填写文字内容
                </Text>
              )}
              {(data.attachmentUrls || []).length > 0 ? (
                <Stack gap={1}>
                  <Text type="label">附件</Text>
                  {data.attachmentUrls!.map((url) => (
                    <a
                      key={url}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: 'var(--color-blue-700, #006bff)' }}
                    >
                      {url}
                    </a>
                  ))}
                </Stack>
              ) : null}
            </Stack>
          </Card>
        </Stack>

        <Card padding={4} style={{ alignSelf: 'start', position: 'sticky', top: 16 }}>
          <Stack gap={4}>
            <Text type="large" as="h2">
              评分
            </Text>
            <NumberInput
              label="总分 (0–100)"
              value={score}
              onChange={(v) => {
                setScore(v);
                setDirty(true);
              }}
              placeholder="输入分数"
              isRequired
            />

            <Stack gap={2}>
              <Text type="label">快捷评语</Text>
              <Stack direction="horizontal" gap={2} wrap="wrap">
                {QUICK_COMMENTS.map((text) => (
                  <Button
                    key={text}
                    type="button"
                    label={text}
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setComment((prev) => (prev ? `${prev}，${text}` : text));
                      setDirty(true);
                    }}
                  />
                ))}
              </Stack>
            </Stack>

            <CommentEditor
              label="评语"
              value={comment}
              onChange={(v) => {
                setComment(v);
                setDirty(true);
              }}
            />

            <Stack direction="horizontal" gap={2} justify="end">
              <Button
                label="保存草稿"
                variant="secondary"
                isDisabled={score == null || gradeMutation.isPending}
                onClick={handleSaveDraft}
              />
              <Button
                label={isGraded ? '更新批改' : '完成批改'}
                isDisabled={score == null || gradeMutation.isPending}
                onClick={() => setConfirmOpen(true)}
              />
            </Stack>
          </Stack>
        </Card>
      </div>

      <Dialog isOpen={confirmOpen} onOpenChange={setConfirmOpen} purpose="info">
        <Stack gap={4} padding={4}>
          <Stack gap={1}>
            <Text type="large">确认完成批改？</Text>
            <Text type="supporting">
              分数 {score}，完成后将通知学生（由后端处理）。
            </Text>
          </Stack>
          <Stack direction="horizontal" gap={2} justify="end">
            <Button label="取消" variant="secondary" onClick={() => setConfirmOpen(false)} />
            <Button
              label="确认"
              isLoading={gradeMutation.isPending}
              onClick={handleComplete}
            />
          </Stack>
        </Stack>
      </Dialog>
    </Stack>
  );
}
