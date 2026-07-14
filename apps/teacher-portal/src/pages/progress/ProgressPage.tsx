import { useState } from 'react';
import { Stack, Text, TextInput } from '@qhxh/ui';
import { Search } from 'lucide-react';
import {
  StudentProgressTable,
  type StudentProgress,
} from '../../features/teacher/components/StudentProgressTable';

function exportToCSV(data: StudentProgress[]) {
  const header = ['姓名', '班级', '完成练习数', '平均分', '最近活跃'];
  const rows = data.map((row) => [
    row.name,
    row.className,
    String(row.completedExercises),
    String(row.averageScore),
    row.lastActiveAt,
  ]);
  const csv = [header, ...rows].map((r) => r.join(',')).join('\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = '学生进度.csv';
  link.click();
}

export default function ProgressPage() {
  const [search, setSearch] = useState('');
  const [data] = useState<StudentProgress[]>([
    {
      id: 1,
      name: '张三',
      className: '雅思冲刺班',
      completedExercises: 42,
      averageScore: 7.2,
      lastActiveAt: '2026-07-06 18:30',
    },
    {
      id: 2,
      name: '李四',
      className: 'A-Level 数学班',
      completedExercises: 35,
      averageScore: 85,
      lastActiveAt: '2026-07-05 21:00',
    },
  ]);

  const filtered = data.filter(
    (row) => row.name.includes(search) || row.className.includes(search),
  );

  return (
    <Stack gap={4} padding={0}>
      <Text type="display-2" as="h1">
        学生进度
      </Text>
      <TextInput
        label="搜索学生或班级"
        isLabelHidden
        placeholder="搜索学生或班级"
        value={search}
        onChange={setSearch}
        startIcon={<Search size={16} />}
        style={{ maxWidth: 384 }}
      />
      <StudentProgressTable
        data={filtered}
        onView={(row) => {
          // eslint-disable-next-line no-console
          console.log('view student', row);
        }}
        onExport={() => exportToCSV(filtered)}
      />
    </Stack>
  );
}
