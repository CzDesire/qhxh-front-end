import { PieChart as RePieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface PieChartProps {
  data: { name: string; value: number }[];
  colors?: string[];
}

const DEFAULT_COLORS = [
  'var(--color-accent)',
  'var(--color-success)',
  'var(--color-warning)',
  'var(--color-error)',
  '#a000f8',
];

export function PieChart({ data, colors = DEFAULT_COLORS }: PieChartProps) {
  return (
    <div style={{ height: 240, width: '100%', minWidth: 0, minHeight: 0 }}>
      <ResponsiveContainer width="100%" height="100%" debounce={50}>
        <RePieChart>
          <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
            {data.map((_, index) => (
              <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
            ))}
          </Pie>
          <Tooltip wrapperStyle={{ pointerEvents: 'none' }} />
          <Legend />
        </RePieChart>
      </ResponsiveContainer>
    </div>
  );
}
