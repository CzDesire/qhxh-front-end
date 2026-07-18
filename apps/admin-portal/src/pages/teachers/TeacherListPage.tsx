import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Stack, TextInput } from '@qhxh/ui';
import { Search } from 'lucide-react';
import type { TeacherDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';
import { PageHeader } from '../../features/content/components/PageHeader';

export default function TeacherListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const { list, remove } = useContentCrud<TeacherDto>('teachers');

  const filtered = (list.data || []).filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="名师团队管理"
        description="首页名师区展示内容"
        onCreate={() => navigate('/content/teachers/new')}
      />

      <TextInput
        label="按姓名搜索"
        isLabelHidden
        placeholder="按姓名搜索"
        value={search}
        onChange={setSearch}
        startIcon={<Search size={16} />}
        style={{ maxWidth: 384 }}
      />

      <CrudTable
        loading={list.isLoading}
        data={filtered}
        onEdit={(row) => navigate(`/content/teachers/${row.id}/edit`)}
        onDelete={(id) => remove.mutateAsync(id)}
        columns={[
          {
            key: 'avatar',
            header: '头像',
            render: (row) =>
              row.avatar ? (
                <img
                  src={row.avatar}
                  alt=""
                  style={{ height: 40, width: 40, borderRadius: '50%', objectFit: 'cover' }}
                />
              ) : (
                '-'
              ),
          },
          { key: 'name', header: '姓名', render: (row) => row.name },
          { key: 'title', header: '职称', render: (row) => row.title || '-' },
          {
            key: 'subjects',
            header: '科目',
            render: (row) => row.subjects?.join('、') || '-',
          },
          {
            key: 'order',
            header: '排序',
            render: (row) => row.displayOrder ?? '-',
          },
          {
            key: 'intro',
            header: '简介',
            render: (row) => (
              <span
                style={{
                  display: 'inline-block',
                  maxWidth: 240,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {row.introduction || '-'}
              </span>
            ),
          },
        ]}
      />
    </Stack>
  );
}
