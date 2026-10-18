import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Badge, Button, Card, Stack, Text, TextInput } from '@qhxh/ui';
import { ArrowLeft, Folder, Plus, Search } from 'lucide-react';
import type { IeltsBankType, IeltsSetAdminMeta } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';
import { PageHeader } from '../../features/content/components/PageHeader';
import { RouterLink } from '../../components/RouterLink';
import { contentPaths } from '../../routes/contentPaths';
import { IELTS_BANKS, ieltsBankMeta, ieltsBankOf, isIeltsBank } from './ieltsBanks';
import { examTypeLabel } from './examLabels';

type IeltsSetRow = IeltsSetAdminMeta & {
  title?: string;
  setNo?: string;
  description?: string;
  sortOrder?: number;
};

function asBool(v: unknown): boolean {
  return v === true || v === 1 || v === '1' || v === 'true';
}

function subjectFlags(row: IeltsSetRow) {
  const parts = [
    row.hasListening ? '听' : null,
    row.hasReading ? '读' : null,
    row.hasWriting ? '写' : null,
    row.hasSpeaking ? '说' : null,
  ].filter(Boolean);
  return parts.length ? parts.join('/') : '未配置';
}

function setKey(row: IeltsSetRow) {
  return String(row.setId || row.setNo || row.id || '');
}

function difficultyStars(difficulty?: number) {
  const n = Math.min(5, Math.max(0, Number(difficulty) || 0));
  if (!n) return '-';
  return '★'.repeat(n) + '☆'.repeat(5 - n);
}

function skillConfigured(row: IeltsSetRow, bank: IeltsBankType) {
  if (bank === 'listening') return asBool(row.hasListening);
  if (bank === 'reading') return asBool(row.hasReading);
  if (bank === 'writing') return asBool(row.hasWriting);
  if (bank === 'speaking') return asBool(row.hasSpeaking);
  return subjectFlags(row);
}

export default function IeltsSetListPage() {
  const navigate = useNavigate();
  const { bank } = useParams();
  const [search, setSearch] = useState('');
  const { list, remove } = useContentCrud<IeltsSetRow>('ielts-sets');

  useEffect(() => {
    if (!bank) return;
    if (isIeltsBank(bank)) return;
    if (/^\d+$/.test(bank) && list.data) {
      const row = list.data.find((item) => String(item.id) === bank);
      navigate(
        row ? contentPaths.ieltsSet(row.id, ieltsBankOf(row.bankType)) : contentPaths.ieltsSets,
        { replace: true },
      );
      return;
    }
    if (list.isFetched) navigate(contentPaths.ieltsSets, { replace: true });
  }, [bank, list.data, list.isFetched, navigate]);

  const rows = list.data || [];
  const counts = useMemo(() => {
    const map: Record<IeltsBankType, number> = {
      listening: 0,
      speaking: 0,
      reading: 0,
      writing: 0,
      set: 0,
    };
    for (const row of rows) {
      map[ieltsBankOf(row.bankType)] += 1;
    }
    return map;
  }, [rows]);

  if (!bank) {
    return (
      <Stack gap={4} padding={0}>
        <PageHeader
          title="雅思真题库"
          description="按听力、口语、阅读、写作和套题五个目录管理。点进目录后可新建套题。"
        />
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
            gap: 16,
          }}
        >
          {IELTS_BANKS.map((item) => (
            <RouterLink
              key={item.id}
              href={contentPaths.ieltsBank(item.id)}
              style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
            >
              <Card padding={5} style={{ textAlign: 'left', width: '100%', height: '100%' }}>
                <Stack gap={3}>
                  <Folder size={28} />
                  <Stack gap={1}>
                    <Text type="large" weight="medium">
                      {item.label}
                    </Text>
                    <Text type="supporting">{item.description}</Text>
                    <Text type="supporting">{item.hint}</Text>
                  </Stack>
                  <Badge label={`${counts[item.id]} 套`} />
                </Stack>
              </Card>
            </RouterLink>
          ))}
        </div>
      </Stack>
    );
  }

  if (!isIeltsBank(bank)) {
    return null;
  }

  const meta = ieltsBankMeta(bank);
  const filtered = rows.filter((item) => {
    if (ieltsBankOf(item.bankType) !== bank) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const hay = [
      item.setId,
      item.setNo,
      item.title,
      item.region,
      item.examType,
      item.description,
      String(item.id ?? ''),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });

  return (
    <Stack gap={4} padding={0}>
      <Stack direction="horizontal" gap={3} vAlign="center" justify="between">
        <Stack direction="horizontal" gap={3} vAlign="center">
          <Button
            label="返回真题库"
            icon={<ArrowLeft size={16} />}
            variant="secondary"
            size="sm"
            isIconOnly
            onClick={() => navigate(contentPaths.ieltsSets)}
          />
          <Stack gap={1}>
            <Text type="display-2" as="h1">
              {meta.label}
            </Text>
            <Text type="supporting">
              {meta.description}。{meta.hint}
            </Text>
          </Stack>
        </Stack>
        <Button
          label="新建套题"
          icon={<Plus size={16} />}
          onClick={() => navigate(contentPaths.ieltsBankNew(bank))}
        />
      </Stack>

      <TextInput
        label="搜索"
        isLabelHidden
        placeholder="搜索 编号 / 标题 / 考区"
        value={search}
        onChange={setSearch}
        startIcon={<Search size={16} />}
        style={{ maxWidth: 384 }}
      />

      <CrudTable
        loading={list.isLoading}
        data={filtered}
        emptyTitle={`「${meta.label}」目录还没有套题`}
        onView={(row) => navigate(contentPaths.ieltsSet(row.id, bank))}
        onEdit={(row) => navigate(contentPaths.ieltsSet(row.id, bank))}
        onDelete={(id) => remove.mutateAsync(id)}
        columns={[
          {
            key: 'setId',
            header: '套题编号',
            render: (row) => setKey(row) || '-',
          },
          {
            key: 'title',
            header: '标题',
            render: (row) => row.title || setKey(row) || '-',
          },
          {
            key: 'examType',
            header: '类型',
            render: (row) => examTypeLabel(row.examType) ?? '—',
          },
          {
            key: 'region',
            header: '考区',
            render: (row) => row.region || '-',
          },
          {
            key: 'difficulty',
            header: '难度',
            render: (row) => difficultyStars(row.difficulty),
          },
          {
            key: 'free',
            header: '免费',
            render: (row) => {
              const free = asBool(row.isFree);
              return (
                <Badge label={free ? '免费' : '付费'} variant={free ? 'success' : 'neutral'} />
              );
            },
          },
          {
            key: 'subjects',
            header: bank === 'set' ? '四科配置' : `${meta.label}配置`,
            render: (row) => {
              const configured = skillConfigured(row, bank);
              if (typeof configured === 'string') return configured;
              return configured ? '已配置' : '未配置';
            },
          },
        ]}
      />
    </Stack>
  );
}
