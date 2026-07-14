import { Card, Grid, Heading, Text } from '@qhxh/ui';

const stats = [
  { label: 'Study Time', value: '128h' },
  { label: 'Practice Done', value: '42' },
  { label: 'Accuracy', value: '76%' },
];

export function StatCards() {
  return (
    <Grid columns={3} gap={4}>
      {stats.map((s) => (
        <Card key={s.label} padding={4} style={{ textAlign: 'center' }}>
          <Heading level={2} justify="center">
            {s.value}
          </Heading>
          <Text type="label" color="secondary">
            {s.label}
          </Text>
        </Card>
      ))}
    </Grid>
  );
}
