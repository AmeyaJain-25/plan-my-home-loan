import { rateSensitivityRows } from '../../lib/calculations';
import { formatINR } from '../../lib/formatters';

interface RateSensitivityTableProps {
  principal: number;
  tenureMonths: number;
  currentRate: number;
}

export default function RateSensitivityTable({
  principal,
  tenureMonths,
  currentRate,
}: RateSensitivityTableProps) {
  const rows = rateSensitivityRows(principal, tenureMonths, currentRate);

  return (
    <div className="overflow-x-auto rounded-xl border border-[var(--color-border)]">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-[var(--color-text-secondary)] border-b bg-[var(--color-surface-raised)]">
            <th className="p-3">Rate</th>
            <th className="p-3 text-right">Monthly EMI</th>
            <th className="p-3 text-right">Total Interest</th>
            <th className="p-3 text-right">vs. Current</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.rate}
              className={`border-b border-[var(--color-border)] ${
                row.rate === currentRate ? 'bg-[var(--color-accent-light)] font-medium' : ''
              }`}
            >
              <td className="p-3 font-mono">
                {row.rate === currentRate ? `${row.rate}% (current)` : `${row.rate}%`}
              </td>
              <td className="p-3 font-mono text-right">{formatINR(row.emi)}</td>
              <td className="p-3 font-mono text-right">{formatINR(row.totalInterest)}</td>
              <td className="p-3 font-mono text-right">
                {row.vsCurrent === 0
                  ? '—'
                  : `${row.vsCurrent > 0 ? '+' : ''}${formatINR(row.vsCurrent)}`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
