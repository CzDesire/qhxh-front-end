import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Button, Card, Grid, Selector, Stack, Text, TextInput } from '@qhxh/ui';
import { Search } from 'lucide-react';
import type { ScheduleDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';
import { PageHeader } from '../../features/content/components/PageHeader';

const STATUS_LABEL: Record<string, string> = {
  scheduled: '已排课',
  completed: '已完成',
  cancelled: '已取消',
  rescheduled: '已调课',
};

const STATUS_VARIANT: Record<string, 'info' | 'success' | 'error' | 'warning' | 'neutral'> = {
  scheduled: 'info',
  completed: 'success',
  cancelled: 'error',
  rescheduled: 'warning',
};

export default function ScheduleListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const { list, remove, create } = useContentCrud<ScheduleDto>('schedules');

  const filtered = (list.data || []).filter(
    (item) =>
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      (item.studentName || '').includes(search) ||
      (item.teacherName || '').includes(search),
  );

  const handleQuickCreate = async () => {
    const start = new Date();
    start.setHours(start.getHours() + 2, 0, 0, 0);
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    await create.mutateAsync({
      title: '新建 1v1 课程',
      startTime: start.toISOString(),
      endTime: end.toISOString(),
      status: 'scheduled',
      subject: 'IELTS',
      location: '线上 ClassIn',
    });
  };

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="排课管理"
        description="排课 / 调课 / 取消；消耗轨道 B 课时，不等于会员权益"
        createLabel="快速排课"
        onCreate={handleQuickCreate}
        extra={
          <Selector
            label="视图"
            isLabelHidden
            options={['list', 'calendar']}
            value={view}
            onChange={(value) => setView(value as 'list' | 'calendar')}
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

      {view === 'calendar' ? (
        <Grid columns={{ minWidth: 280, max: 3 }} gap={3}>
          {filtered.map((item) => (
            <Card key={item.id} padding={4}>
              <Stack gap={2}>
                <Stack direction="horizontal" justify="between" vAlign="center">
                  <Text type="large">{item.title}</Text>
                  <Badge
                    label={STATUS_LABEL[item.status || 'scheduled']}
                    variant={STATUS_VARIANT[item.status || 'scheduled']}
                  />
                </Stack>
                <Text type="supporting">
                  {new Date(item.startTime).toLocaleString()} —{' '}
                  {new Date(item.endTime).toLocaleTimeString()}
                </Text>
                <Text>
                  {item.teacherName || '教师待定'} · {item.studentName || '学员待定'}
                </Text>
                <Text type="supporting">{item.location || item.classinUrl || '-'}</Text>
                <Button
                  label="详情"
                  size="sm"
                  variant="secondary"
                  onClick={() => navigate(`/schedule/${item.id}`)}
                />
              </Stack>
            </Card>
          ))}
          {filtered.length === 0 ? <Text type="supporting">暂无排课</Text> : null}
        </Grid>
      ) : (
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
            { key: 'student', header: '学员', render: (row) => row.studentName || '-' },
            { key: 'subject', header: '科目', render: (row) => row.subject || '-' },
            {
              key: 'status',
              header: '状态',
              render: (row) => (
                <Badge
                  label={STATUS_LABEL[row.status || 'scheduled']}
                  variant={STATUS_VARIANT[row.status || 'scheduled']}
                />
              ),
            },
            {
              key: 'loc',
              header: '地点',
              render: (row) => row.location || (row.classinUrl ? '线上' : '-'),
            },
          ]}
        />
      )}
    </Stack>
  );
}
