import { useState } from 'react';
import { Button, Dialog, EmptyState, Stack, Table, Text } from '@qhxh/ui';
import { Eye, Download } from 'lucide-react';
import { proportional, pixel } from '@astryxdesign/core';
import type { TableColumn } from '@astryxdesign/core';

export interface StudentProgress {
  id: number;
  name: string;
  className: string;
  completedExercises: number;
  averageScore: number;
  lastActiveAt: string;
}

type Row = StudentProgress & Record<string, unknown>;

interface StudentProgressTableProps {
  data: StudentProgress[];
  loading?: boolean;
  onView?: (student: StudentProgress) => void;
  onExport?: () => void;
}

export function StudentProgressTable({
  data,
  loading,
  onView,
  onExport,
}: StudentProgressTableProps) {
  const [viewing, setViewing] = useState<StudentProgress | null>(null);

  const columns: TableColumn<Row>[] = [
    { key: 'name', header: '姓名', width: proportional(1) },
    { key: 'className', header: '班级', width: proportional(1) },
    { key: 'completedExercises', header: '完成练习数', width: proportional(1) },
    { key: 'averageScore', header: '平均分', width: proportional(1) },
    { key: 'lastActiveAt', header: '最近活跃', width: proportional(1) },
    {
      key: 'actions',
      header: '操作',
      width: pixel(96),
      renderCell: (row) =>
        onView ? (
          <Button
            label="查看"
            icon={<Eye size={16} />}
            variant="ghost"
            size="sm"
            isIconOnly
            onClick={() => {
              setViewing(row);
              onView(row);
            }}
          />
        ) : null,
    },
  ];

  const rows: Row[] = data.map((item) => item as Row);

  return (
    <Stack gap={3} padding={0}>
      <Stack direction="horizontal" gap={2} justify="end">
        {onExport && (
          <Button
            label="导出"
            icon={<Download size={16} />}
            variant="secondary"
            size="sm"
            onClick={onExport}
          />
        )}
      </Stack>
      <div
        style={{
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-md)',
          backgroundColor: 'var(--color-background-100)',
        }}
      >
        <Table<Row>
          data={rows}
          columns={columns}
          idKey="id"
          emptyState={
            loading ? (
              <EmptyState title="加载中..." isCompact />
            ) : (
              <EmptyState title="暂无数据" isCompact />
            )
          }
        />
      </div>

      <Dialog isOpen={viewing !== null} onOpenChange={() => setViewing(null)} purpose="info">
        <Stack gap={4} padding={4}>
          <Text type="large">{viewing?.name}</Text>
          <Stack gap={1}>
            <Text type="body">班级：{viewing?.className}</Text>
            <Text type="body">完成练习数：{viewing?.completedExercises}</Text>
            <Text type="body">平均分：{viewing?.averageScore}</Text>
            <Text type="body">最近活跃：{viewing?.lastActiveAt}</Text>
          </Stack>
          <Stack direction="horizontal" gap={2} justify="end">
            <Button label="关闭" variant="secondary" onClick={() => setViewing(null)} />
          </Stack>
        </Stack>
      </Dialog>
    </Stack>
  );
}
