import { useState } from 'react';
import { Button, Dialog, EmptyState, Stack, Table, Text } from '@qhxh/ui';
import { Pencil, Trash2 } from 'lucide-react';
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
  onDelete?: (id: number) => void | Promise<unknown>;
}

export function CrudTable<T extends { id: number }>({
  columns,
  data,
  loading,
  onEdit,
  onDelete,
}: CrudTableProps<T>) {
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const handleDelete = async (id: number) => {
    await onDelete?.(id);
    setDeletingId(null);
  };

  type Row = T & Record<string, unknown>;

  const actionColumn: TableColumn<Row> | null =
    onEdit || onDelete
      ? {
          key: 'actions',
          header: 'Actions',
          width: pixel(96),
          renderCell: (row) => (
            <Stack direction="horizontal" gap={2} vAlign="center">
              {onEdit && (
                <Button
                  label="Edit"
                  icon={<Pencil size={16} />}
                  variant="ghost"
                  size="sm"
                  isIconOnly
                  onClick={() => onEdit(row as T)}
                />
              )}
              {onDelete && (
                <Button
                  label="Delete"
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
      style={{
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-container)',
        backgroundColor: 'var(--color-background-surface)',
      }}
    >
      <Table<Row>
        data={data}
        columns={tableColumns}
        idKey="id"
        emptyState={
          loading ? (
            <EmptyState title="Loading..." isCompact />
          ) : (
            <EmptyState title="No data" isCompact />
          )
        }
      />

      <Dialog isOpen={deletingId !== null} onOpenChange={() => setDeletingId(null)} purpose="info">
        <Stack gap={4} padding={4}>
          <Stack gap={1}>
            <Text type="large">Confirm Delete</Text>
            <Text type="supporting">This action cannot be undone.</Text>
          </Stack>
          <Stack direction="horizontal" gap={2} justify="end">
            <Button label="Cancel" variant="secondary" onClick={() => setDeletingId(null)} />
            <Button
              label="Delete"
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
