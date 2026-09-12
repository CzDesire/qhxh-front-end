import { useMemo, useState, type CSSProperties } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Badge, Button, Dialog, Stack, Text, TextInput } from '@qhxh/ui';
import { FileEdit, Folder, FolderInput, FolderPlus, Inbox, Search } from 'lucide-react';
import type { AlevelPaperListItem, SubjectNodeDto } from '@qhxh/types';
import { ALEVEL_SEASON_LABELS } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';
import { PageHeader } from '../../features/content/components/PageHeader';
import { contentPaths } from '../../routes/contentPaths';
import {
  UNASSIGNED_SUBJECT_KEY,
  alevelSubjectLabel,
  buildSubjectFolders,
  defaultSubjectCode,
  normalizeAlevelSubjectCode,
  paperMatchesFolder,
} from './subjectFolders';

export default function AlevelPaperListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCode, setNewCode] = useState('');
  const [dialogError, setDialogError] = useState<string | null>(null);

  const selectedKeyRaw = searchParams.get('subject') || '';
  const selectedKey =
    selectedKeyRaw === UNASSIGNED_SUBJECT_KEY
      ? UNASSIGNED_SUBJECT_KEY
      : normalizeAlevelSubjectCode(selectedKeyRaw);
  const { list, remove } = useContentCrud<AlevelPaperListItem>('alevel-papers', {
    pageSize: 1000,
  });
  const subjects = useContentCrud<SubjectNodeDto>('subjects');

  const folders = useMemo(
    () => buildSubjectFolders(subjects.list.data, list.data || []),
    [subjects.list.data, list.data],
  );
  const totalCount = list.data?.length || 0;

  const selectedFolder = folders.find((folder) => folder.key === selectedKey);
  const createSubjectCode =
    selectedKey && selectedKey !== UNASSIGNED_SUBJECT_KEY
      ? selectedKey
      : defaultSubjectCode(
          folders
            .filter((folder) => folder.key !== UNASSIGNED_SUBJECT_KEY)
            .map((folder) => ({ value: folder.key })),
        );

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    const rows = (list.data || []).filter((item) => {
      if (selectedKey && !paperMatchesFolder(item.subject, selectedKey)) return false;
      if (!q) return true;
      const title = String(item.title ?? '').toLowerCase();
      const paperNumber = String(item.paperNumber ?? '').toLowerCase();
      const year = String(item.year ?? '');
      return title.includes(q) || paperNumber.includes(q) || year.includes(q);
    });
    return rows.slice().sort((a, b) => {
      const yearDiff = Number(b.year ?? 0) - Number(a.year ?? 0);
      if (yearDiff) return yearDiff;
      const seasonDiff = String(a.season ?? '').localeCompare(String(b.season ?? ''));
      if (seasonDiff) return seasonDiff;
      return String(a.paperNumber ?? '').localeCompare(String(b.paperNumber ?? ''), undefined, {
        numeric: true,
      });
    });
  }, [list.data, search, selectedKey]);

  const selectFolder = (key: string) => {
    const next = new URLSearchParams(searchParams);
    if (!key) next.delete('subject');
    else next.set('subject', key);
    setSearchParams(next, { replace: true });
  };

  const handleCreateSubject = async () => {
    const name = newName.trim();
    const rawCode = newCode.trim();
    if (!name || !rawCode) return;
    const code = normalizeAlevelSubjectCode(rawCode) || rawCode;
    setDialogError(null);
    try {
      await subjects.create.mutateAsync({
        name,
        code,
        examType: 'alevel',
        parentId: null,
        sortOrder: (subjects.list.data?.length || 0) + 1,
      });
      setDialogOpen(false);
      setNewName('');
      setNewCode('');
      selectFolder(code);
    } catch (err) {
      setDialogError(err instanceof Error ? err.message : '新增科目失败');
    }
  };

  const folderTitle = !selectedKey
    ? '全部试卷'
    : selectedFolder?.name || alevelSubjectLabel(selectedKey, folders);
  const emptyTitle = search.trim() ? '没有匹配的试卷' : selectedKey ? '该科目暂无试卷' : '暂无试卷';

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="A-Level 题库"
        description="左侧是科目文件夹。右侧是该科目下的试卷。新建单卷、批量导入会带入当前科目；题目仍在「录入题目」里编辑。"
        onCreate={() => navigate(contentPaths.alevelPapersNewAt(createSubjectCode))}
        createLabel="新建单卷"
        extra={
          <Stack direction="horizontal" gap={2}>
            <Button
              label="新增科目"
              icon={<FolderPlus size={16} />}
              variant="secondary"
              onClick={() => {
                setDialogError(null);
                setDialogOpen(true);
              }}
            />
            <Button
              label="批量导入季考 PDF"
              icon={<FolderInput size={16} />}
              variant="secondary"
              onClick={() => navigate(contentPaths.alevelBatchImportAt(createSubjectCode))}
            />
          </Stack>
        }
      />

      <div className="alevel-explorer-grid">
        <style>{`
          .alevel-explorer-grid {
            display: grid;
            grid-template-columns: minmax(180px, 240px) minmax(0, 1fr);
            gap: 16px;
            align-items: start;
          }
          @media (max-width: 1100px) {
            .alevel-explorer-grid { grid-template-columns: 1fr; }
          }
        `}</style>
        <aside
          style={{
            border: '1px solid var(--color-border)',
            borderRadius: 12,
            background: 'var(--color-background-surface)',
            padding: 8,
            minHeight: 320,
          }}
        >
          <button type="button" onClick={() => selectFolder('')} style={treeBtnStyle(!selectedKey)}>
            <Folder size={14} />
            <span style={{ flex: 1 }}>全部试卷</span>
            <Text type="supporting" as="span">
              {totalCount}
            </Text>
          </button>
          {folders.map((folder) => (
            <button
              key={folder.key}
              type="button"
              onClick={() => selectFolder(folder.key)}
              style={treeBtnStyle(selectedKey === folder.key)}
            >
              {folder.key === UNASSIGNED_SUBJECT_KEY ? <Inbox size={14} /> : <Folder size={14} />}
              <span style={{ flex: 1 }}>{folder.name}</span>
              <Text type="supporting" as="span">
                {folder.paperCount}
              </Text>
            </button>
          ))}
        </aside>

        <section style={{ minWidth: 0 }}>
          <Stack gap={3}>
            <Stack direction="horizontal" gap={3} vAlign="center" justify="between">
              <Stack gap={0}>
                <Text type="large">{folderTitle}</Text>
                <Text type="supporting" color="secondary">
                  {filtered.length} 份试卷
                  {selectedKey && selectedKey !== UNASSIGNED_SUBJECT_KEY
                    ? ` · 科目代码 ${selectedFolder?.key || selectedKey}`
                    : ''}
                </Text>
              </Stack>
              <TextInput
                label="搜索"
                isLabelHidden
                placeholder="搜索标题 / 卷号 / 年份"
                value={search}
                onChange={setSearch}
                startIcon={<Search size={16} />}
                style={{ maxWidth: 280 }}
              />
            </Stack>

            <CrudTable
              loading={list.isLoading || subjects.list.isLoading}
              data={filtered}
              emptyTitle={emptyTitle}
              onEdit={(row) => navigate(contentPaths.alevelPaper(row.id))}
              onDelete={(id) => remove.mutateAsync(id)}
              extraActions={(row) => (
                <Button
                  label="录入题目"
                  icon={<FileEdit size={14} />}
                  variant="ghost"
                  size="sm"
                  isIconOnly
                  onClick={() => navigate(contentPaths.alevelPaperQuestions(row.id))}
                />
              )}
              columns={[
                { key: 'title', header: '标题', render: (row) => row.title || `试卷 #${row.id}` },
                ...(!selectedKey || selectedKey === UNASSIGNED_SUBJECT_KEY
                  ? [
                      {
                        key: 'subject',
                        header: '科目',
                        render: (row: AlevelPaperListItem) =>
                          alevelSubjectLabel(row.subject, folders),
                      },
                    ]
                  : []),
                { key: 'year', header: '年份', render: (row) => row.year ?? '-' },
                {
                  key: 'season',
                  header: '考季',
                  render: (row) =>
                    ALEVEL_SEASON_LABELS[row.season as keyof typeof ALEVEL_SEASON_LABELS] ||
                    row.season ||
                    '-',
                },
                { key: 'paper', header: '卷号', render: (row) => row.paperNumber || '-' },
                { key: 'qcount', header: '题量', render: (row) => row.questionCount ?? '-' },
                { key: 'diff', header: '难度', render: (row) => row.difficulty ?? '-' },
                {
                  key: 'free',
                  header: '免费',
                  render: (row) => (
                    <Badge
                      label={row.isFree ? '免费' : '付费'}
                      variant={row.isFree ? 'success' : 'neutral'}
                    />
                  ),
                },
              ]}
            />
          </Stack>
        </section>
      </div>

      <Dialog isOpen={dialogOpen} onOpenChange={() => setDialogOpen(false)} purpose="info">
        <Stack gap={4} padding={4} style={{ minWidth: 360 }}>
          <Text type="large">新增科目</Text>
          <Text type="supporting" color="secondary">
            会作为左侧一级文件夹。试卷里的科目代码建议用英文小写，例如 further_math。
          </Text>
          <TextInput
            label="科目名"
            value={newName}
            onChange={setNewName}
            placeholder="如：进阶数学"
          />
          <TextInput
            label="编码"
            value={newCode}
            onChange={setNewCode}
            placeholder="如：further_math"
          />
          {dialogError ? (
            <Text type="supporting" style={{ color: 'var(--geist-red-700)' }}>
              {dialogError}
            </Text>
          ) : null}
          <Stack direction="horizontal" gap={2} justify="end">
            <Button label="取消" variant="secondary" onClick={() => setDialogOpen(false)} />
            <Button
              label="确定"
              isDisabled={!newName.trim() || !newCode.trim()}
              isLoading={subjects.create.isPending}
              onClick={() => void handleCreateSubject()}
            />
          </Stack>
        </Stack>
      </Dialog>
    </Stack>
  );
}

function treeBtnStyle(active: boolean): CSSProperties {
  return {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    width: '100%',
    border: 0,
    background: active ? 'var(--geist-gray-100, #f2f2f2)' : 'transparent',
    borderRadius: 8,
    padding: '6px 8px',
    cursor: 'pointer',
    textAlign: 'left',
    font: 'inherit',
    fontSize: 13,
    color: 'var(--color-text-primary)',
  };
}
