import { Link } from 'react-router-dom';
import { BookOpen, Download, FileText, PlayCircle, TrendingUp, Video } from 'lucide-react';
import { Card, Grid, Heading, Stack, Text } from '@qhxh/ui';

interface CourseEntry {
  id: string;
  name: string;
  description: string;
  icon: React.ElementType;
  to: string;
}

const ENTRIES: CourseEntry[] = [
  {
    id: 'open',
    name: '公开课',
    description: '免费精品直播，随时回看',
    icon: Video,
    to: '/courses/open',
  },
  {
    id: 'recorded',
    name: '录播课',
    description: '体系化录播，按进度学习',
    icon: PlayCircle,
    to: '/courses/recorded',
  },
  {
    id: 'ielts',
    name: '雅思真题',
    description: '历年真题，智能练习',
    icon: FileText,
    to: '/ielts',
  },
  {
    id: 'alevel',
    name: 'A-Level题库',
    description: '全科题库，AI 批改',
    icon: BookOpen,
    to: '/alevel',
  },
  {
    id: 'jijing',
    name: '机经预测',
    description: '高频机经，考前冲刺',
    icon: TrendingUp,
    to: '/ielts?tab=jijing',
  },
  {
    id: 'materials',
    name: '教辅资料',
    description: '精选资料，一键下载',
    icon: Download,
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
      <div style={{ maxWidth: 1152, margin: '0 auto', paddingInline: 'var(--spacing-6)' }}>
        <Stack gap={3} hAlign="center" style={{ marginBottom: 'var(--spacing-12)' }}>
          <Heading level={2} justify="center">
            课程体系
          </Heading>
          <Text type="body" size="lg" color="secondary" justify="center">
            探索适合你的学习路径
          </Text>
        </Stack>

        <Grid columns={{ minWidth: 280, max: 3 }} gap={5}>
          {ENTRIES.map((entry) => {
            const Icon = entry.icon;
            return (
              <Link key={entry.id} to={entry.to} style={{ textDecoration: 'none' }}>
                <Card padding={5} style={{ height: '100%' }}>
                  <Stack direction="horizontal" gap={4} vAlign="start">
                    <Stack
                      vAlign="center"
                      hAlign="center"
                      style={{
                        width: 48,
                        height: 48,
                        flexShrink: 0,
                        backgroundColor: 'var(--color-accent-muted)',
                        color: 'var(--color-accent)',
                        borderRadius: 'var(--radius-element)',
                      }}
                    >
                      <Icon size={24} />
                    </Stack>
                    <Stack gap={1} style={{ minWidth: 0 }}>
                      <Text type="body" weight="semibold">
                        {entry.name}
                      </Text>
                      <Text type="body" size="sm" color="secondary">
                        {entry.description}
                      </Text>
                    </Stack>
                  </Stack>
                </Card>
              </Link>
            );
          })}
        </Grid>
      </div>
    </section>
  );
}
