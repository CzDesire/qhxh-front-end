import { Link } from 'react-router-dom';
import { Clock } from 'lucide-react';
import type { CourseCatalogItem } from '../types';
import { examLabel, formLabel } from '../hooks/useCourseCatalog';

interface CourseCardProps {
  course: CourseCatalogItem;
}

export function CourseCard({ course }: CourseCardProps) {
  const collectionHint =
    course.collections.length === 1
      ? course.collections[0].title
      : course.collections.length > 1
        ? `${course.collections[0].title} +${course.collections.length - 1}`
        : null;

  return (
    <Link to={course.href} className="course-card-link">
      <article className="course-card">
        <div className="course-card-cover-wrap">
          {course.coverUrl ? (
            <img src={course.coverUrl} alt="" loading="lazy" className="course-card-cover" />
          ) : (
            <div className="course-card-fallback" />
          )}
          {typeof course.episode === 'number' ? (
            <span className="course-card-ep">{`第 ${course.episode} 集`}</span>
          ) : null}
          <span className="course-card-duration">
            <Clock size={12} />
            {course.durationLabel}
          </span>
        </div>

        <div className="course-card-body">
          <div className="course-marks">
            <span className="course-mark">{examLabel(course.examType)}</span>
            <span className="course-mark">{formLabel(course.contentForm)}</span>
            {course.isFree ? (
              <span className="course-mark">免费</span>
            ) : (
              <span className="course-mark">会员</span>
            )}
          </div>
          <div className="course-card-title">{course.title}</div>
          <div className="course-card-meta">
            {course.teacherName}
            {collectionHint ? ` · ${collectionHint}` : ''}
          </div>
          <div className="course-card-cta">打开 →</div>
        </div>
      </article>
    </Link>
  );
}
