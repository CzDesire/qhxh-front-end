import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  Dialog,
  NumberInput,
  Selector,
  Stack,
  Text,
  TextArea,
  TextInput,
} from '@qhxh/ui';
import { Search } from 'lucide-react';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';
import { PageHeader } from '../../features/content/components/PageHeader';

export type AdminAiTopicRow = {
  id: number;
  title: string;
  prompt?: string;
  subject?: string;
  difficulty?: number;
  description?: string;
  icon?: string;
  sortOrder?: number;
  status?: string;
};

const SUBJECTS = ['listening', 'reading', 'writing', 'speaking'] as const;

const emptyForm: Partial<AdminAiTopicRow> = {
  title: '',
  prompt: '',
  subject: 'speaking',
  difficulty: 3,
  description: '',
  status: '0',
  sortOrder: 0,
};

export default function AiTopicListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const { list, remove, create, update } = useContentCrud<AdminAiTopicRow>('ai-topics');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Partial<AdminAiTopicRow> | null>(null);

  const filtered = (list.data || []).filter((item) =>
    (item.title || '').toLowerCase().includes(search.toLowerCase()),
  );

  const openCreate = () => {
    setEditing({ ...emptyForm });
    setDialogOpen(true);
  };

  const openEdit = (row: AdminAiTopicRow) => {
    setEditing({ ...row });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!editing?.title) return;
    const payload: Partial<AdminAiTopicRow> = {
      title: editing.title,
      prompt: editing.prompt || '',
      subject: editing.subject || 'speaking',
      difficulty: editing.difficulty ?? 3,
      description: editing.description || '',
      status: editing.status ?? '0',
      sortOrder: editing.sortOrder ?? 0,
      icon: editing.icon || undefined,
    };
    if (editing.id) {
      await update.mutateAsync({ id: editing.id, payload });
    } else {
      await create.mutateAsync(payload);
    }
    setDialogOpen(false);
    setEditing(null);
  };

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="AI 话题管理"
        description="AI 智能练习话题库，供给用户端 /ielts/ai-practice"
        createLabel="新建话题"
        onCreate={openCreate}
        extra={
          <Button
            label="全局 AI 开关"
            variant="secondary"
            size="sm"
            onClick={() => navigate('/system/global-params')}
          />
        }
      />

      <TextInput
        label="搜索"
        isLabelHidden
        placeholder="搜索话题"
        value={search}
        onChange={setSearch}
        startIcon={<Search size={16} />}
        style={{ maxWidth: 384 }}
      />

      <CrudTable
        loading={list.isLoading}
        data={filtered}
        onEdit={openEdit}
        onDelete={(id) => remove.mutateAsync(id)}
        columns={[
          { key: 'title', header: '标题', render: (row) => row.title },
          { key: 'subject', header: '科目', render: (row) => row.subject || '-' },
          { key: 'diff', header: '难度', render: (row) => row.difficulty ?? '-' },
          { key: 'desc', header: '描述', render: (row) => row.description || '-' },
          {
            key: 'enabled',
            header: '状态',
            render: (row) => (
              <Badge
                label={row.status === '1' ? '停用' : '启用'}
                variant={row.status === '1' ? 'neutral' : 'success'}
              />
            ),
          },
        ]}
      />

      <Dialog isOpen={dialogOpen} onOpenChange={setDialogOpen}>
        <Card padding={5} style={{ minWidth: 420, maxWidth: 560 }}>
          <Stack gap={3}>
            <Text type="large">{editing?.id ? '编辑话题' : '新建话题'}</Text>
            <TextInput
              label="标题"
              value={editing?.title || ''}
              onChange={(v) => setEditing((p) => ({ ...p, title: v }))}
              isRequired
            />
            <Selector
              label="科目"
              options={[...SUBJECTS]}
              value={editing?.subject || 'speaking'}
              onChange={(v) => setEditing((p) => ({ ...p, subject: v }))}
            />
            <NumberInput
              label="难度 1-5"
              value={editing?.difficulty ?? null}
              onChange={(v) => setEditing((p) => ({ ...p, difficulty: v ?? 3 }))}
            />
            <TextArea
              label="系统 Prompt"
              value={editing?.prompt || ''}
              onChange={(v) => setEditing((p) => ({ ...p, prompt: v }))}
              rows={4}
            />
            <TextArea
              label="描述"
              value={editing?.description || ''}
              onChange={(v) => setEditing((p) => ({ ...p, description: v }))}
              rows={2}
            />
            <Selector
              label="状态"
              options={['0', '1']}
              value={editing?.status || '0'}
              onChange={(v) => setEditing((p) => ({ ...p, status: v }))}
            />
            <Stack direction="horizontal" gap={2} justify="end">
              <Button
                label="取消"
                variant="secondary"
                onClick={() => {
                  setDialogOpen(false);
                  setEditing(null);
                }}
              />
              <Button
                label={create.isPending || update.isPending ? '保存中…' : '保存'}
                variant="primary"
                isLoading={create.isPending || update.isPending}
                onClick={handleSave}
              />
            </Stack>
          </Stack>
        </Card>
      </Dialog>
    </Stack>
  );
}
