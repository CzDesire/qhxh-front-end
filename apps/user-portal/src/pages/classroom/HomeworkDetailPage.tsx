import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Stack, Text, TextArea, Thinking } from '@qhxh/ui';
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
    return (
      <div className="shell-empty classroom-empty">
        <div className="shell-kicker">
          <i /> 作业
        </div>
        <h2>作业不存在</h2>
        <p>可能未指派给你。</p>
      </div>
    );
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
      <button
        type="button"
        className="shell-cta shell-cta-sm shell-cta-ghost"
        onClick={() => navigate('/classroom/homework')}
        aria-label="返回"
      >
        <ArrowLeft size={16} /> 返回
      </button>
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
        <Text type="body">
          得分 {item.submission?.gradeScore ?? '—'}
          {item.submission?.gradeComment ? ` · ${item.submission.gradeComment}` : ' · 老师已批改'}
        </Text>
      ) : null}

      {submitted && !graded ? <Text type="supporting">已提交，等待老师批改</Text> : null}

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
          {msg ? (
            <Text
              type="supporting"
              style={{ color: msg === '已提交' ? 'var(--shell-ink)' : 'var(--shell-danger)' }}
            >
              {msg}
            </Text>
          ) : null}
          <button
            type="button"
            className="shell-cta"
            disabled={submit.isPending || (!content.trim() && !file)}
            onClick={() => void onSubmit()}
          >
            {submit.isPending ? '提交中…' : submitted ? '重新提交' : '提交作业'}
          </button>
        </Stack>
      ) : null}
    </Stack>
  );
}
