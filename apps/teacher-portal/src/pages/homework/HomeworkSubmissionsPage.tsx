import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Grid,
  Stack,
  Table,
  Text,
  Thinking,
} from '@qhxh/ui';
import { ArrowLeft } from 'lucide-react';
import { proportional, pixel } from '@astryxdesign/core';
import type { TableColumn } from '@astryxdesign/core';
import type { HomeworkSubmissionDto, SubmissionStatus } from '@qhxh/types';
import {
  useHomeworkDetail,
  useHomeworkSubmissions,
} from '../../features/teacher/hooks/useHomework';
import {
  SUBMISSION_STATUS_LABEL,
  SUBMISSION_STATUS_VARIANT,
  formatDateTime,
} from '../../features/teacher/utils/format';

type Row = HomeworkSubmissionDto & Record<string, unknown>;

export default function HomeworkSubmissionsPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const homeworkId = Number(id);

  const detail = useHomeworkDetail(homeworkId);
  const list = useHomeworkSubmissions(homeworkId);

  const stats = useMemo(() => {
    const rows = list.data || [];
    const assigned = detail.data?.assignedStudentCount ?? rows.length;
    const submitted = rows.filter((r) => r.status !== 'not_submitted').length;
    const graded = rows.filter((r) => r.status === 'graded').length;
    return {
      assigned,
      submitted,
      notSubmitted: Math.max(0, assigned - submitted),
      graded,
    };
  }, [list.data, detail.data]);

  if (detail.isLoading || list.isLoading) return <Thinking variant="page" />;

  const columns: TableColumn<Row>[] = [
    {
      key: 'studentName',
      header: '学员',
      width: proportional(1),
      renderCell: (row) => row.studentName,
    },
    {
      key: 'submittedAt',
      header: '提交时间',
      width: proportional(1.2),
      renderCell: (row) => formatDateTime(row.submittedAt),
    },
    {
      key: 'status',
      header: '状态',
      width: proportional(1),
      renderCell: (row) => {
        const st = row.status as SubmissionStatus;
        return (
          <Stack direction="horizontal" gap={1} vAlign="center">
            <Badge
              label={SUBMISSION_STATUS_LABEL[st]}
              variant={SUBMISSION_STATUS_VARIANT[st]}
            />
            {row.isLate && st !== 'late' ? (
              <Badge label="迟交" variant="error" />
            ) : null}
          </Stack>
        );
      },
    },
    {
      key: 'score',
      header: '得分',
      width: proportional(0.7),
      renderCell: (row) => (row.score != null ? row.score : '-'),
    },
    {
      key: 'actions',
      header: '操作',
      width: pixel(120),
      renderCell: (row) => {
        if (row.status === 'not_submitted' || row.id < 0) {
          return (
            <Text type="supporting" color="secondary">
              —
            </Text>
          );
        }
        const graded = row.status === 'graded';
        return (
          <Button
            label={graded ? '查看' : '批改'}
            size="sm"
            variant={graded ? 'secondary' : 'primary'}
            onClick={() => navigate(`/grading/${row.id}`)}
          />
        );
      },
    },
  ];

  return (
    <Stack gap={4} padding={0}>
      <Stack direction="horizontal" gap={3} vAlign="center">
        <Button
          label="返回"
          icon={<ArrowLeft size={16} />}
          variant="secondary"
          size="sm"
          isIconOnly
          onClick={() => navigate('/homework')}
        />
        <Stack gap={0.5}>
          <Text type="display-2" as="h1">
            {detail.data?.title || '提交列表'}
          </Text>
          <Text type="supporting">作业提交与批改进度</Text>
        </Stack>
      </Stack>

      <Grid columns={4} gap={3}>
        <Card padding={3}>
          <Text type="supporting">应提交</Text>
          <Text type="display-1">{stats.assigned}</Text>
        </Card>
        <Card padding={3}>
          <Text type="supporting">已提交</Text>
          <Text type="display-1">{stats.submitted}</Text>
        </Card>
        <Card padding={3}>
          <Text type="supporting">未提交</Text>
          <Text type="display-1">{stats.notSubmitted}</Text>
        </Card>
        <Card padding={3}>
          <Text type="supporting">已批改</Text>
          <Text type="display-1">{stats.graded}</Text>
        </Card>
      </Grid>

      <div
        style={{
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-md)',
          backgroundColor: 'var(--color-background-100)',
        }}
      >
        <Table
          data={(list.data || []) as Row[]}
          columns={columns}
          idKey="id"
          emptyState={<EmptyState title="暂无提交记录" isCompact />}
        />
      </div>
    </Stack>
  );
}
