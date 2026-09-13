import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Stack, Text, Thinking } from '@qhxh/ui';
import { ArrowLeft } from 'lucide-react';
import { useMyTeachResource, useResourceDownload } from '../../features/classroom/hooks';

export default function ResourceDetailPage() {
  const { id } = useParams();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const resourceId = id ? Number(id) : undefined;
  const detail = useMyTeachResource(resourceId);
  const download = useResourceDownload();
  const back = pathname.includes('/lesson-plans')
    ? '/classroom/lesson-plans'
    : '/classroom/materials';

  if (detail.isLoading) return <Thinking variant="page" label="加载中…" />;
  if (!detail.data) {
    return (
      <div className="shell-empty classroom-empty">
        <div className="shell-kicker">
          <i /> 资料
        </div>
        <h2>内容不存在</h2>
        <p>可能尚未发布或未指派给你。</p>
      </div>
    );
  }

  const item = detail.data;

  return (
    <Stack gap={4}>
      <button
        type="button"
        className="shell-cta shell-cta-sm shell-cta-ghost"
        onClick={() => navigate(back)}
        aria-label="返回"
      >
        <ArrowLeft size={16} /> 返回
      </button>
      <Text type="display-2" as="h2">
        {item.title}
      </Text>
      <Text type="supporting">
        {item.teacherName || '老师'}
        {item.subject ? ` · ${item.subject}` : ''}
      </Text>
      {item.content ? (
        <Text type="body" style={{ whiteSpace: 'pre-wrap' }}>
          {item.content}
        </Text>
      ) : null}
      {(item.files || []).length ? (
        <Stack gap={2}>
          <Text type="label">附件</Text>
          {item.files.map((file) => (
            <button
              key={file.id}
              type="button"
              className="shell-cta shell-cta-sm"
              onClick={() => download.mutate({ resourceId: item.id, fileId: file.id })}
            >
              {file.originalName || '下载'}
            </button>
          ))}
        </Stack>
      ) : (
        <Text type="supporting">没有附件</Text>
      )}
    </Stack>
  );
}
