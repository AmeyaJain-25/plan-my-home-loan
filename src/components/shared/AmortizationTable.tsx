import { useMemo, useState } from 'react';
import type { AmortizationRow, PreEMIRow } from '../../types';
import { aggregateYearly, totalPreEMIInterest } from '../../lib/calculations';
import { formatINR } from '../../lib/formatters';

interface AmortizationTableProps {
  preEMIRows?: PreEMIRow[];
  rows: AmortizationRow[];
  emiAmount?: number;
  possessionLabel?: string;
  highlightPrepayment?: boolean;
}

function PreEMITable({ rows }: { rows: PreEMIRow[] }) {
  const [open, setOpen] = useState(true);
  const total = totalPreEMIInterest(rows);

  return (
    <div className="rounded-xl border border-[var(--color-border)] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex justify-between items-center px-4 py-3 bg-[var(--color-warning)]/10 border-b border-[var(--color-border)] text-left"
      >
        <div>
          <span className="text-sm font-medium text-[var(--color-text-primary)]">
            Phase 1 — Pre-EMI (During Construction)
          </span>
          <span className="ml-3 text-xs text-[var(--color-text-secondary)] font-mono">
            Total paid: {formatINR(total)}
          </span>
        </div>
        <span className="text-[var(--color-text-muted)] text-sm">{open ? '−' : '+'}</span>
      </button>

      {open && (
        <>
          <p className="px-4 py-2 text-xs text-[var(--color-text-muted)] border-b border-[var(--color-border)]">
            You pay only interest on what the bank has disbursed so far.
            Principal repayment hasn't started yet.
          </p>
          <div className="overflow-x-auto max-h-[360px] overflow-y-auto bg-[var(--color-surface)]">
            <table className="w-full min-w-[520px]">
              <thead>
                <tr className="text-left text-xs text-[var(--color-text-secondary)] border-l-4 border-l-[var(--color-surface-raised)]">
                  <th className="p-2 font-medium sticky top-0 z-10 bg-[var(--color-surface-raised)] border-b border-[var(--color-border)]">Month</th>
                  <th className="p-2 text-right font-medium sticky top-0 z-10 bg-[var(--color-surface-raised)] border-b border-[var(--color-border)]">Disbursed so far</th>
                  <th className="p-2 text-right font-medium sticky top-0 z-10 bg-[var(--color-surface-raised)] border-b border-[var(--color-border)]">Pre-EMI interest</th>
                  <th className="p-2 font-medium sticky top-0 z-10 bg-[var(--color-surface-raised)] border-b border-[var(--color-border)]">Note</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr
                    key={`pre-${r.periodIndex}`}
                    className={`border-b border-[var(--color-border)] text-sm border-l-4 ${
                      r.isTrancheRelease
                        ? 'border-l-[var(--color-accent)] bg-[var(--color-accent-light)]'
                        : 'border-l-transparent'
                    }`}
                  >
                    <td className="p-2 font-mono text-xs whitespace-nowrap">{r.periodLabel}</td>
                    <td className="p-2 font-mono text-xs text-right">{formatINR(r.cumulativeDisbursed)}</td>
                    <td className="p-2 font-mono text-xs text-right text-[var(--color-warning)]">
                      {formatINR(r.preEMIInterest)}
                    </td>
                    <td className="p-2 text-xs text-[var(--color-text-muted)]">
                      {r.note ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-[var(--color-border)] bg-[var(--color-surface-raised)] border-l-4 border-l-[var(--color-surface-raised)]">
                  <td className="p-2 text-xs font-medium" colSpan={2}>Total pre-EMI paid</td>
                  <td className="p-2 font-mono text-xs text-right font-medium text-[var(--color-warning)]">
                    {formatINR(total)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

function EMITable({
  rows,
  highlightPrepayment,
  possessionLabel,
  emiAmount,
}: {
  rows: AmortizationRow[];
  highlightPrepayment: boolean;
  possessionLabel?: string;
  emiAmount?: number;
}) {
  const [view, setView] = useState<'monthly' | 'yearly'>('monthly');
  const [open, setOpen] = useState(true);

  const displayRows = useMemo(() => {
    if (view === 'yearly') return aggregateYearly(rows);
    return rows;
  }, [rows, view]);

  // Computed on displayRows so it's correct in both monthly and yearly views
  const halfPrincipalIndex = useMemo(() => {
    const originalBalance = displayRows[0]?.openingBalance ?? 0;
    if (originalBalance <= 0) return -1;
    let cumPrincipal = 0;
    for (let i = 0; i < displayRows.length; i++) {
      cumPrincipal += displayRows[i].principal;
      if (cumPrincipal >= originalBalance / 2) return i;
    }
    return -1;
  }, [displayRows]);

  const totalInterest = rows[rows.length - 1]?.cumulativeInterest ?? 0;
  const totalEmi = rows.reduce((s, r) => s + r.emi, 0);

  return (
    <div className="rounded-xl border border-[var(--color-border)] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex justify-between items-center px-4 py-3 bg-[var(--color-accent-light)] border-b border-[var(--color-border)] text-left"
      >
        <div>
          <span className="text-sm font-medium text-[var(--color-text-primary)]">
            {possessionLabel
              ? `Phase 2 — Regular EMI (from ${possessionLabel})`
              : 'EMI Schedule'}
          </span>
          <span className="ml-3 text-xs text-[var(--color-text-secondary)] font-mono">
            {rows.length} months · {formatINR(emiAmount ?? rows[0]?.emi ?? 0)}/mo
          </span>
        </div>
        <span className="text-[var(--color-text-muted)] text-sm">{open ? '−' : '+'}</span>
      </button>

      {open && (
        <>
          <div className="flex gap-2 px-4 py-2 border-b border-[var(--color-border)] bg-[var(--color-surface-raised)]">
            {(['monthly', 'yearly'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`px-3 py-1 rounded-lg text-xs capitalize ${
                  view === v
                    ? 'bg-[var(--color-accent)] text-white'
                    : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)]'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
          <div className="overflow-x-auto max-h-[400px] overflow-y-auto bg-[var(--color-surface)]">
            <table className="w-full min-w-[640px]">
              <thead>
                <tr className="text-left text-xs text-[var(--color-text-secondary)] border-l-4 border-l-[var(--color-surface-raised)]">
                  <th className="p-2 font-medium sticky top-0 z-10 bg-[var(--color-surface-raised)] border-b border-[var(--color-border)]">Period</th>
                  <th className="p-2 text-right font-medium sticky top-0 z-10 bg-[var(--color-surface-raised)] border-b border-[var(--color-border)]">Opening balance</th>
                  <th className="p-2 text-right font-medium sticky top-0 z-10 bg-[var(--color-surface-raised)] border-b border-[var(--color-border)]">EMI</th>
                  <th className="p-2 text-right font-medium sticky top-0 z-10 bg-[var(--color-surface-raised)] border-b border-[var(--color-border)]">Principal</th>
                  <th className="p-2 text-right font-medium sticky top-0 z-10 bg-[var(--color-surface-raised)] border-b border-[var(--color-border)]">Interest</th>
                  <th className="p-2 text-right font-medium sticky top-0 z-10 bg-[var(--color-surface-raised)] border-b border-[var(--color-border)]">Cum. interest</th>
                  <th className="p-2 text-right font-medium sticky top-0 z-10 bg-[var(--color-surface-raised)] border-b border-[var(--color-border)]">Closing balance</th>
                </tr>
              </thead>
              <tbody>
                {displayRows.map((r, i) => {
                  // Interest ratio for progressive heat coloring (1 = all interest, 0 = all principal)
                  const interestRatio = r.emi > 0 ? r.interest / r.emi : 0;
                  const isHalfway = i === halfPrincipalIndex;
                  const isPrepay = highlightPrepayment && r.isPrepayment;

                  return (
                    <>
                      {isHalfway && (
                        <tr key={`half-${i}`}>
                          <td
                            colSpan={7}
                            className="px-4 py-2 text-xs font-medium text-center text-[var(--color-accent-text)] bg-[var(--color-accent-light)] border-b border-[var(--color-accent)] border-l-4 border-l-[var(--color-accent-light)]"
                          >
                            ↑ 50% of principal repaid — you're halfway there
                          </td>
                        </tr>
                      )}
                      <tr
                        key={`${r.periodLabel}-${i}`}
                        className={`border-b border-[var(--color-border)] text-sm border-l-4 ${
                          isPrepay
                            ? 'border-l-[var(--color-warning)] bg-[#fffbf0]'
                            : 'border-l-transparent'
                        }`}
                      >
                        <td className="p-2 font-mono text-xs whitespace-nowrap">
                          {r.periodLabel}
                          {isPrepay && (
                            <span className="ml-1.5 text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-[var(--color-warning)] text-white align-middle">
                              Prepaid
                            </span>
                          )}
                        </td>
                        <td className="p-2 font-mono text-xs text-right">{formatINR(r.openingBalance)}</td>
                        <td className="p-2 font-mono text-xs text-right">{formatINR(r.emi)}</td>
                        <td className="p-2 font-mono text-xs text-right text-[var(--color-success)]">
                          {formatINR(r.principal)}
                        </td>
                        <td
                          className="p-2 font-mono text-xs text-right"
                          style={{
                            color: `color-mix(in srgb, var(--color-danger) ${Math.round(interestRatio * 100)}%, var(--color-success))`,
                          }}
                        >
                          {formatINR(r.interest)}
                        </td>
                        <td className="p-2 font-mono text-xs text-right">{formatINR(r.cumulativeInterest)}</td>
                        <td className="p-2 font-mono text-xs text-right">{formatINR(r.closingBalance)}</td>
                      </tr>
                    </>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-[var(--color-border)] bg-[var(--color-surface-raised)] border-l-4 border-l-[var(--color-surface-raised)]">
                  <td className="p-2 text-xs font-medium" colSpan={2}>Totals</td>
                  <td className="p-2 font-mono text-xs text-right font-medium">{formatINR(totalEmi)}</td>
                  <td className="p-2 font-mono text-xs text-right font-medium text-[var(--color-success)]">
                    {formatINR(rows.reduce((s, r) => s + r.principal, 0))}
                  </td>
                  <td className="p-2 font-mono text-xs text-right font-medium text-[var(--color-danger)]">
                    {formatINR(totalInterest)}
                  </td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

export default function AmortizationTable({
  preEMIRows = [],
  rows,
  emiAmount,
  possessionLabel,
  highlightPrepayment = false,
}: AmortizationTableProps) {
  const hasPreEMI = preEMIRows.length > 0;

  return (
    <div className="space-y-4">
      {hasPreEMI && <PreEMITable rows={preEMIRows} />}
      {rows.length > 0 && (
        <EMITable
          rows={rows}
          highlightPrepayment={highlightPrepayment}
          possessionLabel={possessionLabel}
          emiAmount={emiAmount}
        />
      )}
    </div>
  );
}
