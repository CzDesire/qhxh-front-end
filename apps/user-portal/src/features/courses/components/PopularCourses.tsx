import type { CourseCatalogItem } from '../types';
import { CourseCard } from './CourseCard';

interface PopularCoursesProps {
  courses: CourseCatalogItem[];
  title?: string;
  subtitle?: string;
}

export function PopularCourses({
  courses,
  title = '热门与推荐',
  subtitle = '最近加入课程中心的录播',
}: PopularCoursesProps) {
  if (courses.length === 0) return null;

  return (
    <section className="popular-block">
      <div className="courses-section-head">
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
      <div className="popular-grid">
        {courses.map((course) => (
          <CourseCard key={course.id} course={course} />
        ))}
      </div>
    </section>
  );
}
