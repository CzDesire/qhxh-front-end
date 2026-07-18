import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Grid,
  Heading,
  Stack,
  Text,
  Thinking,
} from '@qhxh/ui';
import { Heart } from 'lucide-react';
import { IELTS_SUBJECT_LABELS } from '@qhxh/types';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';
import { PartTabs } from '../../features/ielts/components/PartTabs';
import { useJijingList, useToggleJijingFavorite } from '../../features/ielts/hooks/useJijing';

const SUBJECT_TABS = ['全部', '听力', '阅读', '写作', '口语'];
const SUBJECT_VALUES = ['all', 'listening', 'reading', 'writing', 'speaking'];

export default function JijingListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const subject = searchParams.get('subject') || 'all';
  const year = searchParams.get('year') || '';
  const { data, isLoading } = useJijingList({
    subject: subject === 'all' ? undefined : subject,
    year: year || undefined,
  });
  const favorite = useToggleJijingFavorite();
  const subjectIndex = Math.max(0, SUBJECT_VALUES.indexOf(subject));

  return (
    <IeltsPageShell>
      <Stack gap={2}>
        <Heading level={1}>机经浏览</Heading>
        <Text type="supporting">查看考试回忆，结合真题针对性练习</Text>
      </Stack>

      <Stack direction="horizontal" gap={3} wrap="wrap">
        <PartTabs
          labels={SUBJECT_TABS}
          value={subjectIndex + 1}
          onChange={(v) => {
            const next = new URLSearchParams(searchParams);
            const val = SUBJECT_VALUES[v - 1];
            if (val === 'all') next.delete('subject');
            else next.set('subject', val);
            setSearchParams(next);
          }}
        />
        <select
          aria-label="年份"
          value={year}
          onChange={(e) => {
            const next = new URLSearchParams(searchParams);
            if (e.target.value) next.set('year', e.target.value);
            else next.delete('year');
            setSearchParams(next);
          }}
          style={{
            height: 36,
            borderRadius: 6,
            border: '1px solid var(--color-border)',
            paddingInline: 12,
          }}
        >
          <option value="">全部年份</option>
          <option value="2024">2024</option>
          <option value="2023">2023</option>
        </select>
      </Stack>

      {isLoading ? (
        <Thinking />
      ) : !data?.rows?.length ? (
        <EmptyState title="暂无机经" description="稍后再来看看" />
      ) : (
        <Grid columns={{ minWidth: 280, max: 2 }} gap={4}>
          {data.rows.map((item) => (
            <Card key={item.jijingId} padding={4}>
              <Stack gap={3}>
                <Stack direction="horizontal" hAlign="between" vAlign="start">
                  <Stack gap={1} style={{ flex: 1 }}>
                    <Heading level={4}>{item.title}</Heading>
                    <Text type="supporting">
                      {item.examDate} · 浏览 {item.viewCount}
                    </Text>
                  </Stack>
                  <Button
                    size="sm"
                    variant="ghost"
                    isIconOnly
                    label="收藏"
                    icon={
                      <Heart
                        size={16}
                        fill={item.isFavorite ? 'var(--geist-red-700, #fc0035)' : 'transparent'}
                        color={
                          item.isFavorite
                            ? 'var(--geist-red-700, #fc0035)'
                            : 'var(--color-text-secondary)'
                        }
                      />
                    }
                    onClick={() => favorite.mutate(item.jijingId)}
                  />
                </Stack>
                <Badge label={IELTS_SUBJECT_LABELS[item.subject]} />
                <Text type="body">{item.summary}</Text>
                <Button
                  label="查看详情"
                  variant="secondary"
                  onClick={() => navigate(`/ielts/jijing/${item.jijingId}`)}
                />
              </Stack>
            </Card>
          ))}
        </Grid>
      )}
    </IeltsPageShell>
  );
}
