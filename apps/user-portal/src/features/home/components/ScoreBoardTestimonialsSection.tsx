import type { ScoreBoardCaseDto, TestimonialDto } from '@qhxh/types';
import { ScoreBoardPreview } from './ScoreBoardPreview';
import { TestimonialCard } from './TestimonialCard';
import { Grid, Heading, Stack, Text, Token } from '@qhxh/ui';
import { ScrollReveal } from './ScrollReveal';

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
        backgroundColor: 'var(--color-background-body)',
        paddingBlock: 'calc(var(--spacing-12) + var(--spacing-8))',
      }}
    >
      <div style={{ maxWidth: 1200, margin: '0 auto', paddingInline: 'var(--spacing-6)' }}>
        <Stack gap={10}>
          <Stack gap={10}>
            <ScrollReveal hAlign="center" style={{ textAlign: 'center' }}>
              <Stack gap={3} hAlign="center">
                <Token label="学员评价" size="sm" color="blue" />
                <Heading
                  level={2}
                  justify="center"
                  style={{ fontSize: 'clamp(32px, 4vw, 48px)', letterSpacing: '-0.03em' }}
                >
                  学员的真实提分故事
                </Heading>
                <Text
                  type="body"
                  size="lg"
                  color="secondary"
                  justify="center"
                  style={{ maxWidth: 560 }}
                >
                  每一份好评背后，都是老师与学生共同努力的成果
                </Text>
              </Stack>
            </ScrollReveal>

            <Grid columns={{ minWidth: 300, max: 3 }} gap={5}>
              {testimonials.slice(0, 3).map((testimonial, idx) => (
                <ScrollReveal key={testimonial.id} delay={idx * 120}>
                  <TestimonialCard testimonial={testimonial} />
                </ScrollReveal>
              ))}
            </Grid>
          </Stack>

          <ScoreBoardPreview cases={scoreCases} />
        </Stack>
      </div>
    </section>
  );
}
