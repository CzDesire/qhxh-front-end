import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Download } from 'lucide-react';
import { useAuthStore } from '@qhxh/auth';
import { Stack, Text, Thinking, VideoPlayer, PDFViewer } from '@qhxh/ui';
import {
  fetchMaterialDownload,
  fetchMaterialPreview,
  type MaterialPreview,
} from '../../features/materials/api';
import { BusinessError, UnauthorizedError } from '@qhxh/api';

export default function MaterialPreviewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const token = useAuthStore((s) => s.accessToken);
  const hydrated = useAuthStore((s) => s.hydrated);

  const [preview, setPreview] = useState<MaterialPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    if (!token) {
      navigate(`/login?return_url=${encodeURIComponent(`/materials/${id}`)}`);
      return;
    }
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    fetchMaterialPreview(id)
      .then((p) => {
        if (!cancelled) setPreview(p);
      })
      .catch((e) => {
        if (cancelled) return;
        if (e instanceof UnauthorizedError) {
          navigate(`/login?return_url=${encodeURIComponent(`/materials/${id}`)}`);
          return;
        }
        setError(e instanceof BusinessError ? e.message : '预览加载失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, token, hydrated, navigate]);

  const onDownload = async () => {
    if (!id) return;
    try {
      const d = await fetchMaterialDownload(id);
      window.open(d.fileUrl, '_blank', 'noopener,noreferrer');
    } catch (e) {
      setError(e instanceof BusinessError ? e.message : '下载失败，可能需要会员权限');
    }
  };

  if (!hydrated || loading) {
    return (
      <div className="shell-page" style={{ display: 'flex', justifyContent: 'center' }}>
        <Thinking variant="page" label="加载中…" />
      </div>
    );
  }

  return (
    <div className="shell-page" style={{ maxWidth: 960 }}>
      <Link
        to="/materials"
        className="shell-link"
        style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 16 }}
      >
        <ArrowLeft size={16} /> 返回资料列表
      </Link>

      {error && !preview ? (
        <div className="shell-empty">
          <h2>无法预览</h2>
          <p>{error}</p>
          <button
            type="button"
            className="shell-cta shell-cta-ghost"
            onClick={() => navigate('/materials')}
          >
            返回
          </button>
        </div>
      ) : preview ? (
        <Stack gap={4}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 12,
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <h1 className="shell-display" style={{ fontSize: 'clamp(28px, 4vw, 40px)' }}>
              {preview.title}
            </h1>
            <button
              type="button"
              className="shell-cta shell-cta-sm"
              onClick={() => void onDownload()}
            >
              <Download size={16} /> 下载
            </button>
          </div>
          {error ? (
            <Text type="supporting" style={{ color: 'var(--shell-danger)' }}>
              {error}
            </Text>
          ) : null}
          {preview.type === 'video' && preview.previewUrl ? (
            <VideoPlayer src={preview.previewUrl} autoPlay={false} />
          ) : preview.type === 'pdf' && preview.previewUrl ? (
            <PDFViewer url={preview.previewUrl} />
          ) : (
            <div className="shell-empty">
              <h2>暂不支持在线预览</h2>
              <p>可以下载后用本机软件打开。</p>
              <button type="button" className="shell-cta" onClick={() => void onDownload()}>
                下载文件
              </button>
            </div>
          )}
        </Stack>
      ) : null}
    </div>
  );
}
