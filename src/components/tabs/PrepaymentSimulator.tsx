import { useMemo } from 'react';
import { useApp, getLoanRequired } from '../../context/AppContext';
import {
  calculateEMI,
  calculateSavingsWithPrepayment,
  generateAmortizationSchedule,
  totalInterestFromSchedule,
} from '../../lib/calculations';
import { formatINR } from '../../lib/formatters';
import type { PrepaymentEvent, PrepaymentType } from '../../types';
import AmortizationTable from '../shared/AmortizationTable';
import BalanceLineChart from '../shared/LineChart';
import CurrencyInput from '../shared/CurrencyInput';
import NoLoanBanner from '../shared/NoLoanBanner';

function newEvent(): PrepaymentEvent {
  return {
    id: crypto.randomUUID(),
    whenType: 'after_months',
    afterMonths: 12,
    amount: 100000,
    type: 'reduce_tenure',
    frequency: 'once',
  };
}

const TYPE_OPTIONS: {
  value: PrepaymentType;
  label: string;
  description: string;
  outcome: string;
}[] = [
  {
    value: 'reduce_tenure',
    label: 'Finish loan earlier',
    description: 'Your EMI stays exactly the same.',
    outcome: 'Extra money cuts your principal — bank closes your loan sooner.',
  },
  {
    value: 'reduce_emi',
    label: 'Lower my monthly EMI',
    description: 'Your loan end date stays the same.',
    outcome:
      'Extra money cuts your principal — bank recalculates a smaller EMI for remaining months.',
  },
];

const FREQ_OPTIONS_UNUSED = null; void FREQ_OPTIONS_UNUSED;

