import { useState } from 'react';
import { Button, Card, Stack, Text, TextInput } from '@qhxh/ui';
import { Plus } from 'lucide-react';
import type { SubjectNodeDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { PageHeader } from '../../features/content/components/PageHeader';

function SubjectTree({
  nodes,
  depth = 0,
}: {
  nodes: SubjectNodeDto[];
  depth?: number;
}) {
  return (
    <Stack gap={2}>
      {nodes.map((node) => (
        <div key={node.id}>
          <Card padding={3} style={{ marginLeft: depth * 16 }}>
            <Stack direction="horizontal" justify="between" vAlign="center">
              <Stack gap={0}>
                <Text>
                  {node.name}{' '}
                  <Text type="supporting" as="span">
                    ({node.code})
                  </Text>
                </Text>
              </Stack>
              <Text type="supporting">排序 {node.sortOrder}</Text>
            </Stack>
          </Card>
          {node.children?.length ? (
            <div style={{ marginTop: 8 }}>
              <SubjectTree nodes={node.children} depth={depth + 1} />
            </div>
          ) : null}
        </div>
      ))}
    </Stack>
  );
}

export default function SubjectsPage() {
  const { list, create } = useContentCrud<SubjectNodeDto>('subjects');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');

  const handleAdd = async () => {
    if (!name || !code) return;
    await create.mutateAsync({
      name,
      code,
      parentId: null,
      sortOrder: (list.data?.length || 0) + 1,
    });
    setName('');
    setCode('');
  };

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="科目管理"
        description="雅思 / A-Level 科目树"
      />

      <Card padding={4}>
        <Stack direction="horizontal" gap={3} vAlign="end" style={{ flexWrap: 'wrap' }}>
          <TextInput label="科目名" value={name} onChange={setName} placeholder="如：词汇" />
          <TextInput
            label="编码"
            value={code}
            onChange={setCode}
            placeholder="如：vocab"
          />
          <Button label="新增根科目" icon={<Plus size={16} />} onClick={handleAdd} />
        </Stack>
      </Card>

      {list.isLoading ? (
        <Text type="supporting">加载中…</Text>
      ) : (
        <SubjectTree nodes={list.data || []} />
      )}
    </Stack>
  );
}
