import { useNavigate } from 'react-router-dom';
import { Button, Dialog, EmptyState, Stack, Text, Thinking } from '@qhxh/ui';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '../../features/teacher/components/PageHeader';
import {
  useTeachResourceMutations,
  useTeachResources,
} from '../../features/teacher/hooks/useTeachResources';

export default function ResourceListPage({
  kind,
  title,
  description,
  basePath,
}: {
  kind: 'lesson_plan' | 'material';
  title: string;
  description: string;
  basePath: string;
}) {
  const navigate = useNavigate();
  const list = useTeachResources(kind);
  const { remove } = useTeachResourceMutations(kind);
  const [deleting, setDeleting] = useState<number | null>(null);
  const rows = list.data || [];

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title={title}
        description={description}
        extra={
          <Button
            label="新建"
            icon={<Plus size={16} />}
            onClick={() => navigate(`${basePath}/new`)}
          />
        }
      />
      {list.isLoading ? (
        <Thinking variant="page" />
      ) : rows.length === 0 ? (
        <EmptyState title={`暂无${title}`} />
      ) : (
        <Stack gap={2}>
          {rows.map((row) => (
            <Stack
              key={row.id}
              direction="horizontal"
              justify="between"
              vAlign="center"
              padding={4}
              style={{
                border: '1px solid var(--color-border)',
                borderRadius: 12,
                background: 'var(--color-background-surface)',
              }}
            >
              <Stack gap={1}>
                <Text type="body" weight="semibold">
                  {row.title}
                </Text>
                <Text type="supporting">
                  {row.status === 'draft' ? '草稿' : '已发布'}
                  {row.subject ? ` · ${row.subject}` : ''}
                  {` · ${row.studentIds?.length || 0} 名学员`}
                  {row.files?.length ? ` · ${row.files.length} 个附件` : ''}
                </Text>
              </Stack>
              <Stack direction="horizontal" gap={2}>
                <Button
                  label="编辑"
                  size="sm"
                  variant="secondary"
                  onClick={() => navigate(`${basePath}/${row.id}/edit`)}
                />
                <Button
                  label="删除"
                  size="sm"
                  variant="secondary"
                  onClick={() => setDeleting(row.id)}
                />
              </Stack>
            </Stack>
          ))}
        </Stack>
      )}
      <Dialog isOpen={deleting != null} onOpenChange={() => setDeleting(null)} purpose="info">
        <Stack gap={4} padding={4}>
          <Text>删除后学员将无法再看到这份内容</Text>
          <Stack direction="horizontal" justify="end" gap={2}>
            <Button label="取消" variant="secondary" onClick={() => setDeleting(null)} />
            <Button
              label="删除"
              variant="primary"
              isLoading={remove.isPending}
              onClick={async () => {
                if (deleting) await remove.mutateAsync(deleting);
                setDeleting(null);
              }}
            />
          </Stack>
        </Stack>
      </Dialog>
    </Stack>
  );
}
