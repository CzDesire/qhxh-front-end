import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Dialog,
  EmptyState,
  PDFViewer,
  Stack,
  Text,
  TextInput,
  Thinking,
} from '@qhxh/ui';
import type { JijingFolderTreeNode, JijingNode, JijingPreview } from '@qhxh/types';
import {
  ChevronRight,
  FileText,
  Folder,
  FolderPlus,
  Image as ImageIcon,
  Pencil,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { uploadOssFile } from '../../features/content/api/ossUpload';
import { PageHeader } from '../../features/content/components/PageHeader';
import {
  createJijingFile,
  createJijingFolder,
  deleteJijingNode,
  fetchJijingNodes,
  fetchJijingPreview,
  fetchJijingTree,
  moveJijingNode,
  renameJijingNode,
  searchJijingNodes,
} from './jijingLibraryApi';

const ACCEPT = '.pdf,.ppt,.pptx,.doc,.docx,.png,.jpg,.jpeg,.webp,.gif';

type DialogKind = 'folder' | 'rename' | 'move' | 'delete' | 'preview' | null;

function formatSize(bytes?: number | null) {
  if (bytes == null || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function extOf(name: string) {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
}

function typeLabel(node: JijingNode) {
  if (node.nodeType === 'folder') return '文件夹';
  if (node.nodeType === 'article') return '文章';
  return (node.ext || '文件').toUpperCase();
}

function NodeIcon({ node }: { node: JijingNode }) {
  if (node.nodeType === 'folder') return <Folder size={16} />;
  const ext = (node.ext || '').toLowerCase();
  if (['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext)) return <ImageIcon size={16} />;
  return <FileText size={16} />;
}

function flattenFolders(
  nodes: JijingFolderTreeNode[] | undefined,
  excludeId?: number,
  prefix = '',
): { value: string; label: string }[] {
  const out: { value: string; label: string }[] = [];
  for (const n of nodes || []) {
    if (n.id === excludeId) continue;
    const label = prefix ? `${prefix} / ${n.name}` : n.name;
    out.push({ value: String(n.id), label });
    out.push(...flattenFolders(n.children, excludeId, label));
  }
  return out;
}

export default function JijingLibraryPage() {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [parentId, setParentId] = useState(0);
  const [search, setSearch] = useState('');
  const [dialog, setDialog] = useState<DialogKind>(null);
  const [active, setActive] = useState<JijingNode | null>(null);
  const [nameDraft, setNameDraft] = useState('');
  const [moveTo, setMoveTo] = useState('0');
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const [preview, setPreview] = useState<JijingPreview | null>(null);

  const treeQ = useQuery({
    queryKey: ['admin', 'jijing', 'tree'],
    queryFn: fetchJijingTree,
  });
  const listingQ = useQuery({
    queryKey: ['admin', 'jijing', 'nodes', parentId, search],
    queryFn: () => (search.trim() ? searchJijingNodes(search.trim()) : fetchJijingNodes(parentId)),
  });

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ['admin', 'jijing'] });
  };

  const createFolder = useMutation({
    mutationFn: () => createJijingFolder(parentId, nameDraft),
    onSuccess: () => {
      setDialog(null);
      setNameDraft('');
      invalidate();
    },
    onError: (e: Error) => setError(e.message || '创建失败'),
  });
  const renameMut = useMutation({
    mutationFn: () => renameJijingNode(active!.id, nameDraft),
    onSuccess: () => {
      setDialog(null);
      invalidate();
    },
    onError: (e: Error) => setError(e.message || '重命名失败'),
  });
  const moveMut = useMutation({
    mutationFn: () => moveJijingNode(active!.id, Number(moveTo)),
    onSuccess: () => {
      setDialog(null);
      invalidate();
    },
    onError: (e: Error) => setError(e.message || '移动失败'),
  });
  const deleteMut = useMutation({
    mutationFn: () => deleteJijingNode(active!.id),
    onSuccess: () => {
      setDialog(null);
      setActive(null);
      invalidate();
    },
    onError: (e: Error) => setError(e.message || '删除失败'),
  });

  const rows = listingQ.data?.rows || [];
  const crumbs = listingQ.data?.breadcrumbs || [{ id: 0, name: '机经' }];
  const folderOptions = useMemo(
    () => [
      { value: '0', label: '机经（根目录）' },
      ...flattenFolders(treeQ.data, active?.nodeType === 'folder' ? active.id : undefined),
    ],
    [treeQ.data, active],
  );

  const openCreate = () => {
    setError(null);
    setNameDraft('');
    setDialog('folder');
  };
  const openRename = (node: JijingNode) => {
    setError(null);
    setActive(node);
    setNameDraft(node.name);
    setDialog('rename');
  };
  const openMove = (node: JijingNode) => {
    setError(null);
    setActive(node);
    setMoveTo(String(node.parentId ?? 0));
    setDialog('move');
  };
  const openDelete = (node: JijingNode) => {
    setError(null);
    setActive(node);
    setDialog('delete');
  };

  const openPreview = async (node: JijingNode) => {
    if (node.nodeType === 'folder') {
      setSearch('');
      setParentId(node.id);
      return;
    }
    setError(null);
    setActive(node);
    setPreview(null);
    setDialog('preview');
    try {
      setPreview(await fetchJijingPreview(node.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : '预览失败');
    }
  };

  const onUpload = async (files: FileList | null) => {
    if (!files?.length) return;
    setError(null);
    try {
      for (const file of Array.from(files)) {
        setUploading(file.name);
        const result = await uploadOssFile(file);
        await createJijingFile({
          parentId,
          name: file.name,
          ossId: result.ossId,
          fileUrl: result.url,
          fileSize: file.size,
          mimeType: file.type,
          ext: extOf(file.name),
        });
      }
      invalidate();
    } catch (e) {
      setError(e instanceof Error ? e.message : '上传失败');
    } finally {
      setUploading(null);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="机经资料库"
        description="自定义目录，上传 PDF / PPT / Word，学员端按文件夹浏览并在线预览"
        createLabel="新建文件夹"
        onCreate={openCreate}
        extra={
          <Button
            label={uploading ? `上传中 ${uploading}` : '上传文件'}
            icon={<Upload size={16} />}
            variant="secondary"
            isDisabled={Boolean(uploading) || Boolean(search.trim())}
            isLoading={Boolean(uploading)}
            onClick={() => fileRef.current?.click()}
          />
        }
      />
      <input
        ref={fileRef}
        type="file"
        hidden
        multiple
        accept={ACCEPT}
        onChange={(e) => void onUpload(e.target.files)}
      />

      <TextInput
        label="搜索"
        isLabelHidden
        placeholder="搜索文件或文件夹名称"
        value={search}
        onChange={setSearch}
        startIcon={<Search size={16} />}
        style={{ maxWidth: 384 }}
      />

      {error && dialog == null ? (
        <Text type="supporting" style={{ color: 'var(--geist-red-700)' }}>
          {error}
        </Text>
      ) : null}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(180px, 240px) 1fr',
          gap: 16,
          alignItems: 'start',
        }}
        className="jijing-admin-grid"
      >
        <aside
          style={{
            border: '1px solid var(--color-border)',
            borderRadius: 12,
            background: 'var(--color-background-surface)',
            padding: 8,
            minHeight: 320,
          }}
        >
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setParentId(0);
            }}
            style={treeBtnStyle(parentId === 0 && !search)}
          >
            <Folder size={14} /> 全部机经
          </button>
          <FolderTree
            nodes={treeQ.data || []}
            activeId={search ? undefined : parentId}
            onSelect={(id) => {
              setSearch('');
              setParentId(id);
            }}
          />
        </aside>

        <section
          style={{
            border: '1px solid var(--color-border)',
            borderRadius: 12,
            background: 'var(--color-background-surface)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 4,
              alignItems: 'center',
              padding: '10px 14px',
              borderBottom: '1px solid var(--color-border)',
            }}
          >
            {(search.trim() ? [{ id: 0, name: `搜索「${search.trim()}」` }] : crumbs).map(
              (c, i, arr) => (
                <span
                  key={`${c.id}-${c.name}`}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                >
                  {i > 0 ? <ChevronRight size={12} /> : null}
                  <button
                    type="button"
                    disabled={search.trim() !== '' || i === arr.length - 1}
                    onClick={() => setParentId(c.id)}
                    style={{
                      border: 0,
                      background: 'transparent',
                      cursor: i === arr.length - 1 || search.trim() ? 'default' : 'pointer',
                      color:
                        i === arr.length - 1
                          ? 'var(--color-text-primary)'
                          : 'var(--geist-blue-700, #006bff)',
                      fontSize: 13,
                      padding: 0,
                    }}
                  >
                    {c.name}
                  </button>
                </span>
              ),
            )}
          </div>

          {listingQ.isLoading ? (
            <div style={{ padding: 48, display: 'flex', justifyContent: 'center' }}>
              <Thinking label="加载目录…" />
            </div>
          ) : rows.length === 0 ? (
            <div style={{ padding: 32 }}>
              <EmptyState
                title={search.trim() ? '没有匹配的资料' : '此文件夹是空的'}
                description={search.trim() ? '换个关键词试试' : '新建文件夹或上传 PDF / PPT / Word'}
              />
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
              <thead>
                <tr style={{ textAlign: 'left', color: 'var(--color-text-secondary)' }}>
                  <th style={th}>名称</th>
                  <th style={th}>类型</th>
                  <th style={th}>大小</th>
                  <th style={th}>浏览</th>
                  <th style={{ ...th, width: 160 }}>操作</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} style={{ borderTop: '1px solid var(--color-border)' }}>
                    <td style={td}>
                      <button
                        type="button"
                        onClick={() => void openPreview(row)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 8,
                          border: 0,
                          background: 'transparent',
                          cursor: 'pointer',
                          color: 'inherit',
                          font: 'inherit',
                          textAlign: 'left',
                        }}
                      >
                        <NodeIcon node={row} />
                        <span>{row.name}</span>
                      </button>
                    </td>
                    <td style={td}>
                      <Badge label={typeLabel(row)} variant="neutral" />
                    </td>
                    <td style={td}>{row.nodeType === 'folder' ? '—' : formatSize(row.fileSize)}</td>
                    <td style={td}>{row.nodeType === 'folder' ? '—' : (row.viewCount ?? 0)}</td>
                    <td style={td}>
                      <Stack direction="horizontal" gap={1}>
                        <Button
                          label="重命名"
                          isIconOnly
                          size="sm"
                          variant="ghost"
                          icon={<Pencil size={14} />}
                          onClick={() => openRename(row)}
                        />
                        <Button
                          label="移动"
                          isIconOnly
                          size="sm"
                          variant="ghost"
                          icon={<FolderPlus size={14} />}
                          onClick={() => openMove(row)}
                        />
                        <Button
                          label="删除"
                          isIconOnly
                          size="sm"
                          variant="ghost"
                          icon={<Trash2 size={14} />}
                          onClick={() => openDelete(row)}
                        />
                      </Stack>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>

      <Dialog
        isOpen={dialog === 'folder' || dialog === 'rename'}
        onOpenChange={() => setDialog(null)}
        purpose="info"
      >
        <Stack gap={4} padding={4} style={{ minWidth: 360 }}>
          <Text type="large">{dialog === 'folder' ? '新建文件夹' : '重命名'}</Text>
          <TextInput
            label="名称"
            value={nameDraft}
            onChange={setNameDraft}
            placeholder={dialog === 'folder' ? '例如 2026年1-4月' : ''}
          />
          {error ? (
            <Text type="supporting" style={{ color: 'var(--geist-red-700)' }}>
              {error}
            </Text>
          ) : null}
          <Stack direction="horizontal" gap={2} justify="end">
            <Button label="取消" variant="secondary" onClick={() => setDialog(null)} />
            <Button
              label="确定"
              isDisabled={!nameDraft.trim()}
              isLoading={createFolder.isPending || renameMut.isPending}
              onClick={() => (dialog === 'folder' ? createFolder.mutate() : renameMut.mutate())}
            />
          </Stack>
        </Stack>
      </Dialog>

      <Dialog isOpen={dialog === 'move'} onOpenChange={() => setDialog(null)} purpose="info">
        <Stack gap={4} padding={4} style={{ minWidth: 360 }}>
          <Text type="large">移动到</Text>
          <Text type="supporting">{active?.name}</Text>
          <select
            aria-label="目标文件夹"
            value={moveTo}
            onChange={(e) => setMoveTo(e.target.value)}
            style={{
              height: 36,
              borderRadius: 8,
              border: '1px solid var(--color-border)',
              paddingInline: 10,
            }}
          >
            {folderOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          {error ? (
            <Text type="supporting" style={{ color: 'var(--geist-red-700)' }}>
              {error}
            </Text>
          ) : null}
          <Stack direction="horizontal" gap={2} justify="end">
            <Button label="取消" variant="secondary" onClick={() => setDialog(null)} />
            <Button label="移动" isLoading={moveMut.isPending} onClick={() => moveMut.mutate()} />
          </Stack>
        </Stack>
      </Dialog>

      <Dialog isOpen={dialog === 'delete'} onOpenChange={() => setDialog(null)} purpose="info">
        <Stack gap={4} padding={4} style={{ minWidth: 360 }}>
          <Text type="large">确认删除</Text>
          <Text type="supporting">
            {active?.nodeType === 'folder'
              ? `删除文件夹「${active?.name}」。非空文件夹无法删除。`
              : `删除「${active?.name}」，此操作不可撤销。`}
          </Text>
          {error ? (
            <Text type="supporting" style={{ color: 'var(--geist-red-700)' }}>
              {error}
            </Text>
          ) : null}
          <Stack direction="horizontal" gap={2} justify="end">
            <Button label="取消" variant="secondary" onClick={() => setDialog(null)} />
            <Button
              label="删除"
              variant="destructive"
              isLoading={deleteMut.isPending}
              onClick={() => deleteMut.mutate()}
            />
          </Stack>
        </Stack>
      </Dialog>

      <Dialog isOpen={dialog === 'preview'} onOpenChange={() => setDialog(null)} purpose="info">
        <Stack gap={3} padding={4} style={{ minWidth: 'min(720px, 92vw)', maxWidth: 840 }}>
          <Text type="large">{active?.name}</Text>
          {error && !preview ? (
            <Text type="supporting" style={{ color: 'var(--geist-red-700)' }}>
              {error}
            </Text>
          ) : !preview ? (
            <Thinking label="加载预览…" />
          ) : preview.previewType === 'pdf' && preview.previewUrl ? (
            <div style={{ maxHeight: '70vh', overflow: 'auto' }}>
              <PDFViewer url={preview.previewUrl} />
            </div>
          ) : preview.previewType === 'image' && preview.previewUrl ? (
            <img
              src={preview.previewUrl}
              alt={preview.name}
              style={{ maxWidth: '100%', maxHeight: '70vh', objectFit: 'contain' }}
            />
          ) : preview.previewType === 'office' && preview.previewUrl ? (
            <iframe
              title={preview.name}
              src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(preview.previewUrl)}`}
              style={{ width: '100%', height: '70vh', border: 0 }}
            />
          ) : preview.previewType === 'article' ? (
            <div
              style={{ lineHeight: 1.7, maxHeight: '70vh', overflow: 'auto' }}
              dangerouslySetInnerHTML={{ __html: preview.contentHtml || '<p>暂无正文</p>' }}
            />
          ) : (
            <Text type="supporting">该格式暂不支持在线预览</Text>
          )}
          <Stack direction="horizontal" justify="end">
            <Button label="关闭" variant="secondary" onClick={() => setDialog(null)} />
          </Stack>
        </Stack>
      </Dialog>
    </Stack>
  );
}

function FolderTree({
  nodes,
  activeId,
  onSelect,
  depth = 0,
}: {
  nodes: JijingFolderTreeNode[];
  activeId?: number;
  onSelect: (id: number) => void;
  depth?: number;
}) {
  return (
    <>
      {nodes.map((n) => (
        <div key={n.id}>
          <button
            type="button"
            onClick={() => onSelect(n.id)}
            style={{ ...treeBtnStyle(activeId === n.id), paddingLeft: 8 + depth * 14 }}
          >
            <Folder size={14} /> {n.name}
          </button>
          {n.children?.length ? (
            <FolderTree
              nodes={n.children}
              activeId={activeId}
              onSelect={onSelect}
              depth={depth + 1}
            />
          ) : null}
        </div>
      ))}
    </>
  );
}

const th: CSSProperties = { padding: '10px 14px', fontWeight: 550, fontSize: 12 };
const td: CSSProperties = { padding: '10px 14px' };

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
