import { Heading, Stack, Text, Token } from '@qhxh/ui';
import type { TeacherDto } from '@qhxh/types';
import { ScrollReveal } from './ScrollReveal';

interface TeacherSectionProps {
  teachers: TeacherDto[];
}

export function TeacherSection({ teachers }: TeacherSectionProps) {
  if (teachers.length === 0) return null;

  return (
    <section
      style={{
        position: 'relative',
        backgroundColor: '#0a0a0a',
        paddingBlock: 'calc(var(--spacing-12) + var(--spacing-8))',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0.35,
          backgroundImage: 'url(/noise.svg)',
          backgroundRepeat: 'repeat',
          backgroundSize: '200px 200px',
        }}
        aria-hidden="true"
      />

      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 1,
          background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.15), transparent)',
        }}
        aria-hidden="true"
      />

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          maxWidth: 1200,
          margin: '0 auto',
          paddingInline: 'var(--spacing-6)',
        }}
      >
        <ScrollReveal
          hAlign="center"
          style={{ marginBottom: 'var(--spacing-14)', textAlign: 'center' }}
        >
          <Text
            type="label"
            size="sm"
            weight="semibold"
            style={{
              color: 'rgba(255, 255, 255, 0.55)',
              letterSpacing: '0.08em',
            }}
          >
            OUR TEAM
          </Text>
          <Heading
            level={2}
            justify="center"
            style={{
              color: '#fff',
              fontSize: 'clamp(32px, 4vw, 48px)',
              letterSpacing: '-0.03em',
            }}
          >
            名师团队
          </Heading>
          <Text
            type="body"
            size="lg"
            justify="center"
            style={{
              color: 'rgba(255, 255, 255, 0.6)',
              maxWidth: 560,
              marginTop: 'var(--spacing-3)',
            }}
          >
            资深教学团队，陪伴每一位学生抵达目标分数
          </Text>
        </ScrollReveal>

        <Stack gap={10}>
          {teachers.map((teacher, idx) => {
            const isReversed = idx % 2 === 1;
            return (
              <ScrollReveal
                key={teacher.id}
                delay={idx * 100}
                direction={isReversed ? 'left' : 'right'}
              >
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: 'clamp(var(--spacing-12), 7vw, var(--spacing-20))',
                    alignItems: 'center',
                  }}
                  className="teacher-row"
                >
                  <div
                    style={{
                      order: isReversed ? 2 : 1,
                      display: 'flex',
                      justifyContent: isReversed ? 'flex-end' : 'flex-start',
                      justifySelf: isReversed ? 'end' : 'start',
                    }}
                  >
                    <div
                      style={{
                        width: '100%',
                        maxWidth: 360,
                        aspectRatio: '3 / 4',
                        borderRadius: 'var(--radius-container)',
                        overflow: 'hidden',
                        backgroundColor: '#1a1a1a',
                        border: '1px solid rgba(255,255,255,0.08)',
                      }}
                    >
                      <img
                        src={teacher.avatar || '/teacher-placeholder.svg'}
                        alt={teacher.name}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block',
                        }}
                      />
                    </div>
                  </div>

                  <Stack
                    hAlign="start"
                    gap={4}
                    style={{
                      order: isReversed ? 1 : 2,
                      justifySelf: isReversed ? 'start' : 'end',
                      maxWidth: 480,
                      width: '100%',
                      paddingInline: 'var(--spacing-4)',
                      paddingBlock: 'var(--spacing-4)',
                    }}
                  >
                    <Text
                      type="label"
                      size="sm"
                      style={{
                        color: 'rgba(255, 255, 255, 0.5)',
                        letterSpacing: '0.06em',
                        fontFamily: 'var(--font-mono, monospace)',
                      }}
                    >
                      {teacher.title}
                    </Text>
                    <Heading
                      level={3}
                      style={{
                        color: '#fff',
                        fontSize: 'clamp(28px, 3.5vw, 40px)',
                        letterSpacing: '-0.03em',
                      }}
                    >
                      {teacher.name}
                    </Heading>

                    {teacher.subjects && teacher.subjects.length > 0 && (
                      <Stack direction="horizontal" gap={2} wrap="wrap">
                        {teacher.subjects.map((subject, sidx) => (
                          <Token
                            key={`${subject}-${sidx}`}
                            label={subject}
                            size="sm"
                            style={{
                              backgroundColor: 'rgba(255,255,255,0.08)',
                              color: 'rgba(255,255,255,0.85)',
                              border: '1px solid rgba(255,255,255,0.12)',
                            }}
                          />
                        ))}
                      </Stack>
                    )}

                    {teacher.introduction && (
                      <Text
                        type="body"
                        size="lg"
                        style={{
                          color: 'rgba(255, 255, 255, 0.65)',
                          lineHeight: 1.7,
                          maxWidth: 480,
                        }}
                      >
                        “{teacher.introduction}”
                      </Text>
                    )}
                  </Stack>
                </div>
              </ScrollReveal>
            );
          })}
        </Stack>
      </div>

      <style>{`
        @media (max-width: 960px) {
          .teacher-row {
            grid-template-columns: 1fr !important;
          }
          .teacher-row > * {
            order: unset !important;
            justify-content: center !important;
            justify-self: center !important;
            text-align: center !important;
          }
        }
      `}</style>
    </section>
  );
}
