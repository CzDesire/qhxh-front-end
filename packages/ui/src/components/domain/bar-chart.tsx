import {
  BarChart as ReBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

interface BarChartProps {
  data: { name: string; value: number }[];
  colors?: string[];
  height?: number;
  /** 兼容别名：yKey 非 value 时映射 */
  xKey?: string;
  yKey?: string;
}

const DEFAULT_COLORS = [
  'var(--color-accent)',
  'var(--color-text-primary)',
  'var(--color-success)',
  'var(--color-warning)',
  '#a000f8',
];

export function BarChart({
  data,
  colors = DEFAULT_COLORS,
  height = 240,
  xKey = 'name',
  yKey = 'value',
}: BarChartProps) {
  const normalized = data.map((row) => {
    const r = row as Record<string, string | number>;
    return {
      name: String(r[xKey] ?? r.name ?? ''),
      value: Number(r[yKey] ?? r.value ?? 0),
    };
  });

  return (
    <div style={{ height, width: '100%', minWidth: 0, minHeight: 0 }}>
      <ResponsiveContainer width="100%" height="100%" debounce={50}>
        <ReBarChart data={normalized}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-gray-400)" />
          <XAxis dataKey="name" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip wrapperStyle={{ pointerEvents: 'none' }} />
          <Bar dataKey="value" radius={[4, 4, 0, 0]}>
            {normalized.map((_, index) => (
              <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
            ))}
          </Bar>
        </ReBarChart>
      </ResponsiveContainer>
    </div>
  );
}
