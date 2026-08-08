import { Thinking } from '@qhxh/ui';
import { useHomeData } from '../../features/home/hooks/useHomeData';
import { HeroSection } from '../../features/home/components/HeroSection';
import { TrustBar } from '../../features/home/components/TrustBar';
import { TeacherSection } from '../../features/home/components/TeacherSection';
import { MembersSayingSection } from '../../features/home/components/MembersSayingSection';
import { CourseEntrySection } from '../../features/home/components/CourseEntrySection';
import { CTASection } from '../../features/home/components/CTASection';
import { FloatingConsultButton } from '../../features/home/components/FloatingConsultButton';

/**
 * 首页：Hero → 信任条 → 名师 → 学员评价 → 学习路径 → CTA
 * （已去掉价值主张「备考链路」与提分榜）
 */
export default function HomePage() {
  const { home, carousel, teachers, testimonials } = useHomeData();

  // 首屏：有缓存数据时直接渲染，后台刷新；无数据时才全页 loading
  if (home.isLoading && !home.data) return <Thinking variant="page" />;

  const heroItem = carousel.data?.[0];
  const cmsImage = heroItem?.imageUrl;
  const useCmsImage =
    Boolean(cmsImage) &&
    !cmsImage!.includes('hero-01') &&
    !cmsImage!.includes('hero-02') &&
    !cmsImage!.includes('hero-03') &&
    !cmsImage!.includes('cdn.example.com');

  return (
    <>
      <HeroSection
        backgroundImage={useCmsImage ? cmsImage : '/hero/hero-enterprise-trust.jpg'}
        title={heroItem?.title}
        subtitle={heroItem?.subtitle}
        ctaLink={heroItem?.linkUrl}
        ctaText={heroItem?.buttonText}
      />

      <TrustBar />

      <TeacherSection teachers={teachers.data || []} />

      <MembersSayingSection testimonials={testimonials.data || []} />

      {/* 产品路径入口为固定导航；CMS 课程见 /courses 目录 */}
      <CourseEntrySection />

      <CTASection />

      <FloatingConsultButton />
    </>
  );
}
