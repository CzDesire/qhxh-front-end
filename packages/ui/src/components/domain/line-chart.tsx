import {
  LineChart as ReLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

interface SeriesConfig {
  key: string;
  label?: string;
  color?: string;
}

interface LineChartProps {
  data: Record<string, string | number>[];
  /** 单序列兼容字段 */
  xKey?: string;
  yKey?: string;
  color?: string;
  series?: SeriesConfig[];
  height?: number;
  /** Y 轴范围；默认 0–9 适配雅思分数，计数类数据传 [0, 'auto'] */
  yDomain?: [number | 'auto' | 'dataMin' | 'dataMax', number | 'auto' | 'dataMin' | 'dataMax'];
}

const SERIES_COLORS = [
  'var(--color-accent)',
  'var(--color-text-primary)',
  'var(--geist-green-700, #28a948)',
  'var(--geist-amber-700, #ffae00)',
];

export function LineChart({
  data,
  xKey = 'name',
  yKey = 'value',
  color = 'var(--color-accent)',
  series,
  height = 240,
  yDomain = [0, 9],
}: LineChartProps) {
  const lines = series && series.length > 0 ? series : [{ key: yKey, label: yKey, color }];

  return (
    <div style={{ height, width: '100%', minWidth: 0, minHeight: 0 }}>
      <ResponsiveContainer width="100%" height="100%" debounce={50}>
        <ReLineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-gray-400)" />
          <XAxis dataKey={xKey} tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} domain={yDomain} />
          <Tooltip wrapperStyle={{ pointerEvents: 'none' }} />
          {lines.length > 1 && <Legend />}
          {lines.map((s, idx) => (
            <Line
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.label || s.key}
              stroke={s.color || SERIES_COLORS[idx % SERIES_COLORS.length]}
              strokeWidth={2}
              dot={false}
            />
          ))}
        </ReLineChart>
      </ResponsiveContainer>
    </div>
  );
}
