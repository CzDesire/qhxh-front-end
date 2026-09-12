import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Badge, Button, EmptyState, Heading, Stack, Text, TextInput, Thinking } from '@qhxh/ui';
import { ChevronRight, FileText, Folder, Heart, Image as ImageIcon, Search } from 'lucide-react';
import type { JijingFolderTreeNode, JijingNode } from '@qhxh/types';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';
import {
  useJijingNodes,
  useJijingTree,
  useToggleJijingFavorite,
} from '../../features/ielts/hooks/useJijing';
import '../../features/ielts/jijing-library.css';

function formatSize(bytes?: number | null) {
  if (bytes == null || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function NodeIcon({ node }: { node: JijingNode }) {
  if (node.nodeType === 'folder') return <Folder size={18} />;
  const ext = (node.ext || '').toLowerCase();
  if (['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext)) return <ImageIcon size={18} />;
  return <FileText size={18} />;
}

function typeLabel(node: JijingNode) {
  if (node.nodeType === 'folder') return '文件夹';
  if (node.nodeType === 'article') return '文章';
  return (node.ext || '文件').toUpperCase();
}

export default function JijingListPage() {
  const navigate = useNavigate();
  const { folderId } = useParams();
  const parentId = folderId ? Number(folderId) : 0;
  const [search, setSearch] = useState('');
  const tree = useJijingTree();
  const listing = useJijingNodes(Number.isFinite(parentId) ? parentId : 0, search);
  const favorite = useToggleJijingFavorite();

  const rows = listing.data?.rows || [];
  const crumbs = listing.data?.breadcrumbs || [{ id: 0, name: '机经' }];
  const activeId = search.trim() ? undefined : parentId || 0;

  const openNode = (node: JijingNode) => {
    if (node.nodeType === 'folder') {
      setSearch('');
      navigate(`/ielts/jijing/folder/${node.id}`);
      return;
    }
    navigate(`/ielts/jijing/preview/${node.id}`);
  };

  return (
    <IeltsPageShell>
      <div className="jijing-lib">
        <Stack gap={2}>
          <Heading level={1}>机经资料库</Heading>
          <Text type="supporting">按文件夹浏览考试回忆与资料，支持 PDF / PPT / Word 在线预览</Text>
        </Stack>

        <TextInput
          label="搜索"
          isLabelHidden
          placeholder="搜索资料名称"
          value={search}
          onChange={setSearch}
          startIcon={<Search size={16} />}
          style={{ maxWidth: 400 }}
        />

        <div className="jijing-lib-layout">
          <aside className="jijing-lib-tree">
            <button
              type="button"
              className={`jijing-lib-tree-btn${activeId === 0 ? ' active' : ''}`}
              onClick={() => {
                setSearch('');
                navigate('/ielts/jijing');
              }}
            >
              <Folder size={14} /> 全部机经
            </button>
            <FolderTree
              nodes={tree.data || []}
              activeId={activeId}
              onSelect={(id) => {
                setSearch('');
                navigate(id ? `/ielts/jijing/folder/${id}` : '/ielts/jijing');
              }}
            />
          </aside>

          <section className="jijing-lib-main">
            <div className="jijing-lib-crumbs">
              {(search.trim() ? [{ id: 0, name: `搜索「${search.trim()}」` }] : crumbs).map(
                (c, i, arr) => (
                  <span
                    key={`${c.id}-${c.name}`}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    {i > 0 ? <ChevronRight size={12} /> : null}
                    <button
                      type="button"
                      className={`jijing-lib-crumb${i === arr.length - 1 || search.trim() ? ' current' : ''}`}
                      onClick={() => {
                        if (search.trim() || i === arr.length - 1) return;
                        navigate(c.id ? `/ielts/jijing/folder/${c.id}` : '/ielts/jijing');
                      }}
                    >
                      {c.name}
                    </button>
                  </span>
                ),
              )}
            </div>

            {listing.isLoading ? (
              <div style={{ padding: 48, display: 'flex', justifyContent: 'center' }}>
                <Thinking label="加载机经…" />
              </div>
            ) : rows.length === 0 ? (
              <div style={{ padding: 32 }}>
                <EmptyState
                  title={search.trim() ? '没有匹配的资料' : '此文件夹是空的'}
                  description="管理员上传后将显示在这里"
                />
              </div>
            ) : (
              rows.map((row) => (
                <div key={row.id} className="jijing-lib-row" style={{ display: 'grid' }}>
                  <button type="button" className="jijing-lib-name" onClick={() => openNode(row)}>
                    <NodeIcon node={row} />
                    <span>{row.name}</span>
                  </button>
                  <Badge label={typeLabel(row)} />
                  <span className="jijing-lib-size">
                    <Text type="supporting">
                      {row.nodeType === 'folder' ? '' : formatSize(row.fileSize)}
                    </Text>
                  </span>
                  {row.nodeType === 'folder' ? (
                    <span className="jijing-lib-fav" />
                  ) : (
                    <Button
                      size="sm"
                      variant="ghost"
                      isIconOnly
                      label="收藏"
                      icon={
                        <Heart
                          size={16}
                          fill={row.isFavorite ? 'var(--geist-red-700, #fc0035)' : 'transparent'}
                          color={
                            row.isFavorite
                              ? 'var(--geist-red-700, #fc0035)'
                              : 'var(--color-text-secondary)'
                          }
                        />
                      }
                      onClick={() => favorite.mutate(row.id)}
                    />
                  )}
                </div>
              ))
            )}
          </section>
        </div>
      </div>
    </IeltsPageShell>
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
            className={`jijing-lib-tree-btn${activeId === n.id ? ' active' : ''}`}
            style={{ paddingLeft: 8 + depth * 14 }}
            onClick={() => onSelect(n.id)}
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
