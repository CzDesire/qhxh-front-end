import { useEffect, useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import DOMPurify from 'dompurify';
import { Stack, Text, Thinking, PDFViewer } from '@qhxh/ui';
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
        <div className="shell-empty">
          <div className="shell-kicker">
            <i /> 机经
          </div>
          <h2>资料不存在</h2>
          <p>可能已下架，或链接已失效。</p>
          <Link to="/ielts/jijing" className="shell-cta">
            返回目录
          </Link>
        </div>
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
        <Link to={parentHref} className="jijing-lib-back">
          <ArrowLeft size={16} /> 返回目录
        </Link>

        <Stack direction="horizontal" hAlign="between" vAlign="start" wrap="wrap">
          <Stack gap={1}>
            <h1 className="shell-display" style={{ fontSize: 'clamp(28px, 4vw, 40px)' }}>
              {data?.name || node.data?.name}
            </h1>
            <Text type="supporting">
              {data?.nodeType === 'article' ? '文章' : data?.ext ? data.ext.toUpperCase() : '资料'}
              {data?.viewCount != null ? ` · 浏览 ${data.viewCount}` : ''}
            </Text>
          </Stack>
          <div className="jijing-lib-actions">
            {data?.nodeType !== 'folder' ? (
              <button
                type="button"
                className="shell-cta shell-cta-sm shell-cta-ghost"
                onClick={() => favorite.mutate(data?.id || nodeId)}
              >
                <Heart size={16} fill={data?.isFavorite ? 'currentColor' : 'transparent'} />
                {data?.isFavorite ? '已收藏' : '收藏'}
              </button>
            ) : null}
            {data?.previewType && data.previewType !== 'article' ? (
              <button type="button" className="shell-cta shell-cta-sm" onClick={onDownload}>
                <Download size={16} /> 下载
              </button>
            ) : null}
          </div>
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
            <div className="shell-empty" style={{ padding: 48 }}>
              <h2>暂不支持在线预览</h2>
              <p>可以下载后用本机软件打开。</p>
              <button type="button" className="shell-cta" onClick={onDownload}>
                下载文件
              </button>
            </div>
          )}
        </div>
      </div>
    </IeltsPageShell>
  );
}
