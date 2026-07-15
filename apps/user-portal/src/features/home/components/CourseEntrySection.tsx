import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button, Heading, Stack, Text } from '@qhxh/ui';
import { ScrollReveal } from './ScrollReveal';

interface CourseEntry {
  id: string;
  eyebrow: string;
  name: string;
  description: string;
  coverImage: string;
  to: string;
}

const ENTRIES: CourseEntry[] = [
  {
    id: 'open',
    eyebrow: 'OPEN COURSE',
    name: '公开课',
    description: '免费精品直播，名师在线互动，随时回看复习，为零基础学员打开高效学习的大门。',
    coverImage: '/course-open.svg',
    to: '/courses/open',
  },
  {
    id: 'recorded',
    eyebrow: 'RECORDED',
    name: '录播课',
    description: '体系化录播课程，按进度自由学习，支持倍速播放与知识点标记，让学习节奏由你掌控。',
    coverImage: '/course-recorded.svg',
    to: '/courses/recorded',
  },
  {
    id: 'ielts',
    eyebrow: 'IELTS',
    name: '雅思真题',
    description: '历年雅思真题覆盖听说读写，智能练习系统即时反馈，精准定位薄弱环节。',
    coverImage: '/course-ielts.svg',
    to: '/ielts',
  },
  {
    id: 'alevel',
    eyebrow: 'A-LEVEL',
    name: 'A-Level 题库',
    description: '全科题库搭配 AI 批改，错题自动归类，帮助理科生构建完整解题思维。',
    coverImage: '/course-alevel.svg',
    to: '/alevel',
  },
  {
    id: 'jijing',
    eyebrow: 'PREDICTION',
    name: '机经预测',
    description: '高频机经与考前冲刺资料，由专业教研团队持续更新，提升考前复习效率。',
    coverImage: '/course-jijing.svg',
    to: '/ielts?tab=jijing',
  },
  {
    id: 'materials',
    eyebrow: 'MATERIALS',
    name: '教辅资料',
    description: '精选讲义、词汇表与备考资料，支持一键下载，助力课下巩固与复盘。',
    coverImage: '/course-materials.svg',
    to: '/materials',
  },
];

export function CourseEntrySection() {
  return (
    <section
      style={{
        backgroundColor: 'var(--color-background-surface)',
        paddingBlock: 'calc(var(--spacing-12) + var(--spacing-8))',
      }}
    >
      <div style={{ maxWidth: 1200, margin: '0 auto', paddingInline: 'var(--spacing-6)' }}>
        <ScrollReveal
          hAlign="center"
          style={{ marginBottom: 'var(--spacing-12)', textAlign: 'center' }}
        >
          <Text type="label" size="sm" color="accent" weight="semibold">
            课程体系
          </Text>
          <Heading level={2} justify="center">
            探索适合你的学习路径
          </Heading>
          <Text type="body" size="lg" color="secondary" justify="center">
            从入门到冲刺，全链路覆盖雅思与 A-Level 备考场景
          </Text>
        </ScrollReveal>

        <Stack gap={10}>
          {ENTRIES.map((entry, idx) => {
            const isReversed = idx % 2 === 1;
            return (
              <ScrollReveal
                key={entry.id}
                delay={idx * 80}
                direction={isReversed ? 'left' : 'right'}
              >
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: 'var(--spacing-8)',
                    alignItems: 'center',
                  }}
                  className="course-entry-row"
                >
                  <Stack
                    gap={4}
                    style={{
                      order: isReversed ? 2 : 1,
                      paddingBlock: 'var(--spacing-4)',
                    }}
                  >
                    <Text
                      type="label"
                      size="sm"
                      weight="semibold"
                      style={{
                        color: 'var(--color-accent)',
                        letterSpacing: '0.08em',
                      }}
                    >
                      {entry.eyebrow}
                    </Text>
                    <Heading level={3}>{entry.name}</Heading>
                    <Text type="body" size="lg" color="secondary" style={{ lineHeight: 1.65 }}>
                      {entry.description}
                    </Text>
                    <Link
                      to={entry.to}
                      style={{ textDecoration: 'none', marginTop: 'var(--spacing-2)' }}
                    >
                      <Button
                        label="进入专区"
                        size="lg"
                        icon={<ArrowRight size={18} />}
                        style={{
                          backgroundColor: 'var(--color-accent)',
                          color: '#fff',
                        }}
                      />
                    </Link>
                  </Stack>

                  <div
                    style={{
                      order: isReversed ? 1 : 2,
                      borderRadius: 'var(--radius-container)',
                      overflow: 'hidden',
                      aspectRatio: '16 / 10',
                      backgroundColor: 'var(--color-background-muted)',
                    }}
                  >
                    <img
                      src={entry.coverImage}
                      alt={entry.name}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        display: 'block',
                      }}
                    />
                  </div>
                </div>
              </ScrollReveal>
            );
          })}
        </Stack>
      </div>

      <style>{`
        @media (max-width: 960px) {
          .course-entry-row {
            grid-template-columns: 1fr !important;
          }
          .course-entry-row > * {
            order: unset !important;
          }
        }
      `}</style>
    </section>
  );
}
