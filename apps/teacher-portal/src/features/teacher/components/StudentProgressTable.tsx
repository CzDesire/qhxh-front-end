import { Badge, EmptyState, Stack, Table, Text } from '@qhxh/ui';
import { proportional } from '@astryxdesign/core';
import type { TableColumn } from '@astryxdesign/core';
import type { StudentProgressDto } from '@qhxh/types';
import { RouterLink } from '../../../components/RouterLink';
import {
  PROGRESS_STATUS_LABEL,
  PROGRESS_STATUS_VARIANT,
  progressStatusOf,
} from '../utils/progress';
import { formatDateTime, percent } from '../utils/format';

type Row = StudentProgressDto & Record<string, unknown>;

interface StudentProgressTableProps {
  data: StudentProgressDto[];
  loading?: boolean;
  onView?: (student: StudentProgressDto) => void;
}

export function StudentProgressTable({ data, loading, onView }: StudentProgressTableProps) {
  const columns: TableColumn<Row>[] = [
    {
      key: 'studentName',
      header: '学员',
      width: proportional(1),
      renderCell: (row) => row.studentName,
    },
    {
      key: 'practiceCount',
      header: '练习次数',
      width: proportional(1),
      renderCell: (row) => row.practiceCount,
    },
    {
      key: 'accuracy',
      header: '正确率',
      width: proportional(1),
      renderCell: (row) => (row.practiceCount > 0 ? percent(row.accuracy) : '-'),
    },
    {
      key: 'lastActiveAt',
      header: '最近活跃',
      width: proportional(1.2),
      renderCell: (row) => formatDateTime(row.lastActiveAt),
    },
    {
      key: 'status',
      header: '状态',
      width: proportional(1),
      renderCell: (row) => {
        const status = row.status || progressStatusOf(row.accuracy, row.practiceCount);
        return (
          <Badge label={PROGRESS_STATUS_LABEL[status]} variant={PROGRESS_STATUS_VARIANT[status]} />
        );
      },
    },
    {
      key: 'ielts',
      header: '雅思记录',
      width: proportional(1),
      renderCell: (row) =>
        row.studentId > 0 ? (
          <RouterLink
            href={`/progress/${row.studentId}/ielts`}
            style={{ color: 'var(--color-link)', font: 'inherit' }}
          >
            雅思记录
          </RouterLink>
        ) : (
          '-'
        ),
    },
  ];

  if (onView) {
    columns.push({
      key: 'actions',
      header: '操作',
      width: proportional(0.8),
      renderCell: (row) => (
        <button
          type="button"
          onClick={() => onView(row)}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--color-blue-700, #006bff)',
            cursor: 'pointer',
            padding: 0,
            font: 'inherit',
          }}
        >
          查看
        </button>
      ),
    });
  }

  return (
    <div
      className="qhxh-table-frame"
      style={{
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-md)',
        backgroundColor: 'var(--color-background-surface)',
      }}
    >
      <Table<Row>
        data={data as Row[]}
        columns={columns}
        idKey="studentId"
        emptyState={
          loading ? (
            <EmptyState title="Thinking · 深度思考中" isCompact />
          ) : (
            <EmptyState title="暂无绑定学员，请联系管理员排课或分配" isCompact />
          )
        }
      />
      {!loading && data.length > 0 ? (
        <Stack padding={3}>
          <Text type="supporting" color="secondary">
            正确率 ≥85% 优秀 · 60–84% 良好 · &lt;60% 需关注
          </Text>
        </Stack>
      ) : null}
    </div>
  );
}
