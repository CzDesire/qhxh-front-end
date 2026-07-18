import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Button, Stack, TextInput } from '@qhxh/ui';
import { Search } from 'lucide-react';
import type { AiTopicDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';
import { PageHeader } from '../../features/content/components/PageHeader';

export default function AiTopicListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const { list, remove, create } = useContentCrud<AiTopicDto>('ai-topics');

  const filtered = (list.data || []).filter((item) =>
    item.title.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="AI 话题管理"
        description="P2：AI 练习话题库；总开关见「全局参数 system.allow_ai_practice」"
        createLabel="快速新建"
        onCreate={async () => {
          await create.mutateAsync({
            title: '新话题',
            subject: 'speaking',
            difficulty: 2,
            description: '',
            isEnabled: true,
          });
        }}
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
        onDelete={(id) => remove.mutateAsync(id)}
        columns={[
          { key: 'title', header: '标题', render: (row) => row.title },
          { key: 'subject', header: '科目', render: (row) => row.subject },
          { key: 'diff', header: '难度', render: (row) => row.difficulty },
          { key: 'desc', header: '描述', render: (row) => row.description || '-' },
          {
            key: 'enabled',
            header: '状态',
            render: (row) => (
              <Badge
                label={row.isEnabled ? '启用' : '停用'}
                variant={row.isEnabled ? 'success' : 'neutral'}
              />
            ),
          },
        ]}
      />
    </Stack>
  );
}
