import { Check, Lock } from 'lucide-react';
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
    <aside className="course-episode-panel">
      <div className="course-episode-head">
        {collections && collections.length > 1 && onSelectCollection ? (
          <select
            aria-label="当前合集"
            value={collection.id}
            onChange={(e) => onSelectCollection(Number(e.target.value))}
          >
            {collections.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        ) : null}
        <div className="course-episode-title">{collection.title}</div>
        <span className="course-episode-count">
          {collection.episodeCount ?? collection.items.length} 集
        </span>
      </div>
      <div className="course-episode-list">
        {collection.items.map((ep) => {
          const active = ep.courseId === currentCourseId;
          return (
            <button
              key={ep.courseId}
              type="button"
              onClick={() => onSelectEpisode(ep)}
              className={`course-episode-item${active ? ' is-on' : ''}`}
            >
              <span className="course-episode-index">
                {ep.completed ? <Check size={14} /> : ep.episode}
              </span>
              {ep.coverUrl ? (
                <img src={ep.coverUrl} alt="" className="course-episode-thumb" />
              ) : (
                <span className="course-episode-thumb is-empty">
                  {!ep.hasVideo ? <Lock size={12} /> : null}
                </span>
              )}
              <span>
                <span
                  style={{
                    display: 'block',
                    fontSize: 13,
                    fontWeight: active ? 600 : 500,
                    lineHeight: 1.35,
                  }}
                >
                  {ep.title}
                </span>
                <span
                  style={{
                    display: 'block',
                    marginTop: 2,
                    fontSize: 12,
                    color: 'var(--shell-muted, #656565)',
                  }}
                >
                  {formatDuration(ep.videoDuration) || (ep.hasVideo ? '录播' : '待上传')}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
