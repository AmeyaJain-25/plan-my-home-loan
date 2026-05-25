import { useMemo } from 'react';
import {
  LineChart as RechartsLine,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { formatINRCompact } from '../../lib/formatters';

export interface BalancePoint {
  year: number;
  base: number;
  withPrepay: number;
  isPrepayEvent?: boolean;
}

interface BalanceLineChartProps {
  data: BalancePoint[];
}

export default function BalanceLineChart({ data }: BalanceLineChartProps) {
  const chartData = useMemo(() => data, [data]);

  if (chartData.length === 0) return null;

  return (
    <div className="w-full min-w-0" style={{ height: 288 }}>
      <ResponsiveContainer width="100%" height={288} minWidth={0}>
        <RechartsLine data={chartData} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
          <XAxis dataKey="year" tick={{ fontSize: 12 }} />
          <YAxis tickFormatter={(v) => formatINRCompact(Number(v))} tick={{ fontSize: 11 }} />
          <Tooltip formatter={(v) => formatINRCompact(Number(v ?? 0))} />
          <Line
            type="monotone"
            dataKey="base"
            name="Without prepayment"
            stroke="var(--color-text-muted)"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="withPrepay"
            name="With prepayment"
            stroke="var(--color-accent)"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        </RechartsLine>
      </ResponsiveContainer>
    </div>
  );
}
