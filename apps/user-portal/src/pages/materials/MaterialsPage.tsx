import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Download, Eye, FileText, Film } from 'lucide-react';
import { useAuthStore } from '@qhxh/auth';
import { Text, Thinking } from '@qhxh/ui';
import {
  fetchMaterialDownload,
  fetchMaterials,
  type MaterialApiItem,
} from '../../features/materials/api';
import { BusinessError } from '@qhxh/api';

function formatSize(bytes?: number | null): string {
  if (bytes == null || bytes <= 0) return '';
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
    <div className="shell-page">
      <style>{`
        .materials-lede {
          margin: 10px 0 28px;
          max-width: 34em;
          font-size: 15px;
          line-height: 1.65;
          color: var(--shell-muted);
        }
        .materials-row {
          display: flex;
          flex-wrap: wrap;
          gap: 16px;
          align-items: center;
          justify-content: space-between;
          padding: 16px 18px;
          border-radius: var(--shell-radius);
          border: 1px solid var(--shell-hairline-strong);
          background: var(--shell-surface);
        }
        .materials-row + .materials-row { margin-top: 8px; }
        .materials-icon {
          width: 40px;
          height: 40px;
          border-radius: var(--shell-radius);
          background: var(--shell-paper);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          color: var(--shell-ink);
        }
        .materials-mark {
          font-size: 12px;
          color: var(--shell-muted);
        }
        .materials-actions { display: flex; gap: 8px; flex-wrap: wrap; }
      `}</style>
      <div className="shell-kicker">
        <i /> 教辅
      </div>
      <h1 className="shell-display">教辅资料</h1>
      <p className="materials-lede">在线预览讲义与视频。付费资料下载需开通完整练习。</p>

      {msg ? (
        <Text type="supporting" style={{ color: 'var(--shell-danger)', marginBottom: 16 }}>
          {msg}
        </Text>
      ) : null}

      {loading ? (
        <Thinking label="加载中…" />
      ) : rows.length === 0 ? (
        <div className="shell-empty">
          <div className="shell-kicker">
            <i /> 教辅
          </div>
          <h2>暂无资料</h2>
          <p>管理员上传后将显示在此列表。</p>
        </div>
      ) : (
        <div>
          {rows.map((m) => {
            const isVideo = (m.category || '').toLowerCase().includes('video');
            const size = formatSize(m.fileSize);
            return (
              <article key={m.id} className="materials-row">
                <div style={{ display: 'flex', gap: 12, alignItems: 'center', minWidth: 0 }}>
                  <div className="materials-icon">
                    {isVideo ? <Film size={18} /> : <FileText size={18} />}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <Text type="label" weight="semibold" maxLines={1}>
                      {m.title}
                    </Text>
                    <div
                      style={{
                        display: 'flex',
                        gap: 8,
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        marginTop: 4,
                      }}
                    >
                      {m.category ? <span className="materials-mark">{m.category}</span> : null}
                      <span className="materials-mark">
                        {m.needPaid === 1 ? '会员下载' : '免费'}
                      </span>
                      {size ? <span className="materials-mark">{size}</span> : null}
                    </div>
                  </div>
                </div>
                <div className="materials-actions">
                  <Link
                    to={`/materials/${m.id}`}
                    className="shell-cta shell-cta-sm shell-cta-ghost"
                  >
                    <Eye size={14} /> 预览
                  </Link>
                  <button
                    type="button"
                    className="shell-cta shell-cta-sm"
                    onClick={() => void onDownload(m.id)}
                  >
                    <Download size={14} /> 下载
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