export default function PrepaymentSimulator() {
  const { state, dispatch } = useApp();
  const principal = state.loanAmount ?? getLoanRequired(state) ?? 0;
  const rate = state.interestRate ?? 8.5;
  const tenureYears = state.tenureYears ?? 20;
  const tenureMonths = tenureYears * 12;

  const baseSchedule = useMemo(
    () =>
      principal > 0
        ? generateAmortizationSchedule(
            principal,
            rate,
            tenureMonths,
            state.loanStartDate.month,
            state.loanStartDate.year,
            [],
          )
        : [],
    [principal, rate, tenureMonths, state.loanStartDate],
  );

  const prepaySchedule = useMemo(
    () =>
      principal > 0
        ? generateAmortizationSchedule(
            principal,
            rate,
            tenureMonths,
            state.loanStartDate.month,
            state.loanStartDate.year,
            state.prepaymentEvents,
          )
        : [],
    [principal, rate, tenureMonths, state.loanStartDate, state.prepaymentEvents],
  );

  const savings = calculateSavingsWithPrepayment(baseSchedule, prepaySchedule);
  const baseEmi = calculateEMI(principal, rate, tenureMonths);
  const baseInterest = totalInterestFromSchedule(baseSchedule);
  const prepayInterest = totalInterestFromSchedule(prepaySchedule);
  const hasEvents = state.prepaymentEvents.length > 0;

  const chartData = useMemo(() => {
    const maxLen = Math.max(baseSchedule.length, prepaySchedule.length);
    const points = [];
    for (let y = 0; y <= Math.ceil(maxLen / 12); y++) {
      const bi = Math.min(y * 12, baseSchedule.length - 1);
      const pi = Math.min(y * 12, prepaySchedule.length - 1);
      points.push({
        year: state.loanStartDate.year + y,
        base: baseSchedule[bi]?.closingBalance ?? 0,
        withPrepay: prepaySchedule[pi]?.closingBalance ?? 0,
      });
    }
    return points;
  }, [baseSchedule, prepaySchedule, state.loanStartDate.year]);

  const updateEvent = (id: string, patch: Partial<PrepaymentEvent>) => {
    dispatch({
      type: 'SET_PREPAYMENT_EVENTS',
      events: state.prepaymentEvents.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    });
  };

  const removeEvent = (id: string) => {
    dispatch({
      type: 'SET_PREPAYMENT_EVENTS',
      events: state.prepaymentEvents.filter((e) => e.id !== id),
    });
  };

  const addEvent = () => {
    dispatch({
      type: 'SET_PREPAYMENT_EVENTS',
      events: [...state.prepaymentEvents, newEvent()],
    });
  };

  if (principal <= 0) {
    return (
      <div className="space-y-4">
        <div>
          <h2 className="text-xl font-medium">Prepayment Simulator</h2>
        </div>
        <NoLoanBanner message="Set your loan amount, rate, and tenure in the EMI Calculator tab first — then come back to simulate prepayments." />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h2 className="text-xl font-medium">Prepayment Simulator</h2>
        <p className="text-sm text-[var(--color-text-secondary)] mt-1">
          See exactly how much you save by paying extra — and when you&apos;ll actually be
          debt-free.
        </p>
      </div>

      {/* Explainer card */}
      <div className="p-4 rounded-xl bg-[var(--color-surface-raised)] border border-[var(--color-border)] text-sm text-[var(--color-text-secondary)] space-y-1">
        <p className="font-medium text-[var(--color-text-primary)]">How this works</p>
        <p>
          Any extra money you pay toward your loan reduces your outstanding principal
          immediately. That means the bank charges you interest on a smaller amount —
          so you pay less interest overall.
        </p>
        <p>
          Add one or more payments below. You choose the amount, when to pay, and how
          often. The chart and table below update instantly.
        </p>
      </div>

      {/* Loan summary bar */}
      {principal > 0 && (
        <div className="space-y-1.5">
          <div className="flex flex-wrap gap-4 text-sm">
            <span>
              Loan:{' '}
              <span className="font-mono font-medium">{formatINR(principal)}</span>
            </span>
            <span className="text-[var(--color-text-muted)]">·</span>
            <span>
              Rate:{' '}
              <span className="font-mono font-medium">{rate}%</span>
              {state.interestRate == null && (
                <span className="ml-1 text-xs text-[var(--color-warning)]">
                  (default — set in EMI Calculator)
                </span>
              )}
            </span>
            <span className="text-[var(--color-text-muted)]">·</span>
            <span>
              EMI:{' '}
              <span className="font-mono font-medium">{formatINR(baseEmi)}/mo</span>
            </span>
            <span className="text-[var(--color-text-muted)]">·</span>
            <span>
              Tenure:{' '}
              <span className="font-mono font-medium">{tenureYears} years</span>
            </span>
          </div>
        </div>
      )}

      {/* Prepayment schedule table */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-medium">Your prepayment schedule</h3>
            <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
              Add as many rows as you like — different amounts for different years.
            </p>
          </div>
          <button
            type="button"
            onClick={addEvent}
            className="px-4 py-2 rounded-[10px] bg-[var(--color-accent)] text-white text-sm"
          >
            + Add row
          </button>
        </div>

        {state.prepaymentEvents.length === 0 ? (
          <div className="py-8 rounded-xl border border-dashed border-[var(--color-border)] text-center text-sm text-[var(--color-text-muted)]">
            No extra payments added yet. Click <span className="font-medium">+ Add row</span> to start.
          </div>
        ) : (
          <div className="rounded-xl border border-[var(--color-border)] overflow-hidden">
            {/* Global effect toggle — applies to all events */}
            <div className="flex flex-wrap gap-2 px-4 py-3 border-b border-[var(--color-border)] bg-[var(--color-surface-raised)] items-center">
              <span className="text-xs text-[var(--color-text-secondary)]">After each payment:</span>
              {TYPE_OPTIONS.map((opt) => {
                const allMatch = state.prepaymentEvents.every((e) => e.type === opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      dispatch({
                        type: 'SET_PREPAYMENT_EVENTS',
                        events: state.prepaymentEvents.map((e) => ({ ...e, type: opt.value })),
                      })
                    }
                    title={`${opt.description} ${opt.outcome}`}
                    className={`px-3 py-1 rounded-lg text-xs ${
                      allMatch
                        ? 'bg-[var(--color-accent-light)] text-[var(--color-accent-text)] border border-[var(--color-accent)]'
                        : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)] border border-[var(--color-border)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
              <span className="text-xs text-[var(--color-text-muted)] ml-1">
                (applies to all rows)
              </span>
            </div>

            {/* Table header */}
            <div className="grid grid-cols-[80px_1fr_120px_100px_32px] gap-2 px-4 py-2 border-b border-[var(--color-border)] bg-[var(--color-surface-raised)] text-xs text-[var(--color-text-muted)] font-medium">
              <span>Year</span>
              <span>Amount</span>
              <span>Calendar year</span>
              <span>Frequency</span>
              <span />
            </div>

            {/* Rows */}
            {state.prepaymentEvents.map((ev) => {
              const startYear = Math.floor((ev.afterMonths ?? 12) / 12) + 1;
              const calYear = state.loanStartDate.year + startYear - 1;
              return (
                <div
                  key={ev.id}
                  className="grid grid-cols-[80px_1fr_120px_100px_32px] gap-2 items-center px-4 py-2 border-b border-[var(--color-border)] last:border-b-0"
                >
                  {/* Year selector */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        startYear > 1 &&
                        updateEvent(ev.id, { afterMonths: (startYear - 2) * 12, whenType: 'after_months' })
                      }
                      className="w-6 h-6 rounded text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-raised)] text-sm disabled:opacity-30"
                      disabled={startYear <= 1}
                    >
                      −
                    </button>
                    <span className="font-mono text-sm text-center w-8">Yr {startYear}</span>
                    <button
                      type="button"
                      onClick={() =>
                        startYear < tenureYears &&
                        updateEvent(ev.id, { afterMonths: startYear * 12, whenType: 'after_months' })
                      }
                      className="w-6 h-6 rounded text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-raised)] text-sm disabled:opacity-30"
                      disabled={startYear >= tenureYears}
                    >
                      +
                    </button>
                  </div>

                  {/* Amount */}
                  <CurrencyInput
                    compact
                    value={ev.amount}
                    onChange={(v) => updateEvent(ev.id, { amount: v ?? 0 })}
                  />

                  {/* Calendar year */}
                  <span className="text-xs text-[var(--color-text-muted)] font-mono">{calYear}</span>

                  {/* Frequency toggle */}
                  <button
                    type="button"
                    onClick={() =>
                      updateEvent(ev.id, {
                        frequency: (ev.frequency ?? 'once') === 'once' ? 'yearly' : 'once',
                      })
                    }
                    className={`px-2 py-1 rounded-lg text-xs ${
                      (ev.frequency ?? 'once') === 'yearly'
                        ? 'bg-[var(--color-accent-light)] text-[var(--color-accent-text)] border border-[var(--color-accent)]'
                        : 'bg-[var(--color-surface-raised)] text-[var(--color-text-secondary)]'
                    }`}
                    title={(ev.frequency ?? 'once') === 'yearly' ? 'Every year from this year' : 'One-time only'}
                  >
                    {(ev.frequency ?? 'once') === 'yearly' ? 'Every yr' : 'Once'}
                  </button>

                  {/* Remove */}
                  <button
                    type="button"
                    onClick={() => removeEvent(ev.id)}
                    className="text-[var(--color-text-muted)] hover:text-[var(--color-danger)] text-lg leading-none"
                    aria-label="Remove"
                  >
                    ×
                  </button>
                </div>
              );
            })}

            {/* Summary footer */}
            <div className="px-4 py-2 bg-[var(--color-surface-raised)] text-xs text-[var(--color-text-muted)]">
              {state.prepaymentEvents.length} payment{state.prepaymentEvents.length !== 1 ? 's' : ''} scheduled ·{' '}
              {formatINR(state.prepaymentEvents.reduce((s, e) => s + e.amount, 0))} total across all entries
            </div>
          </div>
        )}
      </section>

      {/* Results — always show if principal is set, even with no events */}
      {principal > 0 && (
        <>
          {/* Comparison card */}
          <section className="p-6 rounded-2xl bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
            <h3 className="font-medium mb-4">Impact</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-[var(--color-text-secondary)] text-xs border-b border-[var(--color-border)]">
                    <th className="py-2 text-left w-1/3" />
                    <th className="py-2 text-right">Without prepayment</th>
                    <th className="py-2 text-right text-[var(--color-accent)]">
                      With your payments
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  <tr>
                    <td className="py-3 text-[var(--color-text-secondary)]">Monthly EMI</td>
                    <td className="py-3 font-mono text-right">{formatINR(baseEmi)}</td>
                    <td className="py-3 font-mono text-right text-[var(--color-accent)]">
                      {formatINR(prepaySchedule[0]?.emi ?? baseEmi)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 text-[var(--color-text-secondary)]">Total interest paid</td>
                    <td className="py-3 font-mono text-right">{formatINR(baseInterest)}</td>
                    <td className="py-3 font-mono text-right text-[var(--color-accent)]">
                      {formatINR(prepayInterest)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 text-[var(--color-text-secondary)]">Loan closes in</td>
                    <td className="py-3 font-mono text-right">
                      {Math.ceil(baseSchedule.length / 12)} yrs {baseSchedule.length % 12} mo
                    </td>
                    <td className="py-3 font-mono text-right text-[var(--color-accent)]">
                      {Math.ceil(prepaySchedule.length / 12)} yrs{' '}
                      {prepaySchedule.length % 12} mo
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {hasEvents && savings.interestSaved > 0 && (
              <div className="mt-5 p-4 rounded-xl bg-[var(--color-accent-light)] text-center">
                <p className="text-lg font-medium text-[var(--color-accent-text)]">
                  You save {formatINR(savings.interestSaved)} in interest
                </p>
                {savings.monthsEarly > 0 && (
                  <p className="text-sm text-[var(--color-accent-text)] mt-1 opacity-80">
                    and close the loan {savings.monthsEarly} months early
                  </p>
                )}
              </div>
            )}

            {!hasEvents && (
              <p className="mt-4 text-center text-sm text-[var(--color-text-muted)]">
                Add a payment above to see the impact.
              </p>
            )}
          </section>

          {hasEvents && (
            <>
              <section>
                <h3 className="font-medium mb-3">Outstanding balance over time</h3>
                <p className="text-xs text-[var(--color-text-muted)] mb-3">
                  The green line shows how much faster your loan shrinks with your extra
                  payments.
                </p>
                <BalanceLineChart data={chartData} />
              </section>
              <section>
                <h3 className="font-medium mb-3">Month-by-month breakdown</h3>
                <AmortizationTable rows={prepaySchedule} highlightPrepayment />
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}
