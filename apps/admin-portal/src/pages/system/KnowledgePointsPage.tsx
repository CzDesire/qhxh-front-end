import { useMemo, useState } from 'react';
import { Card, Selector, Stack, Text, TextInput } from '@qhxh/ui';
import type { KnowledgePointDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { PageHeader } from '../../features/content/components/PageHeader';

export default function KnowledgePointsPage() {
  const { list } = useContentCrud<KnowledgePointDto>('knowledge-points');
  const [subject, setSubject] = useState('all');
  const [search, setSearch] = useState('');

  const subjectOptions = useMemo(() => {
    const codes = [
      ...new Set(
        (list.data || []).map((n) => n.subjectCode).filter((code): code is string => Boolean(code)),
      ),
    ];
    return [
      { value: 'all', label: '全部科目' },
      ...codes.map((code) => ({ value: code, label: code })),
    ];
  }, [list.data]);

  const filtered = (list.data || []).filter((node) => {
    if (subject !== 'all' && node.subjectCode !== subject) return false;
    if (search && !node.name.includes(search)) return false;
    return true;
  });

  return (
    <Stack gap={4} padding={0}>
      <PageHeader title="知识点" description="用户端 A-Level 知识树；也用于练习报告归类" />

      <Stack direction="horizontal" gap={3} style={{ flexWrap: 'wrap' }}>
        <Selector label="科目筛选" options={subjectOptions} value={subject} onChange={setSubject} />
        <TextInput
          label="搜索"
          isLabelHidden
          placeholder="搜索知识点"
          value={search}
          onChange={setSearch}
          style={{ maxWidth: 280 }}
        />
      </Stack>

      <Stack gap={2}>
        {filtered.map((node) => (
          <Card key={node.id} padding={4}>
            <Stack gap={2}>
              <Stack direction="horizontal" justify="between">
                <Text type="large">{node.name}</Text>
                <Text type="supporting">题目数 {node.questionCount}</Text>
              </Stack>
              <Text type="supporting">
                科目 {node.subjectCode} · 排序 {node.sortOrder}
              </Text>
              {node.children?.length ? (
                <Stack gap={1} style={{ paddingLeft: 16 }}>
                  {node.children.map((child) => (
                    <Text key={child.id} type="supporting">
                      · {child.name}（{child.questionCount} 题）
                    </Text>
                  ))}
                </Stack>
              ) : null}
            </Stack>
          </Card>
        ))}
        {!list.isLoading && filtered.length === 0 ? (
          <Text type="supporting">暂无知识点</Text>
        ) : null}
      </Stack>
    </Stack>
  );
}
