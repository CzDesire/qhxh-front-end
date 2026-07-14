import type { ScoreBoardCaseDto, TestimonialDto } from '@qhxh/types';
import { ScoreBoardPreview } from './ScoreBoardPreview';
import { TestimonialCard } from './TestimonialCard';
import { Carousel } from './Carousel';
import { Grid, Heading, Stack } from '@qhxh/ui';

interface ScoreBoardTestimonialsSectionProps {
  scoreCases: ScoreBoardCaseDto[];
  testimonials: TestimonialDto[];
}

export function ScoreBoardTestimonialsSection({
  scoreCases,
  testimonials,
}: ScoreBoardTestimonialsSectionProps) {
  return (
    <section
      style={{
        backgroundColor: 'var(--color-background-surface)',
        paddingBlock: 'calc(var(--spacing-12) + var(--spacing-8))',
      }}
    >
      <div style={{ maxWidth: 1152, margin: '0 auto', paddingInline: 'var(--spacing-6)' }}>
        <Grid columns={{ minWidth: 320, max: 2 }} gap={8}>
          <ScoreBoardPreview cases={scoreCases} />

          {testimonials.length > 0 && (
            <Stack gap={5} style={{ height: '100%' }}>
              <Heading level={3}>学员评价</Heading>
              <Carousel aria-label="学员评价轮播" autoPlay interval={8000} gap={4}>
                {testimonials.map((testimonial) => (
                  <TestimonialCard key={testimonial.id} testimonial={testimonial} />
                ))}
              </Carousel>
            </Stack>
          )}
        </Grid>
      </div>
    </section>
  );
}
