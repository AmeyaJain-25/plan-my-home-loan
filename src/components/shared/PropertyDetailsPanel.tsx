import { useState } from 'react';
import { useApp, getLoanRequired } from '../../context/AppContext';
import { formatINR, formatMonthYear } from '../../lib/formatters';

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-baseline py-2 border-b border-[var(--color-border)] last:border-b-0">
      <span className="text-xs text-[var(--color-text-muted)]">{label}</span>
      <span className="text-xs font-mono text-[var(--color-text-primary)] font-medium">{value}</span>
    </div>
  );
}

export default function PropertyDetailsPanel() {
  const { state } = useApp();
  const [open, setOpen] = useState(false);
  const loanRequired = getLoanRequired(state);

  const hasAnything =
    state.propertyValue != null ||
    state.downPayment != null ||
    state.propertyUse != null ||
    state.propertyStatus != null;

  if (!hasAnything) return null;

  return (
    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex justify-between items-center px-4 py-3 text-left"
      >
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-[var(--color-text-primary)]">Property details</span>
          {!open && (
            <span className="text-xs text-[var(--color-text-muted)] font-mono">
              {state.propertyValue != null ? formatINR(state.propertyValue) : ''}
              {loanRequired != null && state.propertyValue != null && (
                <> · Loan {formatINR(loanRequired)}</>
              )}
            </span>
          )}
        </div>
        <span className="text-[var(--color-text-muted)] text-sm">{open ? '−' : '+'}</span>
      </button>

      {open && (
        <div className="px-4 pb-3 border-t border-[var(--color-border)]">
          {/* Financial summary */}
          <div className="pt-2">
            {state.propertyValue != null && (
              <Row label="Property value" value={formatINR(state.propertyValue)} />
            )}
            {state.downPayment != null && (
              <Row
                label="Down payment"
                value={
                  state.downPaymentIsPercent
                    ? `${state.downPayment}%`
                    : formatINR(state.downPayment)
                }
              />
            )}
            {loanRequired != null && (
              <Row label="Loan required" value={formatINR(loanRequired)} />
            )}
          </div>

          {/* Property use */}
          {state.propertyUse && (
            <div className="mt-3 pt-3 border-t border-[var(--color-border)]">
              <Row
                label="Usage"
                value={state.propertyUse === 'self' ? 'Self-occupied' : 'Renting out'}
              />
              {state.propertyUse === 'rent' && state.expectedRentalIncome != null && (
                <Row
                  label="Expected rent"
                  value={`${formatINR(state.expectedRentalIncome)}/mo`}
                />
              )}
            </div>
          )}

          {/* Construction status */}
          {state.propertyStatus && (
            <div className="mt-3 pt-3 border-t border-[var(--color-border)]">
              <Row
                label="Status"
                value={
                  state.propertyStatus === 'ready'
                    ? 'Ready to move in'
                    : 'Under construction'
                }
              />
              {state.possessionDate && (
                <Row
                  label="Possession"
                  value={formatMonthYear(state.possessionDate.month, state.possessionDate.year)}
                />
              )}
            </div>
          )}

          {/* Disbursement stages */}
          {state.tranches.length > 0 && (
            <div className="mt-3 pt-3 border-t border-[var(--color-border)]">
              <p className="text-xs text-[var(--color-text-muted)] mb-2">Disbursement stages</p>
              {state.tranches.map((t, i) => (
                <Row
                  key={i}
                  label={`Stage ${i + 1}`}
                  value={`${formatINR(t.amount)} · ${formatMonthYear(t.month, t.year)}`}
                />
              ))}
            </div>
          )}

          {state.propertyStatus === 'under_construction' && (
            <p className="mt-3 text-xs text-[var(--color-text-muted)] italic">
              Pre-EMI interest during construction · Tax Planning coming soon
            </p>
          )}
        </div>
      )}
    </div>
  );
}
