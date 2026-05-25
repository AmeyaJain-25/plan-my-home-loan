import { useMemo } from 'react';
import { useApp, getLoanRequired } from '../../context/AppContext';
import {
  buildFullSchedule,
  calculateEMI,
  calculatePrepaymentTeaserStats,
  totalInterestFromSchedule,
  totalPreEMIInterest,
} from '../../lib/calculations';
import { formatINR, formatMonthYear } from '../../lib/formatters';
import CurrencyInput from '../shared/CurrencyInput';
import BankSelector from '../shared/BankSelector';
import TenureSlider from '../shared/TenureSlider';
import TrancheScheduleInput from '../shared/TrancheScheduleInput';
import DonutChart from '../shared/DonutChart';
import AmortizationTable from '../shared/AmortizationTable';
import PropertyDetailsPanel from '../shared/PropertyDetailsPanel';

export default function EMICalculator() {
  const { state, dispatch } = useApp();
  const principal = state.loanAmount ?? getLoanRequired(state) ?? 0;
  const rate = state.interestRate ?? 8.5;
  const tenureMonths = (state.tenureYears ?? 20) * 12;
  const isUC = state.propertyStatus === 'under_construction';
  const possession = state.possessionDate ?? state.loanStartDate;

  const { preEMIRows, amortizationRows } = useMemo(() => {
    if (principal <= 0) return { preEMIRows: [], amortizationRows: [] };
    return buildFullSchedule(
      isUC,
      state.tranches,
      principal,
      rate,
      tenureMonths,
      state.loanStartDate.month,
      state.loanStartDate.year,
      possession.month,
      possession.year,
      [],
    );
  }, [principal, rate, tenureMonths, isUC, state.tranches, state.loanStartDate, possession]);

  const emi = calculateEMI(principal, rate, tenureMonths);
  const emiInterest = totalInterestFromSchedule(amortizationRows);
  const preEMITotal = totalPreEMIInterest(preEMIRows);
  const totalInterest = emiInterest + preEMITotal;

  const teaser = useMemo(() => {
    if (principal <= 0) return null;
    return calculatePrepaymentTeaserStats(principal, rate, tenureMonths);
  }, [principal, rate, tenureMonths]);

  const preEMIMin = preEMIRows[0]?.preEMIInterest ?? 0;
  const preEMIMax = preEMIRows[preEMIRows.length - 1]?.preEMIInterest ?? 0;

  const donutSegments = useMemo(
    () =>
      isUC
        ? [
            { name: 'Principal', value: principal, color: 'var(--color-accent)' },
            { name: 'Pre-EMI Interest', value: preEMITotal, color: 'var(--color-warning)' },
            { name: 'EMI Interest', value: emiInterest, color: '#A09890' },
          ]
        : [
            { name: 'Principal', value: principal, color: 'var(--color-accent)' },
            { name: 'Interest', value: emiInterest, color: '#A09890' },
          ],
    [isUC, principal, preEMITotal, emiInterest],
  );

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-medium mb-1">EMI Calculator</h2>
        <p className="text-sm text-[var(--color-text-secondary)]">
          Know your monthly payment and total cost, down to the rupee.
        </p>
      </div>

      <section className="grid md:grid-cols-2 gap-4 p-6 rounded-2xl bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
        <CurrencyInput
          label="Loan Amount"
          value={state.loanAmount ?? principal}
          onChange={(v) => dispatch({ type: 'SET_LOAN_AMOUNT', value: v })}
        />
        <div className="space-y-1.5">
          <BankSelector
            selectedBank={state.selectedBank}
            rate={state.interestRate}
            onSelectBank={(name, r) => {
              dispatch({ type: 'SET_SELECTED_BANK', value: name });
              dispatch({ type: 'SET_INTEREST_RATE', value: r ?? null });
            }}
            onClear={() => {
              dispatch({ type: 'SET_SELECTED_BANK', value: null });
              dispatch({ type: 'SET_INTEREST_RATE', value: null });
            }}
            onRateChange={(r) => dispatch({ type: 'SET_INTEREST_RATE', value: r })}
          />
          {state.interestRate == null && (
            <p className="text-xs text-[var(--color-warning)] flex items-center gap-1">
              ⚠ Using default 8.5% p.a. — select a bank or enter your actual rate above.
            </p>
          )}
        </div>
        <div className="md:col-span-2">
          <TenureSlider
            value={state.tenureYears ?? 20}
            onChange={(y) => dispatch({ type: 'SET_TENURE_YEARS', value: y })}
          />
        </div>
        <div className="flex gap-2 items-end">
          <div>
            <label className="text-xs text-[var(--color-text-secondary)]">Loan start</label>
            <div className="flex gap-2 mt-1">
              <select
                className="px-2 py-2 rounded-[10px] bg-[var(--color-surface-raised)] text-sm"
                value={state.loanStartDate.month}
                onChange={(e) =>
                  dispatch({
                    type: 'SET_LOAN_START_DATE',
                    value: { ...state.loanStartDate, month: Number(e.target.value) },
                  })
                }
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {i + 1}
                  </option>
                ))}
              </select>
              <input
                type="number"
                className="w-24 px-2 py-2 rounded-[10px] bg-[var(--color-surface-raised)] font-mono text-sm"
                value={state.loanStartDate.year}
                onChange={(e) =>
                  dispatch({
                    type: 'SET_LOAN_START_DATE',
                    value: { ...state.loanStartDate, year: Number(e.target.value) },
                  })
                }
              />
            </div>
          </div>
        </div>
      </section>

      {isUC && (
        <section className="p-6 rounded-2xl bg-[var(--color-surface)] shadow-[var(--shadow-card)] space-y-4">
          <h3 className="font-medium">Disbursement schedule</h3>
          <TrancheScheduleInput
            tranches={state.tranches}
            loanRequired={principal}
            onChange={(t) => dispatch({ type: 'SET_TRANCHES', value: t })}
          />
          <div>
            <label className="text-xs text-[var(--color-text-secondary)]">Possession date</label>
            <div className="flex gap-2 mt-1">
              <select
                className="px-2 py-2 rounded-[10px] bg-[var(--color-surface-raised)]"
                value={possession.month}
                onChange={(e) =>
                  dispatch({
                    type: 'SET_POSSESSION_DATE',
                    value: { ...possession, month: Number(e.target.value) },
                  })
                }
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {i + 1}
                  </option>
                ))}
              </select>
              <input
                type="number"
                className="w-24 px-2 py-2 rounded-[10px] bg-[var(--color-surface-raised)] font-mono"
                value={possession.year}
                onChange={(e) =>
                  dispatch({
                    type: 'SET_POSSESSION_DATE',
                    value: { ...possession, year: Number(e.target.value) },
                  })
                }
              />
            </div>
          </div>
        </section>
      )}

      <section className="p-6 rounded-2xl bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
        {principal <= 0 ? (
          <div className="text-center py-6 space-y-2">
            <p className="text-sm text-[var(--color-text-secondary)]">
              Enter a loan amount and interest rate above to see your EMI.
            </p>
            <p className="text-xs text-[var(--color-text-muted)]">
              All fields are editable — fill them in directly.
            </p>
          </div>
        ) : !isUC ? (
          <div className="text-center">
            <p className="text-sm text-[var(--color-text-secondary)] mb-2">Monthly EMI</p>
            <p className="font-display text-5xl text-[var(--color-accent)] font-mono">{formatINR(emi)}</p>
            <p className="mt-4 text-sm text-[var(--color-text-secondary)]">
              Total interest: <span className="font-mono">{formatINR(emiInterest)}</span>
            </p>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Total payable: <span className="font-mono">{formatINR(principal + emiInterest)}</span>
            </p>
            {principal > 0 && (
              <p className="text-xs text-[var(--color-text-muted)] mt-3">
                For every ₹1 lakh borrowed, you pay{' '}
                {formatINR((emiInterest / principal) * 100000)} in interest
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            <div>
              <h4 className="text-sm font-medium text-[var(--color-text-secondary)] mb-2">
                Phase 1 — During Construction
              </h4>
              <p className="text-sm">
                Pre-EMI period:{' '}
                {formatMonthYear(state.loanStartDate.month, state.loanStartDate.year)} →{' '}
                {formatMonthYear(possession.month, possession.year)}
              </p>
              <p className="font-mono mt-2">
                Monthly pre-EMI: {formatINR(preEMIMin)} – {formatINR(preEMIMax)}/month
              </p>
              <p className="text-xs text-[var(--color-text-muted)] mt-1">
                You pay only interest on what the bank has released so far.
              </p>
              <p className="text-sm mt-2">
                Total pre-EMI cost: <span className="font-mono">{formatINR(preEMITotal)}</span>
              </p>
            </div>
            <div>
              <h4 className="text-sm font-medium text-[var(--color-text-secondary)] mb-2">
                Phase 2 — After Possession
              </h4>
              <p className="font-display text-4xl text-[var(--color-accent)] font-mono">{formatINR(emi)}</p>
              <p className="text-sm mt-2">EMI starts: month after possession</p>
              <p className="text-sm">Total EMI-phase interest: {formatINR(emiInterest)}</p>
            </div>
            <p className="text-sm font-medium border-t pt-4">
              All-in cost: {formatINR(totalInterest)} in interest over the life of this loan.
            </p>
          </div>
        )}
      </section>

      {principal > 0 && <DonutChart segments={donutSegments} />}

      {principal > 0 && (
        <AmortizationTable
          preEMIRows={preEMIRows}
          rows={amortizationRows}
          emiAmount={emi}
          possessionLabel={preEMIRows.length > 0 ? formatMonthYear(possession.month, possession.year) : undefined}
        />
      )}

      <PropertyDetailsPanel />

      {teaser && principal > 0 && (
        <section className="p-6 rounded-xl bg-[var(--color-surface-raised)] border border-[var(--color-border)]">
          <h3 className="font-medium mb-4">Could you pay less?</h3>
          <ul className="space-y-3 text-sm text-[var(--color-text-secondary)]">
            <li>
              💸 What if you put in {formatINR(teaser.annualPrepaymentAmount)} extra every year?
              You&apos;d save {formatINR(teaser.interestSavedAnnual)} in interest.
            </li>
            <li>
              📅 What if you made one extra EMI every year? Your loan would close{' '}
              {teaser.monthsEarlyOneExtraEmi} months early.
            </li>
            <li>
              📈 Even {formatINR(teaser.monthlyExtraFromYear2)} extra/month from year 2 could save
              you {formatINR(teaser.interestSavedMonthlyExtra)}.
            </li>
          </ul>
          <button
            type="button"
            onClick={() => dispatch({ type: 'SET_ACTIVE_TAB', tab: 'prepayment' })}
            className="mt-5 px-6 py-3 rounded-[10px] bg-[var(--color-accent)] text-white text-sm font-medium w-full sm:w-auto"
          >
            Simulate prepayments →
          </button>
        </section>
      )}
    </div>
  );
}
