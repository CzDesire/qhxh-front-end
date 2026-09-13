import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Banner, Button, EmptyState, Stack, Text, TextArea, Thinking } from '@qhxh/ui';
import { ArrowLeft } from 'lucide-react';
import { useHomeworkSubmit, useMyHomework } from '../../features/classroom/hooks';

export default function ClassroomHomeworkDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const homeworkId = id ? Number(id) : undefined;
  const detail = useMyHomework(homeworkId);
  const submit = useHomeworkSubmit(homeworkId || 0);
  const [content, setContent] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  if (detail.isLoading) return <Thinking variant="page" label="加载中…" />;
  if (!detail.data) {
    return <EmptyState title="作业不存在" description="可能未指派给你" />;
  }

  const item = detail.data;
  const graded = item.submission?.status === 'graded';
  const submitted = Boolean(item.submission);

  const onSubmit = async () => {
    setMsg(null);
    try {
      await submit.mutateAsync({ content, file });
      setMsg('已提交');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : '提交失败');
    }
  };

  return (
    <Stack gap={4}>
      <Button
        label="返回"
        icon={<ArrowLeft size={16} />}
        variant="secondary"
        size="sm"
        isIconOnly
        onClick={() => navigate('/classroom/homework')}
      />
      <Text type="display-2" as="h2">
        {item.title}
      </Text>
      <Text type="supporting">
        {item.teacherName || '老师'}
        {item.dueAt ? ` · 截止 ${item.dueAt.replace('T', ' ').slice(0, 16)}` : ''}
      </Text>
      {item.content ? (
        <Text type="body" style={{ whiteSpace: 'pre-wrap' }}>
          {item.content}
        </Text>
      ) : null}

      {graded ? (
        <Banner
          status="success"
          title={`得分 ${item.submission?.gradeScore ?? '—'}`}
          description={item.submission?.gradeComment || '老师已批改'}
        />
      ) : null}

      {submitted && !graded ? <Banner status="info" title="已提交，等待老师批改" /> : null}

      {!graded ? (
        <Stack gap={3}>
          <TextArea
            label="作答说明"
            value={content}
            onChange={setContent}
            rows={5}
            placeholder="可填写文字说明"
          />
          <input
            type="file"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp,.zip"
          />
          {msg ? <Text type="supporting">{msg}</Text> : null}
          <Button
            label={submit.isPending ? '提交中…' : submitted ? '重新提交' : '提交作业'}
            variant="primary"
            isDisabled={submit.isPending || (!content.trim() && !file)}
            isLoading={submit.isPending}
            onClick={() => void onSubmit()}
          />
        </Stack>
      ) : null}
    </Stack>
  );
}
