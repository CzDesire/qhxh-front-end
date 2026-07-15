import { Thinking } from '@qhxh/ui';
import { useHomeData } from '../../features/home/hooks/useHomeData';
import { HeroSection } from '../../features/home/components/HeroSection';
import { CarouselSection } from '../../features/home/components/CarouselSection';
import { DataDashboard } from '../../features/home/components/DataDashboard';
import { TeacherSection } from '../../features/home/components/TeacherSection';
import { ScoreBoardTestimonialsSection } from '../../features/home/components/ScoreBoardTestimonialsSection';
import { CourseEntrySection } from '../../features/home/components/CourseEntrySection';
import { CTASection } from '../../features/home/components/CTASection';
import { FloatingConsultButton } from '../../features/home/components/FloatingConsultButton';

export default function HomePage() {
  const { carousel, teachers, scoreBoard, courses, testimonials } = useHomeData();
  const isLoading =
    carousel.isLoading ||
    teachers.isLoading ||
    scoreBoard.isLoading ||
    courses.isLoading ||
    testimonials.isLoading;

  if (isLoading) return <Thinking variant="page" />;

  const heroItem = carousel.data?.[0];

  return (
    <>
      <HeroSection
        backgroundImage={heroItem?.imageUrl}
        title={heroItem?.title}
        subtitle={heroItem?.subtitle}
        ctaLink={heroItem?.linkUrl}
        ctaText={heroItem?.buttonText}
      />

      <CarouselSection items={carousel.data || []} />

      <DataDashboard />

      <TeacherSection teachers={teachers.data || []} />

      <ScoreBoardTestimonialsSection
        scoreCases={scoreBoard.data || []}
        testimonials={testimonials.data || []}
      />

      <CourseEntrySection />

      <CTASection />

      <FloatingConsultButton />
    </>
  );
}
