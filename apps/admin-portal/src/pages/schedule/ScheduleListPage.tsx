import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Button, Stack, TextInput } from '@qhxh/ui';
import { Search } from 'lucide-react';
import type { ScheduleDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';
import { PageHeader } from '../../features/content/components/PageHeader';
import {
  formatScheduleStudents,
  scheduleStatusLabel,
  scheduleStatusVariant,
} from './scheduleLabels';

export default function ScheduleListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const { list, remove } = useContentCrud<ScheduleDto>('schedules');

  const filtered = (list.data || []).filter(
    (item) =>
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      formatScheduleStudents(item).includes(search) ||
      (item.teacherName || '').includes(search),
  );

  const handleQuickCreate = () => {
    navigate('/schedule/book');
  };

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="排课管理"
        description="排课 / 调课 / 取消；消耗轨道 B 课时，不等于会员权益"
        createLabel="预约排课"
        onCreate={handleQuickCreate}
        extra={
          <Button
            label="排课日历"
            variant="secondary"
            onClick={() => navigate('/schedule/calendar')}
          />
        }
      />

      <TextInput
        label="搜索"
        isLabelHidden
        placeholder="搜索课程 / 学生 / 教师"
        value={search}
        onChange={setSearch}
        startIcon={<Search size={16} />}
        style={{ maxWidth: 384 }}
      />

      <CrudTable
        loading={list.isLoading}
        data={filtered}
        onView={(row) => navigate(`/schedule/${row.id}`)}
        onEdit={(row) => navigate(`/schedule/${row.id}`)}
        onDelete={(id) => remove.mutateAsync(id)}
        columns={[
          { key: 'title', header: '课程', render: (row) => row.title },
          {
            key: 'time',
            header: '时间',
            render: (row) => new Date(row.startTime).toLocaleString(),
          },
          { key: 'teacher', header: '教师', render: (row) => row.teacherName || '-' },
          { key: 'student', header: '学员', render: (row) => formatScheduleStudents(row) },
          { key: 'subject', header: '科目', render: (row) => row.subject || '-' },
          {
            key: 'status',
            header: '状态',
            render: (row) => (
              <Stack direction="horizontal" gap={1}>
                <Badge
                  label={scheduleStatusLabel(row.status)}
                  variant={scheduleStatusVariant(row.status)}
                />
                {row.forceBooked ? <Badge label="强制" variant="warning" /> : null}
              </Stack>
            ),
          },
          {
            key: 'loc',
            header: '地点',
            render: (row) => row.location || (row.classinUrl ? '线上' : '-'),
          },
        ]}
      />
    </Stack>
  );
}
