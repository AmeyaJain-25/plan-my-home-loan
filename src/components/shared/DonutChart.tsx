import { useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { formatINR } from '../../lib/formatters';

interface Segment {
  name: string;
  value: number;
  color: string;
}

interface DonutChartProps {
  segments: Segment[];
}

export default function DonutChart({ segments }: DonutChartProps) {
  const data = useMemo(
    () => segments.filter((s) => s.value > 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- stable by segment values
    [segments.map((s) => `${s.name}:${s.value}`).join('|')],
  );
  const total = data.reduce((s, x) => s + x.value, 0);
  if (total <= 0) return null;

  return (
    <div className="w-full min-w-0" style={{ height: 256 }}>
      <ResponsiveContainer width="100%" height={256} minWidth={0}>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius="55%"
            outerRadius="80%"
            isAnimationActive={false}
            label={({ name, percent }) =>
              `${name} ${((percent ?? 0) * 100).toFixed(0)}%`
            }
            labelLine={false}
          >
            {data.map((s) => (
              <Cell key={s.name} fill={s.color} />
            ))}
          </Pie>
          <Tooltip formatter={(v) => formatINR(Number(v ?? 0))} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
