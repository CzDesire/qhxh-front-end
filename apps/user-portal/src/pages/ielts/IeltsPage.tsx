import { useNavigate } from 'react-router-dom';
import { ClickableCard, Grid, Stack, Text } from '@qhxh/ui';
import { Headphones, BookOpen, PenLine, Mic } from 'lucide-react';

const MODULES = [
  { key: 'listening', label: 'Listening', icon: Headphones },
  { key: 'reading', label: 'Reading', icon: BookOpen },
  { key: 'writing', label: 'Writing', icon: PenLine },
  { key: 'speaking', label: 'Speaking', icon: Mic },
];

export default function IeltsPage() {
  const navigate = useNavigate();

  return (
    <Stack gap={4} style={{ padding: 'var(--spacing-4)' }}>
      <Text type="display-3">IELTS Practice</Text>
      <Grid columns={{ minWidth: 240, max: 2 }} gap={4}>
        {MODULES.map((module) => (
          <ClickableCard
            key={module.key}
            label={module.label}
            onClick={() => navigate(`/ielts/papers/${module.key}`)}
            padding={6}
            style={{ textAlign: 'left', width: '100%' }}
          >
            <Stack gap={2}>
              <module.icon size={32} />
              <Text type="label" weight="medium">
                {module.label}
              </Text>
            </Stack>
          </ClickableCard>
        ))}
      </Grid>
    </Stack>
  );
}
