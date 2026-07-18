import { useEffect, useState } from 'react';
import { Button, Card, CheckboxInput, Stack, Text, TextInput, Thinking } from '@qhxh/ui';
import type { GlobalParamDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { PageHeader } from '../../features/content/components/PageHeader';

export default function GlobalParamsPage() {
  const { list, update } = useContentCrud<GlobalParamDto>('global-params');
  const [rows, setRows] = useState<GlobalParamDto[]>([]);
  const [savingId, setSavingId] = useState<number | null>(null);

  useEffect(() => {
    if (list.data) setRows(list.data.map((r) => ({ ...r })));
  }, [list.data]);

  if (list.isLoading) return <Thinking variant="page" />;

  const groups = Array.from(new Set(rows.map((r) => r.group)));

  const handleSave = async (row: GlobalParamDto) => {
    setSavingId(row.id);
    try {
      await update.mutateAsync({ id: row.id, payload: row });
    } finally {
      setSavingId(null);
    }
  };

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="全局参数"
        description="系统开关、付费门控、上传与第三方配置"
      />

      {groups.map((group) => (
        <Stack key={group} gap={3}>
          <Text type="large">{group}</Text>
          {rows
            .filter((r) => r.group === group)
            .map((row) => (
              <Card key={row.id} padding={4}>
                <Stack gap={3}>
                  <Stack direction="horizontal" justify="between" vAlign="center">
                    <Stack gap={0}>
                      <Text>{row.description || row.key}</Text>
                      <Text type="supporting">{row.key}</Text>
                    </Stack>
                    <Button
                      label={savingId === row.id ? '保存中…' : '保存'}
                      size="sm"
                      variant="secondary"
                      isLoading={savingId === row.id}
                      onClick={() => handleSave(row)}
                    />
                  </Stack>
                  {row.type === 'boolean' ? (
                    <CheckboxInput
                      label={row.value === 'true' ? '已开启' : '已关闭'}
                      value={row.value === 'true'}
                      onChange={(checked) =>
                        setRows((prev) =>
                          prev.map((p) =>
                            p.id === row.id ? { ...p, value: checked ? 'true' : 'false' } : p,
                          ),
                        )
                      }
                    />
                  ) : (
                    <TextInput
                      label="值"
                      value={row.value}
                      onChange={(value) =>
                        setRows((prev) =>
                          prev.map((p) => (p.id === row.id ? { ...p, value } : p)),
                        )
                      }
                    />
                  )}
                </Stack>
              </Card>
            ))}
        </Stack>
      ))}
    </Stack>
  );
}
