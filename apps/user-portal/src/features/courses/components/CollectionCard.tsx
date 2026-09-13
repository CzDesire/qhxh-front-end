import { Link } from 'react-router-dom';
import { Layers } from 'lucide-react';
import { Badge, Stack, Text } from '@qhxh/ui';
import type { CourseCollectionSummary } from '../types';
import { stackCoverUrls } from '../hooks/useCourseCatalog';

interface CollectionCardProps {
  collection: CourseCollectionSummary;
}

export function CollectionCard({ collection }: CollectionCardProps) {
  const covers = stackCoverUrls(collection.previewCovers, collection.coverUrl);
  const episodeCount = collection.episodeCount ?? 0;
  const href =
    collection.firstCourseId != null
      ? `/courses/recorded/${collection.firstCourseId}?collection=${collection.id}`
      : `/courses?collection=${collection.id}`;

  return (
    <Link
      to={href}
      aria-label={`合集：${collection.title}，共 ${episodeCount} 集`}
      style={{ textDecoration: 'none', color: 'inherit', display: 'block', height: '100%' }}
      className="course-card-link"
    >
      <article
        className="course-card collection-card"
        style={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 14,
          overflow: 'hidden',
          backgroundColor: 'var(--color-background-surface)',
          border: '1px solid var(--color-border)',
          boxShadow: '0 1px 2px rgba(15, 15, 15, 0.04)',
        }}
      >
        <div className="collection-card-cover">
          <div className="collection-stack" aria-hidden="true">
            {covers.length === 0 ? (
              <>
                <span className="collection-stack-layer is-back collection-stack-fallback" />
                <span className="collection-stack-layer is-mid collection-stack-fallback" />
                <span className="collection-stack-layer is-front collection-stack-fallback" />
              </>
            ) : (
              covers
                .slice()
                .reverse()
                .map((src, index) => {
                  const depth = covers.length - 1 - index;
                  const layer = depth === 0 ? 'is-front' : depth === 1 ? 'is-mid' : 'is-back';
                  return (
                    <span key={`${src}-${layer}`} className={`collection-stack-layer ${layer}`}>
                      <img src={src} alt="" loading="lazy" />
                    </span>
                  );
                })
            )}
          </div>
          <span className="course-card-ep">{`${episodeCount} 集`}</span>
          <span className="collection-card-mark">
            <Layers size={12} />
            合集
          </span>
        </div>

        <Stack gap={2} style={{ padding: '14px 14px 16px', flex: 1 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <Badge
              label="合集"
              style={{ backgroundColor: 'var(--geist-amber-100)', color: 'var(--geist-amber-900)' }}
            />
          </div>

          <Text
            type="label"
            weight="semibold"
            maxLines={2}
            style={{ lineHeight: 1.4, minHeight: '2.8em' }}
          >
            {collection.title}
          </Text>

          <Text type="supporting" size="sm" color="secondary" maxLines={1}>
            {episodeCount > 0 ? `共 ${episodeCount} 集，点开连续播放` : '系列课程'}
          </Text>
        </Stack>
      </article>
    </Link>
  );
}
