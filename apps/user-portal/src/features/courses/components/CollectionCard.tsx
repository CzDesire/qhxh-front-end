import { Link } from 'react-router-dom';
import { Layers } from 'lucide-react';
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
      className="course-card-link"
    >
      <article className="course-card collection-card">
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
          {episodeCount > 0 ? <span className="course-card-ep">{`${episodeCount} 集`}</span> : null}
          <span className="collection-card-mark">
            <Layers size={12} />
            合集
          </span>
        </div>

        <div className="course-card-body">
          <div className="course-marks">
            <span className="course-mark">合集</span>
            {episodeCount > 0 ? <span className="course-mark">{episodeCount} 集</span> : null}
          </div>
          <div className="course-card-title">{collection.title}</div>
          <div className="course-card-meta">
            {episodeCount > 0 ? `共 ${episodeCount} 集，点开连续播放` : '系列课程'}
          </div>
          <div className="course-card-cta">打开 →</div>
        </div>
      </article>
    </Link>
  );
}
