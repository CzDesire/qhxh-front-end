import type { ScoreBoardCaseDto, TestimonialDto } from '@qhxh/types';
import { ScoreBoardPreview } from './ScoreBoardPreview';
import { MembersSayingSection } from './MembersSayingSection';

interface ScoreBoardTestimonialsSectionProps {
  scoreCases: ScoreBoardCaseDto[];
  testimonials: TestimonialDto[];
}

/**
 * 学员评价（MasterClass 式）+ 提分榜
 */
export function ScoreBoardTestimonialsSection({
  scoreCases,
  testimonials,
}: ScoreBoardTestimonialsSectionProps) {
  return (
    <>
      <MembersSayingSection testimonials={testimonials} />

      {scoreCases.length > 0 ? (
        <section
          style={{
            backgroundColor: '#fff',
            paddingBlock: 'calc(var(--spacing-12) + var(--spacing-8))',
          }}
        >
          <div
            style={{ maxWidth: 1440, margin: '0 auto', paddingInline: 'clamp(24px, 4vw, 48px)' }}
          >
            <div
              style={{
                padding: 'var(--spacing-8)',
                borderRadius: 20,
                backgroundColor: 'var(--color-background-body, #fafafa)',
                border: '1px solid var(--color-border)',
              }}
            >
              <ScoreBoardPreview cases={scoreCases} />
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
