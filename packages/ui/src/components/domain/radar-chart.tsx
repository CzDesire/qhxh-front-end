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
  data: { subject: string; score: number; fullMark: number }[];
  color?: string;
}

export function RadarChart({ data, color = 'var(--color-accent)' }: RadarChartProps) {
  return (
    <div style={{ height: 240, width: '100%' }}>
      <ResponsiveContainer width="100%" height="100%">
        <ReRadarChart data={data}>
          <PolarGrid stroke="var(--color-gray-400)" />
          <PolarAngleAxis dataKey="subject" tick={{ fontSize: 12 }} />
          <PolarRadiusAxis tick={{ fontSize: 10 }} />
          <Radar name="能力值" dataKey="score" stroke={color} fill={color} fillOpacity={0.3} />
          <Tooltip />
        </ReRadarChart>
      </ResponsiveContainer>
    </div>
  );
}
