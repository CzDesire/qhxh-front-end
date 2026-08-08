import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Download } from 'lucide-react';
import { useAuthStore } from '@qhxh/auth';
import { Button, Heading, Stack, Text, Thinking, VideoPlayer, PDFViewer } from '@qhxh/ui';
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
      <div style={{ padding: 'var(--spacing-10)', display: 'flex', justifyContent: 'center' }}>
        <Thinking variant="page" label="加载预览…" />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: 'var(--spacing-6)' }}>
      <Link
        to="/materials"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          color: 'var(--color-text-secondary)',
          textDecoration: 'none',
          marginBottom: 16,
          fontSize: 14,
        }}
      >
        <ArrowLeft size={16} /> 返回资料列表
      </Link>

      {error && !preview ? (
        <Stack gap={3}>
          <Text type="body" color="secondary">
            {error}
          </Text>
          <Button label="返回" variant="secondary" onClick={() => navigate('/materials')} />
        </Stack>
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
            <Heading level={1} style={{ fontSize: 24 }}>
              {preview.title}
            </Heading>
            <Button
              label="下载"
              variant="primary"
              icon={<Download size={16} />}
              onClick={() => void onDownload()}
            />
          </div>
          {error ? (
            <Text type="supporting" style={{ color: 'var(--geist-red-700)' }}>
              {error}
            </Text>
          ) : null}
          {preview.type === 'video' && preview.previewUrl ? (
            <VideoPlayer src={preview.previewUrl} autoPlay={false} />
          ) : preview.type === 'pdf' && preview.previewUrl ? (
            <PDFViewer url={preview.previewUrl} />
          ) : (
            <Stack
              gap={2}
              style={{
                padding: 48,
                borderRadius: 12,
                border: '1px dashed var(--color-border)',
                textAlign: 'center',
              }}
            >
              <Text type="body">该文件格式暂不支持在线预览</Text>
              <Button label="下载文件" variant="primary" onClick={() => void onDownload()} />
            </Stack>
          )}
        </Stack>
      ) : null}
    </div>
  );
}
