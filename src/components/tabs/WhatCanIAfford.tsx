import { useMemo, useRef, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, CartesianGrid, Legend,
} from 'recharts';
import { useApp, getLoanRequired } from '../../context/AppContext';
import {
  calculateEMI,
  calculateEMIBudget,
  calculateMaxLoan,
  generateAmortizationSchedule,
  totalInterestFromSchedule,
} from '../../lib/calculations';
import { formatINR, formatINRCompact } from '../../lib/formatters';
import CurrencyInput from '../shared/CurrencyInput';
import BankSelector from '../shared/BankSelector';
import TenureSlider from '../shared/TenureSlider';
import RateSensitivityTable from '../shared/RateSensitivityTable';

const SCENARIO_COLS = [
  { label: 'Comfortable', frac: 0.5 },
  { label: 'Stretch', frac: 0.65 },
  { label: 'Max push', frac: 0.8 },
];

function ScenarioCard({
  maxL, emi, tenure, colLabel, isAffordable, isSelected, onSelect,
}: {
  maxL: number; emi: number; tenure: number; colLabel: string;
  isAffordable: boolean; isSelected: boolean; onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`p-4 rounded-xl text-left text-sm transition-all ${
        isSelected
          ? 'bg-[var(--color-accent-light)] border-2 border-[var(--color-accent)] shadow-[var(--shadow-card)]'
          : 'bg-[var(--color-surface)] border border-[var(--color-border)] hover:shadow-[var(--shadow-card)] hover:border-[var(--color-accent)]'
      }`}
    >
      <div className="flex justify-between items-start mb-2">
        <span className="text-xs text-[var(--color-text-muted)]">{tenure} yr · {colLabel}</span>
        <span className={`text-xs px-1.5 py-0.5 rounded-md ${isAffordable ? 'bg-[var(--color-success)]/10 text-[var(--color-success)]' : 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]'}`}>
          {isAffordable ? 'Comfortable' : 'Tight'}
        </span>
      </div>
      <p className={`font-mono font-medium text-base ${isSelected ? 'text-[var(--color-accent)]' : 'text-[var(--color-text-primary)]'}`}>
        Borrow up to {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(maxL)}
      </p>
      <p className="text-xs text-[var(--color-text-muted)] mt-1">
        EMI {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(emi)}/mo
      </p>
      {isSelected && (
        <p className="text-xs text-[var(--color-accent-text)] mt-1.5 font-medium">
          ✓ Selected — see tenure options below ↓
        </p>
      )}
    </button>
  );
}

