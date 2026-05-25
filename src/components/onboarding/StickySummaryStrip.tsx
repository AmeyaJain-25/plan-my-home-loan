import { useState } from 'react';
import { useApp, getLoanRequired } from '../../context/AppContext';
import { calculateEMIBudget } from '../../lib/calculations';
import { formatINR } from '../../lib/formatters';

export default function StickySummaryStrip() {
  const { state } = useApp();
  const [expanded, setExpanded] = useState(false);
  const loanRequired = getLoanRequired(state);

  if (state.answersCount < 2) return null;

  const items: { label: string; value: string }[] = [];

  if (state.mode === 'PLANNER_MODE') {
    if (state.monthlyIncome != null) {
      items.push({ label: 'Take-home', value: `${formatINR(state.monthlyIncome)}/mo` });
    }
    if (state.monthlyIncome != null) {
      const comfort = calculateEMIBudget(
        state.monthlyIncome,
        state.fixedExpenses ?? 0,
        state.savingsToKeep,
        state.rentReleased,
        state.rentStops,
      );
      if (comfort > 0) {
        items.push({ label: 'EMI Budget', value: `${formatINR(comfort)}/mo` });
      }
    }
  } else {
    if (state.propertyValue != null) {
      items.push({ label: 'Property', value: formatINR(state.propertyValue) });
    }
    if (state.downPayment != null && state.propertyValue != null) {
      const dp = state.downPaymentIsPercent
        ? (state.propertyValue * state.downPayment) / 100
        : state.downPayment;
      items.push({ label: 'Down payment', value: formatINR(dp) });
    }
    if (loanRequired != null) {
      items.push({ label: 'Loan required', value: formatINR(loanRequired) });
    }
    if (state.loanAmount != null && state.mode === 'EXPLORER_MODE') {
      items.push({ label: 'Loan', value: formatINR(state.loanAmount) });
    }
  }

  if (items.length === 0) return null;

  return (
    <>
      {/* Desktop strip */}
      <div className="hidden sm:flex sticky top-0 z-20 bg-[var(--color-surface)] border-b border-[var(--color-border)] shadow-sm items-center gap-1 px-6 py-0 h-10">
        <span className="text-xs text-[var(--color-text-muted)] mr-2 shrink-0">Your numbers so far</span>
        <div className="flex items-center gap-0 flex-wrap">
          {items.map((item, i) => (
            <span key={item.label} className="flex items-center">
              {i > 0 && (
                <span className="mx-3 text-[var(--color-border)] select-none">|</span>
              )}
              <span className="text-xs text-[var(--color-text-muted)]">{item.label}</span>
              <span className="ml-1.5 text-xs font-mono font-medium text-[var(--color-text-primary)] tabular-nums">
                {item.value}
              </span>
            </span>
          ))}
        </div>
      </div>

      {/* Mobile — icon pill that expands to a popover */}
      <div className="sm:hidden sticky top-0 z-20 flex justify-end px-3 py-2">
        <div className="relative">
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--color-accent)] text-white text-xs font-medium shadow-[var(--shadow-card)]"
            aria-label="View summary"
          >
            <span>Σ</span>
            <span>{items.length} values</span>
          </button>
          {expanded && (
            <div className="absolute top-10 right-0 w-64 p-3 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] shadow-[var(--shadow-raised)] space-y-2">
              {items.map((item) => (
                <div key={item.label} className="flex justify-between items-baseline">
                  <span className="text-xs text-[var(--color-text-secondary)]">{item.label}</span>
                  <span className="text-xs font-mono font-medium text-[var(--color-text-primary)]">{item.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
