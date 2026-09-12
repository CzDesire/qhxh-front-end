import { useEffect, useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import DOMPurify from 'dompurify';
import { Button, Heading, Stack, Text, Thinking, PDFViewer } from '@qhxh/ui';
import { ArrowLeft, Download, Heart } from 'lucide-react';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';
import {
  useJijingNode,
  useJijingPreview,
  useToggleJijingFavorite,
} from '../../features/ielts/hooks/useJijing';
import '../../features/ielts/jijing-library.css';

export default function JijingDetailPage() {
  const { jijingId = '', id = '' } = useParams();
  const nodeId = id || jijingId;
  const navigate = useNavigate();
  const node = useJijingNode(nodeId);
  const previewQ = useJijingPreview(node.data?.nodeType === 'folder' ? undefined : nodeId);
  const favorite = useToggleJijingFavorite();

  useEffect(() => {
    if (node.data?.nodeType === 'folder') {
      navigate(`/ielts/jijing/folder/${node.data.id}`, { replace: true });
    }
  }, [node.data, navigate]);

  const data = previewQ.data;
  const safeHtml = useMemo(() => {
    if (!data?.contentHtml) return '';
    return DOMPurify.sanitize(data.contentHtml, { USE_PROFILES: { html: true } });
  }, [data?.contentHtml]);

  const parentHref =
    data?.parentId && data.parentId > 0 ? `/ielts/jijing/folder/${data.parentId}` : '/ielts/jijing';

  if (node.isLoading || previewQ.isLoading) return <Thinking variant="page" />;
  if (!data && !node.data) {
    return (
      <IeltsPageShell>
        <Text>资料不存在</Text>
      </IeltsPageShell>
    );
  }

  const onDownload = () => {
    const url = data?.downloadUrl || data?.previewUrl;
    if (url) window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <IeltsPageShell maxWidth={960}>
      <div className="jijing-lib">
        <Link
          to={parentHref}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            color: 'var(--color-text-secondary)',
            textDecoration: 'none',
            fontSize: 14,
          }}
        >
          <ArrowLeft size={16} /> 返回目录
        </Link>

        <Stack direction="horizontal" hAlign="between" vAlign="start" wrap="wrap">
          <Stack gap={1}>
            <Heading level={1}>{data?.name || node.data?.name}</Heading>
            <Text type="supporting">
              {data?.nodeType === 'article' ? '文章' : data?.ext ? data.ext.toUpperCase() : '资料'}
              {data?.viewCount != null ? ` · 浏览 ${data.viewCount}` : ''}
            </Text>
          </Stack>
          <Stack direction="horizontal" gap={2}>
            {data?.nodeType !== 'folder' ? (
              <Button
                variant="secondary"
                label={data?.isFavorite ? '已收藏' : '收藏'}
                icon={
                  <Heart
                    size={16}
                    fill={data?.isFavorite ? 'var(--geist-red-700, #fc0035)' : 'transparent'}
                  />
                }
                onClick={() => favorite.mutate(data?.id || nodeId)}
              />
            ) : null}
            {data?.previewType && data.previewType !== 'article' ? (
              <Button label="下载" icon={<Download size={16} />} onClick={onDownload} />
            ) : null}
          </Stack>
        </Stack>

        <div className="jijing-lib-preview">
          {data?.previewType === 'pdf' && data.previewUrl ? (
            <PDFViewer url={data.previewUrl} />
          ) : data?.previewType === 'image' && data.previewUrl ? (
            <img
              src={data.previewUrl}
              alt={data.name}
              style={{ display: 'block', maxWidth: '100%', margin: '0 auto' }}
            />
          ) : data?.previewType === 'office' && data.previewUrl ? (
            <iframe
              className="jijing-lib-office"
              title={data.name}
              src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(data.previewUrl)}`}
            />
          ) : data?.previewType === 'article' ? (
            <div style={{ padding: 24, lineHeight: 1.75, fontSize: 16 }}>
              {safeHtml ? (
                <div dangerouslySetInnerHTML={{ __html: safeHtml }} />
              ) : (
                <Text type="supporting">暂无正文</Text>
              )}
            </div>
          ) : (
            <Stack gap={2} style={{ padding: 48, textAlign: 'center' }}>
              <Text type="body">该文件格式暂不支持在线预览</Text>
              <Button label="下载文件" onClick={onDownload} />
            </Stack>
          )}
        </div>
      </div>
    </IeltsPageShell>
  );
}
