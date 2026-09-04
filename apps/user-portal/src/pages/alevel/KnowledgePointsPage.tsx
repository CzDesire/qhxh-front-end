import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button, EmptyState, Text, Thinking } from '@qhxh/ui';
import { Heading } from '@astryxdesign/core/Heading';
import { AlevelPageShell } from '../../features/alevel/components/AlevelPageShell';
import { useAlevelKnowledgePoints } from '../../features/alevel/hooks/useAlevelKnowledgePoints';
import { useAlevelSubjects } from '../../features/alevel/hooks/useAlevelSubjects';
import { subjectLabel } from '../../features/alevel/utils/labels';
import type { AlevelKnowledgeNode } from '@qhxh/types';
import '../../features/alevel/alevel.css';

function KnowledgeNodeList({
  nodes,
  activeId,
  onSelect,
  depth = 0,
}: {
  nodes: AlevelKnowledgeNode[];
  activeId?: string;
  onSelect: (node: AlevelKnowledgeNode) => void;
  depth?: number;
}) {
  return (
    <div className={depth > 0 ? 'alevel-kp-children' : undefined}>
      {nodes.map((node) => (
        <div key={node.id}>
          <button
            type="button"
            className={`alevel-kp-node${activeId === node.id ? ' active' : ''}`}
            onClick={() => onSelect(node)}
          >
            <span>{node.name}</span>
            <span style={{ fontSize: 12, opacity: 0.7 }}>{node.questionCount}</span>
          </button>
          {node.children && node.children.length > 0 && (
            <KnowledgeNodeList
              nodes={node.children}
              activeId={activeId}
              onSelect={onSelect}
              depth={depth + 1}
            />
          )}
        </div>
      ))}
    </div>
  );
}

function findNode(nodes: AlevelKnowledgeNode[], id: string): AlevelKnowledgeNode | undefined {
  for (const n of nodes) {
    if (n.id === id) return n;
    if (n.children) {
      const found = findNode(n.children, id);
      if (found) return found;
    }
  }
  return undefined;
}

export default function KnowledgePointsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: subjects = [], isLoading: subjectsLoading } = useAlevelSubjects();
  const requested = searchParams.get('subject') || '';
  const subject = subjects.find((s) => s.id === requested)?.id || subjects[0]?.id || '';
  const { data: tree = [], isLoading } = useAlevelKnowledgePoints(subject);
  const [activeId, setActiveId] = useState<string | undefined>();

  const activeNode = useMemo(() => {
    if (!activeId) return tree[0];
    return findNode(tree, activeId) ?? tree[0];
  }, [tree, activeId]);

  return (
    <AlevelPageShell>
      <div className="alevel-hero">
        <div>
          <div className="alevel-kicker">Knowledge Map</div>
          <Heading level={1}>A-Level 知识点体系</Heading>
          <p className="alevel-hero-desc">树形浏览考纲知识点，查看掌握度与关联题目</p>
        </div>
        <Button variant="ghost" size="sm" label="返回" onClick={() => navigate('/alevel')} />
      </div>

      {subjects.length > 0 ? (
        <div className="alevel-chip-row" role="tablist" aria-label="科目">
          {subjects.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={subject === item.id}
              className={`alevel-chip${subject === item.id ? ' active' : ''}`}
              onClick={() => {
                setSearchParams({ subject: item.id }, { replace: true });
                setActiveId(undefined);
              }}
            >
              {item.name || subjectLabel(item.id)}
            </button>
          ))}
        </div>
      ) : null}

      {subjectsLoading || isLoading ? (
        <Thinking variant="inline" label="加载知识点…" />
      ) : subjects.length === 0 ? (
        <EmptyState title="暂无已上架科目" description="管理端上传试卷后，对应科目会出现在这里" />
      ) : tree.length === 0 ? (
        <EmptyState title="暂无知识点" description="该科目知识点尚未配置" />
      ) : (
        <div className="alevel-kp-layout">
          <aside className="alevel-kp-tree">
            <div className="alevel-section-title">知识点树</div>
            <KnowledgeNodeList
              nodes={tree}
              activeId={activeNode?.id}
              onSelect={(n) => setActiveId(n.id)}
            />
          </aside>
          <section className="alevel-kp-detail">
            {activeNode ? (
              <>
                <Heading level={3} style={{ marginTop: 0 }}>
                  {activeNode.name}
                </Heading>
                <Text type="body" color="secondary" style={{ lineHeight: 1.6, marginTop: 8 }}>
                  {activeNode.description || '暂无详细描述。可从关联题目开始练习。'}
                </Text>
                <div style={{ marginTop: 16, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <span className="alevel-tag muted">{activeNode.questionCount} 道关联题</span>
                  {typeof activeNode.mastery === 'number' && (
                    <span className="alevel-tag success">掌握度 {activeNode.mastery}%</span>
                  )}
                </div>
                {typeof activeNode.mastery === 'number' && (
                  <div style={{ marginTop: 16 }}>
                    <div className="alevel-section-title">掌握度</div>
                    <div
                      style={{
                        height: 8,
                        borderRadius: 999,
                        background: '#f2f2f2',
                        overflow: 'hidden',
                        marginTop: 8,
                      }}
                    >
                      <div
                        style={{
                          width: `${activeNode.mastery}%`,
                          height: '100%',
                          background:
                            activeNode.mastery >= 80
                              ? 'var(--geist-green-700, #28a948)'
                              : activeNode.mastery >= 60
                                ? 'var(--geist-amber-700, #ffae00)'
                                : 'var(--geist-red-700, #fc0035)',
                        }}
                      />
                    </div>
                  </div>
                )}
                <div style={{ marginTop: 20 }}>
                  <Button
                    label="练习相关真题"
                    onClick={() => navigate(`/alevel/practice?subject=${subject}`)}
                  />
                </div>
              </>
            ) : (
              <EmptyState title="请选择知识点" description="从左侧树中选择节点查看详情" />
            )}
          </section>
        </div>
      )}
    </AlevelPageShell>
  );
}
