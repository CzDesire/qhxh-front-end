import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Download, Eye, FileText, Film } from 'lucide-react';
import { useAuthStore } from '@qhxh/auth';
import { Badge, Button, EmptyState, Heading, Stack, Text, Thinking } from '@qhxh/ui';
import {
  fetchMaterialDownload,
  fetchMaterials,
  type MaterialApiItem,
} from '../../features/materials/api';
import { BusinessError } from '@qhxh/api';

function formatSize(bytes?: number | null): string {
  if (bytes == null || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function MaterialsPage() {
  const navigate = useNavigate();
  const token = useAuthStore((s) => s.accessToken);
  const [rows, setRows] = useState<MaterialApiItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchMaterials()
      .then((list) => {
        if (!cancelled) setRows(list);
      })
      .catch(() => {
        if (!cancelled) setRows([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const onDownload = async (id: number) => {
    if (!token) {
      navigate(`/login?return_url=${encodeURIComponent('/materials')}`);
      return;
    }
    try {
      const d = await fetchMaterialDownload(id);
      window.open(d.fileUrl, '_blank', 'noopener,noreferrer');
      setMsg(null);
    } catch (e) {
      setMsg(e instanceof BusinessError ? e.message : '下载失败');
    }
  };

  return (
    <Stack
      gap={5}
      style={{ maxWidth: 960, margin: '0 auto', padding: 'var(--spacing-8) var(--spacing-6)' }}
    >
      <Stack gap={2}>
        <Heading level={1} style={{ fontSize: 'clamp(24px, 3vw, 32px)' }}>
          教辅资料
        </Heading>
        <Text type="body" color="secondary">
          在线预览 PDF / 视频，付费资料下载需会员权限
        </Text>
      </Stack>

      {msg ? (
        <Text type="supporting" style={{ color: 'var(--geist-red-700)' }}>
          {msg}
        </Text>
      ) : null}

      {loading ? (
        <Thinking label="加载资料…" />
      ) : rows.length === 0 ? (
        <EmptyState title="暂无资料" description="管理员上传后将显示在此列表" />
      ) : (
        <Stack gap={3}>
          {rows.map((m) => {
            const isVideo = (m.category || '').toLowerCase().includes('video');
            return (
              <article
                key={m.id}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 16,
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: 'var(--spacing-4)',
                  borderRadius: 12,
                  border: '1px solid var(--color-border)',
                  background: 'var(--color-background-surface)',
                }}
              >
                <div style={{ display: 'flex', gap: 12, alignItems: 'center', minWidth: 0 }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 10,
                      background: 'var(--geist-gray-100)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {isVideo ? <Film size={18} /> : <FileText size={18} />}
                  </div>
                  <Stack gap={1} style={{ minWidth: 0 }}>
                    <Text type="label" weight="semibold" maxLines={1}>
                      {m.title}
                    </Text>
                    <div
                      style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}
                    >
                      {m.category ? (
                        <Badge label={m.category} style={{ background: 'var(--geist-gray-100)' }} />
                      ) : null}
                      {m.needPaid === 1 ? (
                        <Badge
                          label="会员下载"
                          style={{
                            background: 'var(--geist-amber-100)',
                            color: 'var(--geist-amber-900)',
                          }}
                        />
                      ) : (
                        <Badge
                          label="免费下载"
                          style={{
                            background: 'var(--geist-blue-100)',
                            color: 'var(--geist-blue-800)',
                          }}
                        />
                      )}
                      <Text type="supporting" color="secondary" size="sm">
                        {formatSize(m.fileSize)}
                      </Text>
                    </div>
                  </Stack>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <Link to={`/materials/${m.id}`} style={{ textDecoration: 'none' }}>
                    <Button label="预览" variant="secondary" size="sm" icon={<Eye size={14} />} />
                  </Link>
                  <Button
                    label="下载"
                    variant="primary"
                    size="sm"
                    icon={<Download size={14} />}
                    onClick={() => void onDownload(m.id)}
                  />
                </div>
              </article>
            );
          })}
        </Stack>
      )}
    </Stack>
  );
}
