import { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import DOMPurify from 'dompurify';
import { Badge, Button, Card, Heading, Stack, Text, Thinking } from '@qhxh/ui';
import { Heart } from 'lucide-react';
import { IELTS_SUBJECT_LABELS } from '@qhxh/types';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';
import { useJijingDetail, useToggleJijingFavorite } from '../../features/ielts/hooks/useJijing';

export default function JijingDetailPage() {
  const { jijingId = '' } = useParams();
  const navigate = useNavigate();
  const { data, isLoading } = useJijingDetail(jijingId);
  const favorite = useToggleJijingFavorite();

  const safeHtml = useMemo(() => {
    if (!data?.contentHtml) return '';
    return DOMPurify.sanitize(data.contentHtml, {
      USE_PROFILES: { html: true },
    });
  }, [data?.contentHtml]);

  if (isLoading) return <Thinking variant="page" />;
  if (!data) {
    return (
      <IeltsPageShell>
        <Text>机经不存在</Text>
      </IeltsPageShell>
    );
  }

  const tags = data.tags ?? [];
  const relatedSetIds = data.relatedSetIds ?? [];

  return (
    <IeltsPageShell maxWidth={800}>
      <Text type="supporting">
        <Link to="/ielts/jijing" style={{ color: 'var(--geist-blue-700, #006bff)' }}>
          机经
        </Link>
        {' / 详情'}
      </Text>
      <Stack direction="horizontal" hAlign="between" vAlign="start">
        <Stack gap={2}>
          <Heading level={1}>{data.title}</Heading>
          <Text type="supporting">
            {data.examDate} · {IELTS_SUBJECT_LABELS[data.subject]} · 浏览 {data.viewCount}
          </Text>
          {tags.length > 0 && (
            <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
              {tags.map((t) => (
                <Badge key={t} label={t} />
              ))}
            </Stack>
          )}
        </Stack>
        <Button
          variant="secondary"
          label={data.isFavorite ? '已收藏' : '收藏'}
          icon={
            <Heart
              size={16}
              fill={data.isFavorite ? 'var(--geist-red-700, #fc0035)' : 'transparent'}
            />
          }
          onClick={() => favorite.mutate(data.jijingId)}
        />
      </Stack>

      <Card padding={5}>
        {safeHtml ? (
          <div
            style={{ lineHeight: 1.75, fontSize: 16 }}
            dangerouslySetInnerHTML={{ __html: safeHtml }}
          />
        ) : (
          <Text type="supporting">{data.summary || '暂无正文'}</Text>
        )}
      </Card>

      {relatedSetIds.length > 0 && (
        <Card padding={4}>
          <Stack gap={3}>
            <Heading level={4}>相关真题</Heading>
            {relatedSetIds.map((id) => (
              <Button
                key={id}
                variant="secondary"
                label={`练习套题 ${id}`}
                onClick={() => navigate(`/ielts/practice/${id}`)}
              />
            ))}
          </Stack>
        </Card>
      )}
    </IeltsPageShell>
  );
}
