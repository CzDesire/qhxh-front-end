import { Thinking } from '@qhxh/ui';
import { useHomeData } from '../../features/home/hooks/useHomeData';
import { HeroCarousel } from '../../features/home/components/HeroCarousel';
import { StatCards } from '../../features/home/components/StatCards';
import { TeacherSection } from '../../features/home/components/TeacherSection';
import { ScoreBoardPreview } from '../../features/home/components/ScoreBoardPreview';
import { CourseSection } from '../../features/home/components/CourseSection';

export default function HomePage() {
  const { carousel, teachers, scoreBoard, courses } = useHomeData();
  const isLoading =
    carousel.isLoading || teachers.isLoading || scoreBoard.isLoading || courses.isLoading;

  if (isLoading) return <Thinking variant="page" />;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--spacing-8)',
        padding: 'var(--spacing-4)',
      }}
    >
      <HeroCarousel items={carousel.data?.rows || []} />
      <StatCards />
      <TeacherSection teachers={teachers.data?.rows || []} />
      <ScoreBoardPreview cases={scoreBoard.data?.rows || []} />
      <CourseSection courses={courses.data?.rows || []} />
    </div>
  );
}
