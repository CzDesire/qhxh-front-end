import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Selector, Stack, TextInput } from '@qhxh/ui';
import { Search } from 'lucide-react';
import { PageHeader } from '../../features/teacher/components/PageHeader';
import { StudentProgressTable } from '../../features/teacher/components/StudentProgressTable';
import { useStudentProgress } from '../../features/teacher/hooks/useStudents';

const TIME_LABELS = ['近 7 天', '近 30 天', '本学期'] as const;
const TIME_VALUE: Record<(typeof TIME_LABELS)[number], string> = {
  '近 7 天': '7d',
  '近 30 天': '30d',
  本学期: 'semester',
};
const TIME_LABEL: Record<string, (typeof TIME_LABELS)[number]> = {
  '7d': '近 7 天',
  '30d': '近 30 天',
  semester: '本学期',
};

export default function ProgressPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [timeRange, setTimeRange] = useState('30d');
  const { data, isLoading } = useStudentProgress(timeRange);

  const filtered = (data || []).filter((row) =>
    row.studentName.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="学生进度"
        description="名下学员练习概况，定位需关注学员"
        extra={
          <Button
            label="雅思班级对照"
            size="sm"
            variant="secondary"
            onClick={() => navigate('/ielts-distribution')}
          />
        }
      />

      <Stack direction="horizontal" gap={3} vAlign="center" wrap="wrap">
        <TextInput
          label="搜索"
          isLabelHidden
          placeholder="搜索学员姓名"
          value={search}
          onChange={setSearch}
          startIcon={<Search size={16} />}
          style={{ maxWidth: 320 }}
        />
        <Selector
          label="时间范围"
          isLabelHidden
          options={[...TIME_LABELS]}
          value={TIME_LABEL[timeRange] || '近 30 天'}
          onChange={(label) => setTimeRange(TIME_VALUE[label as keyof typeof TIME_VALUE] || '30d')}
        />
      </Stack>

      <StudentProgressTable data={filtered} loading={isLoading} />
    </Stack>
  );
}
