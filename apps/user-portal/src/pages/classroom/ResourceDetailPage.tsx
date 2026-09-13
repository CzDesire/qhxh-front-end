import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Button, EmptyState, Stack, Text, Thinking } from '@qhxh/ui';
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
    return <EmptyState title="内容不存在" description="可能尚未发布或未指派给你" />;
  }

  const item = detail.data;

  return (
    <Stack gap={4}>
      <Button
        label="返回"
        icon={<ArrowLeft size={16} />}
        variant="secondary"
        size="sm"
        isIconOnly
        onClick={() => navigate(back)}
      />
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
            <Button
              key={file.id}
              label={file.originalName || '下载'}
              variant="secondary"
              size="sm"
              onClick={() => download.mutate({ resourceId: item.id, fileId: file.id })}
            />
          ))}
        </Stack>
      ) : (
        <Text type="supporting">没有附件</Text>
      )}
    </Stack>
  );
}
