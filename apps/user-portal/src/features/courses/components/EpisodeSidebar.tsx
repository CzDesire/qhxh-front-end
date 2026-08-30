import { Check, Lock } from 'lucide-react';
import { Text } from '@qhxh/ui';
import type { CourseCollectionDetail, CourseCollectionEpisode } from '../types';
import { formatDuration } from '../hooks/useCourseCatalog';

interface EpisodeSidebarProps {
  collection: CourseCollectionDetail;
  currentCourseId: number;
  collections?: Array<{ id: number; title: string }>;
  onSelectCollection?: (id: number) => void;
  onSelectEpisode: (episode: CourseCollectionEpisode) => void;
}

export function EpisodeSidebar({
  collection,
  currentCourseId,
  collections,
  onSelectCollection,
  onSelectEpisode,
}: EpisodeSidebarProps) {
  return (
    <aside
      className="course-episode-panel"
      style={{
        border: '1px solid var(--color-border)',
        borderRadius: 14,
        background: 'var(--color-background-surface)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        maxHeight: '70vh',
      }}
    >
      <div style={{ padding: '14px 16px 10px', borderBottom: '1px solid var(--color-border)' }}>
        {collections && collections.length > 1 && onSelectCollection ? (
          <select
            aria-label="当前合集"
            value={collection.id}
            onChange={(e) => onSelectCollection(Number(e.target.value))}
            style={{
              width: '100%',
              height: 36,
              marginBottom: 8,
              borderRadius: 8,
              border: '1px solid var(--color-border)',
              background: 'transparent',
              fontSize: 13,
            }}
          >
            {collections.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        ) : null}
        <Text type="label" weight="semibold">
          {collection.title}
        </Text>
        <Text
          type="supporting"
          size="sm"
          color="secondary"
          style={{ display: 'block', marginTop: 4 }}
        >
          {collection.episodeCount ?? collection.items.length} 集
        </Text>
      </div>
      <div style={{ overflowY: 'auto', padding: 8 }}>
        {collection.items.map((ep) => {
          const active = ep.courseId === currentCourseId;
          return (
            <button
              key={ep.courseId}
              type="button"
              onClick={() => onSelectEpisode(ep)}
              className="course-episode-item"
              style={{
                display: 'grid',
                gridTemplateColumns: '40px 64px 1fr',
                gap: 10,
                width: '100%',
                textAlign: 'left',
                padding: 8,
                border: 'none',
                borderRadius: 10,
                cursor: 'pointer',
                background: active ? 'var(--geist-gray-100)' : 'transparent',
                color: 'inherit',
              }}
            >
              <span
                style={{
                  fontSize: 12,
                  color: 'var(--color-text-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {ep.completed ? <Check size={14} /> : ep.episode}
              </span>
              {ep.coverUrl ? (
                <img
                  src={ep.coverUrl}
                  alt=""
                  style={{ width: 64, height: 36, objectFit: 'cover', borderRadius: 6 }}
                />
              ) : (
                <div
                  style={{
                    width: 64,
                    height: 36,
                    borderRadius: 6,
                    background: 'var(--color-background-muted)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {!ep.hasVideo ? <Lock size={12} /> : null}
                </div>
              )}
              <span>
                <Text
                  type="label"
                  size="sm"
                  maxLines={2}
                  style={{ fontWeight: active ? 650 : 500 }}
                >
                  {ep.title}
                </Text>
                <Text type="supporting" size="sm" color="secondary">
                  {formatDuration(ep.videoDuration) || (ep.hasVideo ? '录播' : '待上传')}
                </Text>
              </span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