export default function WhatCanIAfford() {
  const { state, dispatch } = useApp();

  // Section 3 auto-expands if property data already in state
  const loanRequired = getLoanRequired(state) ?? 0;
  const [propertyExpanded, setPropertyExpanded] = useState(loanRequired > 0);
  const [dpPercent, setDpPercent] = useState(false);
  const [selectedLoan, setSelectedLoan] = useState<number | null>(null);
  const section3Ref = useRef<HTMLElement>(null);
  // annualLumpSum from AppState is the single source of truth for the annual prepayment in this tab
  const manualPrepay = state.annualLumpSum;
  const setManualPrepay = (v: number | null) =>
    dispatch({ type: 'SET_ANNUAL_LUMP_SUM', amount: v });

  const rate = state.interestRate ?? 8.5;
  const tenureYears = state.tenureYears ?? 20;
  const tenureMonths = tenureYears * 12;

  // ── Section 1: finances ──────────────────────────────────────────────────
  // Expenses and savings default to 0 if not entered — income alone is enough
  const emiBudget = useMemo(() => {
    if (state.monthlyIncome == null) return 0;
    return calculateEMIBudget(
      state.monthlyIncome,
      state.fixedExpenses ?? 0,
      state.savingsToKeep,
      state.rentReleased,
      state.rentStops,
    );
  }, [state]);

  const bankApprovalEmi = (state.monthlyIncome ?? 0) * 0.4;
  const maxLoanComfort = calculateMaxLoan(emiBudget * 0.65, rate, tenureMonths);
  const maxLoanBank = calculateMaxLoan(bankApprovalEmi, rate, tenureMonths);
  // Income alone is enough to show bank/tenure and calculations; expenses default to 0
  const hasFinances = state.monthlyIncome != null;

  const applyScenarioLoan = (loanAmt: number) => {
    const rounded = Math.round(loanAmt / 100000) * 100000;
    dispatch({ type: 'SET_PROPERTY_VALUE', value: rounded });
    dispatch({ type: 'SET_DOWN_PAYMENT', value: 0, isPercent: false });
    dispatch({ type: 'SET_LOAN_AMOUNT', value: null });
    dispatch({ type: 'SET_BUDGET_EXPLORING', exploring: false });
    setSelectedLoan(rounded);
    setPropertyExpanded(true);
    // Scroll to Section 3 after state update settles
    setTimeout(() => {
      section3Ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const clearScenario = () => {
    setSelectedLoan(null);
    dispatch({ type: 'SET_PROPERTY_VALUE', value: null });
    dispatch({ type: 'SET_DOWN_PAYMENT', value: null });
    dispatch({ type: 'SET_LOAN_AMOUNT', value: null });
  };

  // ── Section 2: scenario grid ─────────────────────────────────────────────
  const tenureRows = [
    Math.max(1, tenureYears - 10),
    Math.max(1, tenureYears - 5),
    tenureYears,
  ];

  // ── Section 3: specific property ─────────────────────────────────────────
  const loanEmi = loanRequired > 0 ? calculateEMI(loanRequired, rate, tenureMonths) : 0;
  const hasLoanEstimate = loanRequired > 0;

  const emiStatus: 'success' | 'warning' | 'danger' | 'none' =
    !hasLoanEstimate
      ? 'none'
      : loanEmi <= emiBudget
        ? 'success'
        : loanEmi <= bankApprovalEmi
          ? 'warning'
          : 'danger';

  const propertyValue = state.propertyValue ?? state.budgetMax ?? 0;

  // Derived best tenure — kept outside recommendation memo so the CTA button can use it directly
  const bestTenure = useMemo(() => {
    if (!hasFinances || !hasLoanEstimate || loanRequired <= 0 || emiBudget <= 0) return null;
    const found = [5, 10, 15, 20, 25, 30].find((yr) =>
      calculateEMI(loanRequired, rate, yr * 12) <= emiBudget * 0.8
    );
    return found ?? null;
  }, [loanRequired, rate, emiBudget, hasFinances, hasLoanEstimate]);

  const recommendation = useMemo(() => {
    if (!hasFinances || !hasLoanEstimate || loanRequired <= 0) return null;

    if (!bestTenure) {
      const emi30 = calculateEMI(loanRequired, rate, 30 * 12);
      const shortfall = emi30 - emiBudget;
      return {
        fits: false as const,
        text: `Even at 30 years, the EMI of ${formatINR(emi30)}/mo exceeds your budget of ${formatINR(emiBudget)}/mo by ${formatINR(shortfall)}. Consider a larger down payment to reduce the loan, or increase your savings before applying.`,
      };
    }

    const bestEmi = calculateEMI(loanRequired, rate, bestTenure * 12);
    const bestSchedule = generateAmortizationSchedule(loanRequired, rate, bestTenure * 12, state.loanStartDate.month, state.loanStartDate.year);
    const bestInterest = totalInterestFromSchedule(bestSchedule);
    const worstSchedule = generateAmortizationSchedule(loanRequired, rate, 30 * 12, state.loanStartDate.month, state.loanStartDate.year);
    const worstInterest = totalInterestFromSchedule(worstSchedule);
    const interestSaved = worstInterest - bestInterest;

    return {
      fits: true as const,
      bestEmi,
      bestInterest,
      interestSaved: interestSaved > 0 ? interestSaved : 0,
      text: bestTenure === 30
        ? `A ${bestTenure}-year tenure keeps your EMI at ${formatINR(bestEmi)}/mo — within your budget of ${formatINR(emiBudget)}/mo.`
        : `The shortest tenure your budget can comfortably handle is ${bestTenure} years at ${formatINR(bestEmi)}/mo. Compared to a 30-year loan, you'd save ${formatINR(interestSaved)} in interest — and be debt-free ${30 - bestTenure} years earlier.`,
    };
  }, [bestTenure, loanRequired, rate, emiBudget, hasFinances, hasLoanEstimate, state.loanStartDate]);

  return (
    <div className="space-y-8">
      {/* ── Header ── */}
      <div>
        <h2 className="text-xl font-medium">What Can I Afford?</h2>
        <p className="text-sm text-[var(--color-text-secondary)] mt-1">
          Start with what you earn. Find out how much you can borrow — and whether a specific property fits.
        </p>
      </div>

      {/* ══════════════════════════════════════════════════════════════════
          SECTION 1 — Your finances
      ══════════════════════════════════════════════════════════════════ */}
      <section className="space-y-6">
        <div className="flex items-center gap-3">
          <span className="w-6 h-6 rounded-full bg-[var(--color-accent)] text-white text-xs flex items-center justify-center font-medium shrink-0">1</span>
          <h3 className="font-medium">Your finances</h3>
        </div>

        <div className="grid md:grid-cols-2 gap-4 p-6 rounded-2xl bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
          <div>
            <CurrencyInput
              label="Monthly Take-Home (after taxes)"
              badge="monthly"
              value={state.monthlyIncome}
              onChange={(v) => dispatch({ type: 'SET_MONTHLY_INCOME', value: v })}
            />
            {state.monthlyIncome != null && state.monthlyIncome > 0 && (
              <p className="text-xs text-[var(--color-text-muted)] mt-1 font-mono">
                = {formatINR(state.monthlyIncome * 12)} per year
              </p>
            )}
            <p className="text-xs text-[var(--color-text-muted)] mt-1">
              What lands in your account each month — not your CTC.
            </p>
          </div>
          <div>
            <CurrencyInput
              label="Monthly Expenses"
              badge="monthly"
              value={state.fixedExpenses}
              onChange={(v) => dispatch({ type: 'SET_FIXED_EXPENSES', value: v })}
            />
            <p className="text-xs text-[var(--color-text-muted)] mt-1">
              Rent, groceries, existing EMIs, school fees, utilities.
            </p>
          </div>
          <div>
            <CurrencyInput
              label="Monthly Savings to Keep"
              badge="monthly"
              value={state.savingsToKeep}
              onChange={(v) => dispatch({ type: 'SET_SAVINGS_TO_KEEP', value: v ?? 0 })}
            />
            <p className="text-xs text-[var(--color-text-muted)] mt-1">
              SIPs, RD — we won&apos;t touch this.
            </p>
          </div>

          {/* Rent intent — full-width, always shown */}
          <div className="md:col-span-2 pt-2 border-t border-[var(--color-border)]">
            <p className="text-sm text-[var(--color-text-secondary)] mb-2">
              Will you <span className="font-bold">stop</span> paying rent after buying?
            </p>
            <div className="flex gap-2 mb-3">
              <button
                type="button"
                onClick={() => dispatch({ type: 'SET_RENT_STOPS', rentStops: true })}
                className={`px-4 py-2 rounded-xl text-sm transition-colors ${
                  state.rentStops
                    ? 'bg-[var(--color-accent-light)] text-[var(--color-accent-text)] border border-[var(--color-accent)]'
                    : 'bg-[var(--color-surface-raised)] text-[var(--color-text-secondary)] border border-transparent'
                }`}
              >
                Yes — I'll move in
              </button>
              <button
                type="button"
                onClick={() => dispatch({ type: 'SET_RENT_STOPS', rentStops: false, rentReleased: 0 })}
                className={`px-4 py-2 rounded-xl text-sm transition-colors ${
                  !state.rentStops
                    ? 'bg-[var(--color-accent-light)] text-[var(--color-accent-text)] border border-[var(--color-accent)]'
                    : 'bg-[var(--color-surface-raised)] text-[var(--color-text-secondary)] border border-transparent'
                }`}
              >
                No — or I don't pay rent
              </button>
            </div>
            {state.rentStops ? (
              <div className="max-w-xs">
                <CurrencyInput
                  label="How much rent do you currently pay?"
                  badge="monthly"
                  value={state.rentReleased || null}
                  onChange={(v) =>
                    dispatch({ type: 'SET_RENT_STOPS', rentStops: true, rentReleased: v ?? 0 })
                  }
                />
                <p className="text-xs text-[var(--color-text-muted)] mt-1">
                  This amount gets added back to your EMI budget once you move in.
                </p>
              </div>
            ) : (
              <p className="text-xs text-[var(--color-text-muted)]">
                If you pay rent, make sure it&apos;s already included in your Monthly Expenses above.
              </p>
            )}
          </div>
        </div>

        {/* EMI Budget derived card */}
        <div className="p-6 rounded-2xl bg-[var(--color-accent-light)] border border-[var(--color-border)]">
          <p className="text-xs text-[var(--color-text-secondary)] mb-3 font-medium uppercase tracking-wide">
            Your EMI Budget — how we calculated it
          </p>
          {!hasFinances && (
            <p className="text-xs text-[var(--color-warning)] mb-3">
              ↑ Enter your income and expenses above to see your EMI budget.
            </p>
          )}
          <div className="space-y-1 text-sm font-mono mb-4">
            <div className="flex justify-between">
              <span className="text-[var(--color-text-secondary)]">Take-home income</span>
              <span>+ {formatINR(state.monthlyIncome ?? 0)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--color-text-secondary)]">Fixed expenses</span>
              <span className="text-[var(--color-danger)]">− {formatINR(state.fixedExpenses ?? 0)}</span>
            </div>
            {state.savingsToKeep > 0 && (
              <div className="flex justify-between">
                <span className="text-[var(--color-text-secondary)]">Savings protected</span>
                <span className="text-[var(--color-danger)]">− {formatINR(state.savingsToKeep)}</span>
              </div>
            )}
            {state.rentStops && state.rentReleased > 0 && (
              <div className="flex justify-between">
                <span className="text-[var(--color-text-secondary)]">Rent freed on move-in</span>
                <span className="text-[var(--color-success)]">+ {formatINR(state.rentReleased)}</span>
              </div>
            )}
            <div className="border-t border-[var(--color-border)] pt-2 mt-2 flex justify-between font-medium text-base">
              <span className="text-[var(--color-accent-text)]">Available for EMI</span>
              <span className="text-[var(--color-accent)] font-display text-xl">{formatINR(emiBudget)}/mo</span>
            </div>
          </div>

          {/* Max loan pair — right below the budget */}
          {hasFinances && emiBudget > 0 && (
            <div className="grid grid-cols-2 gap-3 border-t border-[var(--color-border)] pt-4 mt-2">
              <div>
                <p className="text-xs text-[var(--color-text-muted)]">Max loan — your comfort</p>
                <p className="font-mono font-medium text-[var(--color-accent-text)]">{formatINR(maxLoanComfort)}</p>
                <p className="text-xs text-[var(--color-text-muted)]">at 65% of budget · {tenureYears} yr · {rate}%</p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-muted)]">Max loan — bank will approve</p>
                <p className="font-mono font-medium text-[var(--color-accent-text)]">{formatINR(maxLoanBank)}</p>
                <p className="text-xs text-[var(--color-text-muted)]">at 40% of income · {tenureYears} yr · {rate}%</p>
              </div>
            </div>
          )}
        </div>

        {/* Rate + tenure for Goal 1 — needed for scenario grid */}
        {hasFinances && (
          <div className="grid md:grid-cols-2 gap-4 p-6 rounded-2xl bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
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
                <p className="text-xs text-[var(--color-warning)]">
                  ⚠ Using default 8.5% — select a bank above for accuracy.
                </p>
              )}
            </div>
            <TenureSlider value={tenureYears} onChange={(y) => dispatch({ type: 'SET_TENURE_YEARS', value: y })} />
          </div>
        )}
      </section>

      {/* ══════════════════════════════════════════════════════════════════
          SECTION 2 — Explore: how much can I borrow?
      ══════════════════════════════════════════════════════════════════ */}
      <section className="space-y-4">
        <div className="flex items-center gap-3">
          <span className="w-6 h-6 rounded-full bg-[var(--color-accent)] text-white text-xs flex items-center justify-center font-medium shrink-0">2</span>
          <div>
            <h3 className="font-medium">How much can you borrow?</h3>
            <p className="text-xs text-[var(--color-text-muted)]">
              Based on your budget — different tenures and EMI commitments.
            </p>
          </div>
        </div>

        {!hasFinances || emiBudget <= 0 ? (
          <div className="py-8 rounded-xl border border-dashed border-[var(--color-border)] text-center text-sm text-[var(--color-text-muted)]">
            Enter your income and expenses above to see what you can borrow.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {tenureRows.map((tenure) =>
              SCENARIO_COLS.map((col) => {
                const colEmi = emiBudget * col.frac;
                const maxL = calculateMaxLoan(colEmi, rate, tenure * 12);
                const emi = calculateEMI(maxL, rate, tenure * 12);
                const isAffordable = emi <= emiBudget * 0.65;
                return (
                  <ScenarioCard
                    key={`${tenure}-${col.label}`}
                    maxL={maxL}
                    emi={emi}
                    tenure={tenure}
                    colLabel={col.label}
                    isAffordable={isAffordable}
                    isSelected={selectedLoan === Math.round(maxL / 100000) * 100000}
                    onSelect={() => applyScenarioLoan(maxL)}
                  />
                );
              })
            )}
          </div>
        )}
        {hasFinances && emiBudget > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            {selectedLoan == null ? (
              <>
                <p className="text-xs text-[var(--color-text-muted)]">
                  Tap a card to see tenure options for that loan in Section 3.
                </p>
                {maxLoanComfort > 0 && (
                  <button
                    type="button"
                    onClick={() => applyScenarioLoan(maxLoanComfort)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] border border-[var(--color-accent)] text-[var(--color-accent)] text-sm font-medium hover:bg-[var(--color-accent-light)] transition-colors"
                  >
                    Try a ₹{Math.round(maxLoanComfort / 100000)}L loan →
                  </button>
                )}
              </>
            ) : (
              <>
                <p className="text-xs text-[var(--color-accent-text)] font-medium">
                  Showing options for ₹{Math.round(selectedLoan / 100000)}L loan. Scroll down to see Section 3.
                </p>
                <button
                  type="button"
                  onClick={clearScenario}
                  className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-accent)] underline underline-offset-2"
                >
                  Enter your own amount
                </button>
              </>
            )}
          </div>
        )}
      </section>

      {/* Section 2 — Tenure vs max loan chart */}

      {/* ══════════════════════════════════════════════════════════════════
          SECTION 3 — Check a specific property (only after income is set)
      ══════════════════════════════════════════════════════════════════ */}
      {hasFinances && <section ref={section3Ref} className="rounded-2xl border border-[var(--color-border)] overflow-hidden">
        <button
          type="button"
          onClick={() => setPropertyExpanded(!propertyExpanded)}
          className="w-full flex justify-between items-center px-6 py-4 text-left bg-[var(--color-surface)]"
        >
          <div className="flex items-center gap-3">
            <span className="w-6 h-6 rounded-full bg-[var(--color-accent)] text-white text-xs flex items-center justify-center font-medium shrink-0">3</span>
            <div>
              <p className="font-medium">Have a specific property in mind?</p>
              <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                {propertyExpanded
                  ? 'Check if the EMI fits your budget'
                  : 'Enter house price → get feasibility verdict, best deal, rate sensitivity'}
              </p>
            </div>
          </div>
          <span className="text-[var(--color-text-muted)] text-lg ml-4">{propertyExpanded ? '−' : '+'}</span>
        </button>

        {propertyExpanded && (
          <div className="px-6 pb-6 space-y-8 border-t border-[var(--color-border)]">
            {/* Property inputs */}
            <div className="grid md:grid-cols-2 gap-4 pt-6">
              <div>
                <div className="flex items-center justify-between mb-1 h-6">
                  <label className="text-xs text-[var(--color-text-secondary)]">House Price</label>
                  {selectedLoan != null && (
                    <button
                      type="button"
                      onClick={clearScenario}
                      className="text-xs text-[var(--color-accent)] hover:underline"
                    >
                      Enter your own
                    </button>
                  )}
                </div>
                {selectedLoan != null ? (
                  <div className="flex items-center gap-1 bg-[var(--color-accent-light)] rounded-[10px] px-3 py-3 border border-[var(--color-accent)]">
                    <span className="text-[var(--color-accent-text)] font-mono text-sm">₹</span>
                    <span className="flex-1 font-mono text-[var(--color-accent-text)] font-medium">
                      {state.propertyValue?.toLocaleString('en-IN') ?? ''}
                    </span>
                    <span className="text-xs text-[var(--color-accent-text)] opacity-70">from selection</span>
                  </div>
                ) : (
                  <CurrencyInput
                    value={state.propertyValue}
                    onChange={(v) => {
                      dispatch({ type: 'SET_PROPERTY_VALUE', value: v });
                      if (v != null) dispatch({ type: 'SET_BUDGET_EXPLORING', exploring: false });
                    }}
                  />
                )}
              </div>
              <div>
                <div className="flex items-center justify-between mb-1 h-6">
                  <label className="text-xs text-[var(--color-text-secondary)]">Down Payment</label>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => { setDpPercent(false); dispatch({ type: 'SET_DOWN_PAYMENT', value: null }); }}
                      className={`px-2 py-0.5 rounded-md text-xs ${!dpPercent ? 'bg-[var(--color-accent-light)] text-[var(--color-accent-text)] border border-[var(--color-accent)]' : 'bg-[var(--color-surface-raised)] text-[var(--color-text-muted)]'}`}
                    >
                      ₹ amount
                    </button>
                    <button
                      type="button"
                      onClick={() => { setDpPercent(true); dispatch({ type: 'SET_DOWN_PAYMENT', value: null }); }}
                      className={`px-2 py-0.5 rounded-md text-xs ${dpPercent ? 'bg-[var(--color-accent-light)] text-[var(--color-accent-text)] border border-[var(--color-accent)]' : 'bg-[var(--color-surface-raised)] text-[var(--color-text-muted)]'}`}
                    >
                      % of price
                    </button>
                  </div>
                </div>
                {dpPercent ? (
                  <>
                    <div className="flex items-center gap-1 bg-[var(--color-surface-raised)] rounded-[10px] px-3 py-3 focus-within:bg-white focus-within:shadow-[var(--shadow-input-focus)]">
                      <input
                        type="number" min={0} max={100} step={1} inputMode="decimal"
                        placeholder="e.g. 20"
                        value={state.downPayment ?? ''}
                        onChange={(e) => {
                          dispatch({ type: 'SET_DOWN_PAYMENT', value: Number(e.target.value) || null, isPercent: true });
                          dispatch({ type: 'SET_LOAN_AMOUNT', value: null });
                        }}
                        className="flex-1 bg-transparent outline-none font-mono text-[var(--color-text-primary)] min-w-0"
                      />
                      <span className="text-[var(--color-text-secondary)] font-mono text-sm">%</span>
                    </div>
                    {state.propertyValue != null && state.downPayment != null && state.downPayment > 0 && (
                      <p className="text-xs text-[var(--color-text-muted)] mt-1 font-mono">
                        = {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(
                            Math.round(state.propertyValue * state.downPayment / 100)
                          )}
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <CurrencyInput
                      value={state.downPayment}
                      onChange={(v) => {
                        dispatch({ type: 'SET_DOWN_PAYMENT', value: v });
                        dispatch({ type: 'SET_LOAN_AMOUNT', value: null });
                      }}
                    />
                    {state.propertyValue != null && state.downPayment != null && state.downPayment > 0 && (
                      <p className="text-xs text-[var(--color-text-muted)] mt-1 font-mono">
                        = {Math.round(state.downPayment / state.propertyValue * 100)}% of house price
                      </p>
                    )}
                  </>
                )}
              </div>
              {loanRequired > 0 && (
                <div className="md:col-span-2 space-y-1.5">
                  <p className="text-sm bg-[var(--color-accent-light)] text-[var(--color-accent-text)] px-3 py-2 rounded-xl font-mono">
                    Loan Required: {formatINR(loanRequired)}
                  </p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    Note: you&apos;ll also need ~5–8% of property value as cash for registration &amp; stamp duty — banks don&apos;t include this in the loan.
                  </p>
                </div>
              )}
            </div>

            {/* Feasibility three-card panel */}
            {hasLoanEstimate && (
              <div className="space-y-4">
                <h4 className="text-sm font-medium text-[var(--color-text-secondary)] uppercase tracking-wide">Feasibility check</h4>
                <div className="grid md:grid-cols-3 gap-4">
                  {[
                    { label: 'Your EMI Budget', value: emiBudget, sub: 'What you can comfortably pay' },
                    { label: 'Bank Approval Limit', value: bankApprovalEmi, sub: '~40% of monthly income' },
                    {
                      label: 'EMI for This Loan',
                      value: loanEmi,
                      sub:
                        emiStatus === 'success' ? '✓ Within your comfort zone'
                        : emiStatus === 'warning' ? '⚠ Manageable, but tight'
                        : '✗ Bank may not approve',
                      color: emiStatus,
                    },
                  ].map((card) => (
                    <div key={card.label} className="p-4 rounded-xl bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
                      <p className="text-xs text-[var(--color-text-secondary)]">{card.label}</p>
                      <p className={`font-mono text-2xl mt-1 ${
                        card.color === 'success' ? 'text-[var(--color-success)]'
                        : card.color === 'warning' ? 'text-[var(--color-warning)]'
                        : card.color === 'danger' ? 'text-[var(--color-danger)]'
                        : ''
                      }`}>
                        {formatINR(card.value)}
                      </p>
                      <p className="text-xs text-[var(--color-text-muted)] mt-1">{card.sub}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Rate sensitivity */}
            {loanRequired > 0 && (
              <div className="space-y-3">
                <h4 className="text-sm font-medium text-[var(--color-text-secondary)] uppercase tracking-wide">Rate sensitivity</h4>
                <p className="text-xs text-[var(--color-text-muted)]">
                  Floating rates change over 20–30 years. This shows how your EMI shifts with rate moves.
                </p>
                <RateSensitivityTable principal={loanRequired} tenureMonths={tenureMonths} currentRate={rate} />
              </div>
            )}

            {/* Tenure options — what's the best deal for this loan? */}
            {loanRequired > 0 && (
              <div className="space-y-4">
                <div>
                  <h4 className="text-sm font-medium text-[var(--color-text-secondary)] uppercase tracking-wide">
                    Your options for this {formatINR(loanRequired)} loan at {rate}%
                  </h4>
                  <p className="text-xs text-[var(--color-text-muted)] mt-1">
                    Add an annual prepayment to see how much earlier you can close the loan.
                  </p>
                </div>

                {/* Annual prepayment tweak — rate is set once in Section 1 */}
                <div className="flex items-start gap-4 p-4 rounded-xl bg-[var(--color-surface-raised)]">
                  <div className="flex-1">
                    <CurrencyInput label="Annual prepayment (optional)" value={manualPrepay} onChange={setManualPrepay} />
                    <p className="text-xs text-[var(--color-text-muted)] mt-1">
                      Extra amount you can pay once a year — shortens tenure and reduces interest.
                    </p>
                  </div>
                  <div className="text-right shrink-0 pt-1">
                    <p className="text-xs text-[var(--color-text-muted)]">Using rate</p>
                    <p className="font-mono text-sm font-medium text-[var(--color-accent)]">{rate}% p.a.</p>
                    <p className="text-xs text-[var(--color-text-muted)]">Change in Section 1</p>
                  </div>
                </div>

                {/* Tenure options table */}
                <div className="rounded-xl border border-[var(--color-border)] overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-[var(--color-text-secondary)] bg-[var(--color-surface-raised)] border-b border-[var(--color-border)]">
                        <th className="px-4 py-3">Tenure</th>
                        <th className="px-4 py-3 text-right">Monthly EMI</th>
                        <th className="px-4 py-3 text-right">Total interest</th>
                        <th className="px-4 py-3 text-right">Fits budget?</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[5, 10, 15, 20, 25, 30].map((yr) => {
                        const emi = calculateEMI(loanRequired, rate, yr * 12);
                        const schedule = generateAmortizationSchedule(
                          loanRequired, rate, yr * 12,
                          state.loanStartDate.month, state.loanStartDate.year,
                          manualPrepay != null && manualPrepay > 0
                            ? Array.from({ length: yr }, (_, i) => ({
                                id: `opt-${yr}-${i}`,
                                whenType: 'after_months' as const,
                                afterMonths: (i + 1) * 12,
                                amount: manualPrepay,
                                type: 'reduce_tenure' as const,
                                frequency: 'once' as const,
                              }))
                            : [],
                        );
                        const interest = totalInterestFromSchedule(schedule);
                        const effMonths = schedule.length;
                        const isRecommended = hasFinances && emiBudget > 0 && emi <= emiBudget && emi > emiBudget * 0.4;
                        const status =
                          !hasFinances ? 'none'
                          : emi <= emiBudget ? 'success'
                          : emi <= bankApprovalEmi ? 'warning'
                          : 'danger';
                        return (
                          <tr
                            key={yr}
                            className={`border-b border-[var(--color-border)] ${isRecommended ? 'bg-[var(--color-accent-light)]' : ''}`}
                          >
                            <td className="px-4 py-3 font-medium">
                              {yr} yr
                              {isRecommended && (
                                <span className="ml-2 text-xs text-[var(--color-accent-text)] bg-[var(--color-accent)] text-white px-1.5 py-0.5 rounded-md">
                                  Best deal
                                </span>
                              )}
                              {manualPrepay != null && manualPrepay > 0 && effMonths < yr * 12 && (
                                <span className="ml-1 text-xs text-[var(--color-success)]">
                                  → closes in {Math.round(effMonths / 12)} yr
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 font-mono text-right">{formatINR(emi)}</td>
                            <td className="px-4 py-3 font-mono text-right">
                              {formatINR(interest)}
                              {propertyValue > 0 && (
                                <span className="block text-xs text-[var(--color-text-muted)]">
                                  = {Math.round((interest / propertyValue) * 100)}% of property value
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {status === 'success' && <span className="text-[var(--color-success)] text-xs">✓ Comfortable</span>}
                              {status === 'warning' && <span className="text-[var(--color-warning)] text-xs">⚠ Tight</span>}
                              {status === 'danger' && <span className="text-[var(--color-danger)] text-xs">✗ Over budget</span>}
                              {status === 'none' && <span className="text-[var(--color-text-muted)] text-xs">—</span>}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <p className="text-xs text-[var(--color-text-muted)]">
                  Shorter tenure = higher EMI but much less total interest. The highlighted row is the shortest tenure your budget can comfortably handle.
                </p>
              </div>
            )}

            {/* Charts — only when loan is known */}
            {loanRequired > 0 && (
              <div className="space-y-6">
                {/* Chart 1: Total interest by tenure */}
                <div className="space-y-2">
                  <h4 className="text-sm font-medium text-[var(--color-text-secondary)] uppercase tracking-wide">
                    Interest cost by tenure
                  </h4>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    Shorter tenure = much less interest. The cost of a longer loan adds up fast.
                  </p>
                  <div className="w-full min-w-0" style={{ height: 220 }}>
                    <ResponsiveContainer width="100%" height={220} minWidth={0}>
                      <BarChart
                        layout="vertical"
                        data={[5,10,15,20,25,30].map(yr => {
                          const sched = generateAmortizationSchedule(loanRequired, rate, yr * 12, state.loanStartDate.month, state.loanStartDate.year);
                          return {
                            tenure: `${yr}yr`,
                            interest: totalInterestFromSchedule(sched),
                          };
                        })}
                        margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" horizontal={false} />
                        <XAxis type="number" tickFormatter={(v) => formatINRCompact(v)} tick={{ fontSize: 10 }} />
                        <YAxis type="category" dataKey="tenure" tick={{ fontSize: 11 }} width={32} />
                        <Tooltip formatter={(v) => formatINR(Number(v))} />
                        <Bar dataKey="interest" name="Total interest" fill="var(--color-danger)" radius={[0,3,3,0]} isAnimationActive={false} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Chart 2: Balance over time for 3 tenures */}
                <div className="space-y-2">
                  <h4 className="text-sm font-medium text-[var(--color-text-secondary)] uppercase tracking-wide">
                    How fast does your loan shrink?
                  </h4>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    Compare how quickly your outstanding balance drops under different tenures.
                  </p>
                  <div className="w-full min-w-0" style={{ height: 240 }}>
                    <ResponsiveContainer width="100%" height={240} minWidth={0}>
                      <LineChart
                        margin={{ top: 4, right: 8, left: 8, bottom: 4 }}
                        data={(() => {
                          const tenures = [10, 20, 30].filter(t => t <= 30);
                          const schedules = tenures.map(t =>
                            generateAmortizationSchedule(loanRequired, rate, t * 12, state.loanStartDate.month, state.loanStartDate.year)
                          );
                          const maxLen = Math.max(...schedules.map(s => s.length));
                          const points = [];
                          for (let y = 0; y <= Math.ceil(maxLen / 12); y++) {
                            const pt: Record<string, number> = { year: y };
                            schedules.forEach((s, si) => {
                              const idx = Math.min(y * 12, s.length - 1);
                              pt[`${tenures[si]}yr`] = s[idx]?.closingBalance ?? 0;
                            });
                            points.push(pt);
                          }
                          return points;
                        })()}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                        <XAxis dataKey="year" tick={{ fontSize: 11 }} label={{ value: 'Years', position: 'insideBottomRight', fontSize: 10 }} />
                        <YAxis tickFormatter={(v) => formatINRCompact(v)} tick={{ fontSize: 10 }} />
                        <Tooltip formatter={(v) => formatINR(Number(v))} labelFormatter={(l) => `Year ${l}`} />
                        <Legend />
                        <Line dataKey="10yr" name="10 years" stroke="var(--color-success)" strokeWidth={2} dot={false} isAnimationActive={false} />
                        <Line dataKey="20yr" name="20 years" stroke="var(--color-accent)" strokeWidth={2} dot={false} isAnimationActive={false} />
                        <Line dataKey="30yr" name="30 years" stroke="var(--color-text-muted)" strokeWidth={2} dot={false} isAnimationActive={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}

            {/* Recommendation */}
            {recommendation && (
              <div className={`p-5 rounded-xl border ${
                recommendation.fits
                  ? 'bg-[var(--color-accent-light)] border-[var(--color-accent)]'
                  : 'bg-[var(--color-warning)]/10 border-[var(--color-warning)]/40'
              }`}>
                <p className="text-sm font-medium mb-1">
                  {recommendation.fits ? 'Our suggestion for you' : 'Heads up'}
                </p>
                <p className="text-sm text-[var(--color-text-secondary)]">{recommendation.text}</p>
              </div>
            )}

            {/* View full EMI picture CTA — only loan amount is sent; tenure/rate stay as set */}
            {loanRequired > 0 && (
              <div className="pt-2 space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    dispatch({ type: 'SET_LOAN_AMOUNT', value: loanRequired });
                    dispatch({ type: 'SET_ACTIVE_TAB', tab: 'emi' });
                  }}
                  className="w-full flex items-center justify-between px-5 py-4 rounded-xl bg-[var(--color-accent)] text-white"
                >
                  <div className="text-left">
                    <p className="font-medium">View full EMI picture →</p>
                    <p className="text-xs opacity-80 mt-0.5">
                      {formatINR(loanRequired)} · {tenureYears}yr · {rate}% — month-by-month breakdown in EMI Calculator
                    </p>
                  </div>
                  <span className="text-2xl ml-4">📊</span>
                </button>
                {bestTenure != null && bestTenure !== tenureYears && (
                  <p className="text-xs text-[var(--color-text-muted)] text-center">
                    Tip: our suggestion is {bestTenure} years — you can change the tenure in EMI Calculator after opening.
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </section>}
    </div>
  );
}
