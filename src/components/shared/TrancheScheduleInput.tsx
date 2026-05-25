import type { Tranche } from '../../types';
import { formatINR } from '../../lib/formatters';
import CurrencyInput from './CurrencyInput';

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

interface TrancheScheduleInputProps {
  tranches: Tranche[];
  loanRequired: number;
  onChange: (tranches: Tranche[]) => void;
}

export default function TrancheScheduleInput({
  tranches,
  loanRequired,
  onChange,
}: TrancheScheduleInputProps) {
  const total = tranches.reduce((s, t) => s + t.amount, 0);
  const diff = loanRequired - total;

  const update = (index: number, patch: Partial<Tranche>) => {
    const next = tranches.map((t, i) => (i === index ? { ...t, ...patch } : t));
    onChange(next);
  };

  const addRow = () => {
    const now = new Date();
    onChange([
      ...tranches,
      { amount: 0, month: now.getMonth() + 1, year: now.getFullYear() },
    ]);
  };

  const removeRow = (index: number) => {
    if (tranches.length <= 1) return;
    onChange(tranches.filter((_, i) => i !== index));
  };

  let statusChip: { text: string; className: string };
  if (total < loanRequired) {
    statusChip = {
      text: `${formatINR(diff)} still to allocate — stages must add up to ${formatINR(loanRequired)}`,
      className: 'text-[var(--color-warning)]',
    };
  } else if (total > loanRequired) {
    statusChip = {
      text: `${formatINR(total - loanRequired)} over — reduce one stage amount`,
      className: 'text-[var(--color-danger)]',
    };
  } else {
    statusChip = {
      text: '✓ Stages add up correctly',
      className: 'text-[var(--color-success)]',
    };
  }

  return (
    <div className="space-y-3">
      {tranches.map((t, i) => (
        <div
          key={i}
          className="flex flex-wrap gap-2 items-end p-3 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]"
        >
          <span className="text-xs text-[var(--color-text-muted)] w-full">Stage {i + 1}</span>
          <CurrencyInput
            compact
            value={t.amount || null}
            onChange={(v) => update(i, { amount: v ?? 0 })}
            placeholder="Amount"
            className="flex-1 min-w-[120px]"
          />
          <select
            value={t.month}
            onChange={(e) => update(i, { month: Number(e.target.value) })}
            className="px-2 py-2 rounded-[10px] bg-[var(--color-surface-raised)] text-sm"
          >
            {MONTHS.map((m, mi) => (
              <option key={m} value={mi + 1}>
                {m}
              </option>
            ))}
          </select>
          <input
            type="number"
            value={t.year}
            onChange={(e) => update(i, { year: Number(e.target.value) })}
            className="w-20 px-2 py-2 rounded-[10px] bg-[var(--color-surface-raised)] font-mono text-sm"
          />
          {tranches.length > 1 && (
            <button
              type="button"
              onClick={() => removeRow(i)}
              className="text-[var(--color-text-muted)] hover:text-[var(--color-danger)] px-2"
              aria-label="Remove stage"
            >
              ×
            </button>
          )}
        </div>
      ))}
      <button
        type="button"
        onClick={addRow}
        className="text-sm text-[var(--color-accent)] hover:underline"
      >
        + Add another stage
      </button>
      <p className={`text-sm font-mono ${statusChip.className}`}>{statusChip.text}</p>
    </div>
  );
}
