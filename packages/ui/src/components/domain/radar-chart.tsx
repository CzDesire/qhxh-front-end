import {
  RadarChart as ReRadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface RadarChartProps {
  data: { subject: string; score: number; fullMark?: number }[];
  color?: string;
  height?: number;
  dataKey?: string;
  angleKey?: string;
}

export function RadarChart({
  data,
  color = 'var(--color-accent)',
  height = 240,
  dataKey = 'score',
  angleKey = 'subject',
}: RadarChartProps) {
  const normalized = data.map((d) => ({
    ...d,
    fullMark: d.fullMark ?? 9,
  }));

  return (
    <div style={{ height, width: '100%', minWidth: 0, minHeight: 0 }}>
      <ResponsiveContainer width="100%" height="100%" debounce={50}>
        <ReRadarChart data={normalized}>
          <PolarGrid stroke="var(--color-gray-400)" />
          <PolarAngleAxis dataKey={angleKey} tick={{ fontSize: 12 }} />
          <PolarRadiusAxis tick={{ fontSize: 10 }} domain={[0, 9]} />
          <Radar name="能力值" dataKey={dataKey} stroke={color} fill={color} fillOpacity={0.3} />
          <Tooltip wrapperStyle={{ pointerEvents: 'none' }} />
        </ReRadarChart>
      </ResponsiveContainer>
    </div>
  );
}
