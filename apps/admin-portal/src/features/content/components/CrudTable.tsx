import { useState } from 'react';
import { Button, Dialog, EmptyState, Stack, Table, Text } from '@qhxh/ui';
import { Pencil, Trash2, Eye } from 'lucide-react';
import { proportional, pixel } from '@astryxdesign/core';
import type { TableColumn } from '@astryxdesign/core';

interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
}

interface CrudTableProps<T extends { id: number }> {
  columns: Column<T>[];
  data: T[];
  loading?: boolean;
  onEdit?: (row: T) => void;
  onView?: (row: T) => void;
  onDelete?: (id: number) => void | Promise<unknown>;
  /** 额外操作区（如「录入题目」） */
  extraActions?: (row: T) => React.ReactNode;
  emptyTitle?: string;
}

export function CrudTable<T extends { id: number }>({
  columns,
  data,
  loading,
  onEdit,
  onView,
  onDelete,
  extraActions,
  emptyTitle = '暂无数据',
}: CrudTableProps<T>) {
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const handleDelete = async (id: number) => {
    await onDelete?.(id);
    setDeletingId(null);
  };

  type Row = T & Record<string, unknown>;

  const actionColumn: TableColumn<Row> | null =
    onEdit || onDelete || onView || extraActions
      ? {
          key: 'actions',
          header: '操作',
          width: pixel(extraActions ? 260 : 140),
          renderCell: (row) => (
            <Stack direction="horizontal" gap={1} vAlign="center">
              {extraActions?.(row as T)}
              {onView && (
                <Button
                  label="查看"
                  icon={<Eye size={16} />}
                  variant="ghost"
                  size="sm"
                  isIconOnly
                  onClick={() => onView(row as T)}
                />
              )}
              {onEdit && (
                <Button
                  label="编辑"
                  icon={<Pencil size={16} />}
                  variant="ghost"
                  size="sm"
                  isIconOnly
                  onClick={() => onEdit(row as T)}
                />
              )}
              {onDelete && (
                <Button
                  label="删除"
                  icon={<Trash2 size={16} />}
                  variant="ghost"
                  size="sm"
                  isIconOnly
                  onClick={() => setDeletingId(row.id)}
                />
              )}
            </Stack>
          ),
        }
      : null;

  const tableColumns: TableColumn<Row>[] = [
    ...columns.map((col) => ({
      key: col.key,
      header: col.header,
      width: proportional(1),
      renderCell: (row: Row) => col.render(row as T),
    })),
    ...(actionColumn ? [actionColumn] : []),
  ];

  return (
    <div
      className="qhxh-table-frame"
      style={{
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-container)',
        backgroundColor: 'var(--color-background-surface)',
        maxWidth: '100%',
        overflowX: 'auto',
      }}
    >
      <Table<Row>
        data={data}
        columns={tableColumns}
        idKey="id"
        emptyState={
          loading ? (
            <EmptyState title="加载中…" isCompact />
          ) : (
            <EmptyState title={emptyTitle} isCompact />
          )
        }
      />

      <Dialog isOpen={deletingId !== null} onOpenChange={() => setDeletingId(null)} purpose="info">
        <Stack gap={4} padding={4}>
          <Stack gap={1}>
            <Text type="large">确认删除</Text>
            <Text type="supporting">此操作不可撤销，确定要删除该条记录吗？</Text>
          </Stack>
          <Stack direction="horizontal" gap={2} justify="end">
            <Button label="取消" variant="secondary" onClick={() => setDeletingId(null)} />
            <Button
              label="删除"
              variant="destructive"
              onClick={() => {
                if (deletingId !== null) {
                  handleDelete(deletingId);
                }
              }}
            />
          </Stack>
        </Stack>
      </Dialog>
    </div>
  );
}
