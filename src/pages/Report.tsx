import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { loadReport, type ReportData } from '../lib/reportService';
import {
  calculateEMI,
  calculateEMIBudget,
  generateAmortizationSchedule,
  calculateSavingsWithPrepayment,
  totalInterestFromSchedule,
  buildFullSchedule,
  totalPreEMIInterest,
} from '../lib/calculations';
import { formatINR, formatMonthYear } from '../lib/formatters';
import { getLoanRequired as deriveLoan } from '../context/AppContext';
import type { AppState } from '../context/AppContext';
import AmortizationTable from '../components/shared/AmortizationTable';
import Disclaimer from '../components/shared/Disclaimer';

function reportDataToState(d: ReportData): AppState {
  return {
    mode: d.mode,
    onboardingComplete: true,
    activeTab: (d.activeTab as 'emi' | 'prepayment' | 'afford') ?? 'emi',
    loanAmount: d.loanAmount,
    interestRate: d.interestRate,
    tenureYears: d.tenureYears,
    selectedBank: d.selectedBank,
    loanStartDate: d.loanStartDate,
    propertyValue: d.propertyValue,
    downPayment: d.downPayment,
    downPaymentIsPercent: d.downPaymentIsPercent,
    propertyStatus: d.propertyStatus,
    possessionDate: d.possessionDate,
    tranches: d.tranches,
    propertyUse: d.propertyUse,
    expectedRentalIncome: d.expectedRentalIncome,
    monthlyIncome: d.monthlyIncome,
    fixedExpenses: d.fixedExpenses,
    rentStops: d.rentStops,
    rentReleased: d.rentReleased,
    savingsToKeep: d.savingsToKeep,
    annualLumpSum: d.annualLumpSum ?? null,
    annualLumpSumStartYear: 1,
    budgetExploring: false,
    budgetMin: null,
    budgetMax: null,
    registrationPercent: d.registrationPercent,
    prepaymentEvents: d.prepaymentEvents,
    chatStarted: false,
    answersCount: 0,
  } as AppState;
}

const TAB_LABELS: Record<string, string> = {
  emi: 'EMI Calculator',
  prepayment: 'Prepayment Simulator',
  afford: 'What Can I Afford?',
};

export default function Report() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!id) { setError(true); setLoading(false); return; }
    loadReport(id)
      .then((d) => {
        if (!d) setError(true);
        else setData(d);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [id]);

  const state = useMemo(() => (data ? reportDataToState(data) : null), [data]);

  const computed = useMemo(() => {
    if (!state) return null;
    const principal = deriveLoan(state) ?? 0;
    const rate = state.interestRate ?? 8.5;
    const tenureMonths = (state.tenureYears ?? 20) * 12;
    const isUC = state.propertyStatus === 'under_construction';
    const possession = state.possessionDate ?? state.loanStartDate;

    // Priority rule: explicit prepaymentEvents (from Prepayment Simulator) take precedence.
    // annualLumpSum (from WhatCanIAfford exploration) is ONLY used when no explicit events exist.
    // This prevents double-counting when a user has set both.
    const hasExplicitEvents = state.prepaymentEvents.length > 0;
    const annualEvents =
      !hasExplicitEvents && state.annualLumpSum != null && state.annualLumpSum > 0
        ? Array.from({ length: Math.floor(tenureMonths / 12) }, (_, i) => ({
            id: `annual-${i}`,
            whenType: 'after_months' as const,
            afterMonths: (i + 1) * 12,
            amount: state.annualLumpSum!,
            type: 'reduce_tenure' as const,
            frequency: 'once' as const,
          }))
        : [];

    const allPrepayEvents = hasExplicitEvents ? state.prepaymentEvents : annualEvents;
    const hasPrepayments = allPrepayEvents.length > 0;

    const emi = calculateEMI(principal, rate, tenureMonths);

    // Main schedule always includes all prepayments
    const { preEMIRows, amortizationRows } = buildFullSchedule(
      isUC,
      state.tranches,
      principal,
      rate,
      tenureMonths,
      state.loanStartDate.month,
      state.loanStartDate.year,
      possession.month,
      possession.year,
      allPrepayEvents,
    );
    const emiInterest = totalInterestFromSchedule(amortizationRows);
    const preEMITotal = totalPreEMIInterest(preEMIRows);
    const totalInterest = emiInterest + preEMITotal;

    // Baseline without any prepayments (for comparison)
    const baseSchedule = principal > 0 && hasPrepayments
      ? generateAmortizationSchedule(principal, rate, tenureMonths, state.loanStartDate.month, state.loanStartDate.year, [])
      : [];
    const prepayImpact = hasPrepayments && baseSchedule.length > 0
      ? calculateSavingsWithPrepayment(baseSchedule, amortizationRows)
      : null;

    const emiBudget = state.monthlyIncome != null
      ? calculateEMIBudget(
          state.monthlyIncome,
          state.fixedExpenses ?? 0,
          state.savingsToKeep,
          state.rentReleased,
          state.rentStops,
        )
      : null;

    return {
      principal,
      rate,
      tenureMonths,
      emi,
      emiInterest,
      preEMITotal,
      totalInterest,
      isUC,
      possession,
      preEMIRows,
      amortizationRows,
      hasPrepayments,
      prepayImpact,
      emiBudget,
    };
  }, [state]);

  const reportDate = data
    ? new Date(data.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
    : '';

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--color-bg)] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[var(--color-accent)] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-[var(--color-text-secondary)]">Loading report…</p>
        </div>
      </div>
    );
  }

  if (error || !data || !state || !computed) {
    return (
      <div className="min-h-screen bg-[var(--color-bg)] flex items-center justify-center p-6">
        <div className="text-center space-y-4 max-w-sm">
          <p className="text-4xl">🔍</p>
          <h1 className="text-xl font-medium">Report not found</h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            This report link may be invalid or expired.
          </p>
          <Link
            to="/"
            className="inline-block px-5 py-2.5 rounded-[10px] bg-[var(--color-accent)] text-white text-sm font-medium"
          >
            Create your own →
          </Link>
        </div>
      </div>
    );
  }

  const { principal, rate, emi, emiInterest, preEMITotal, totalInterest, isUC, possession, preEMIRows, amortizationRows, hasPrepayments, prepayImpact, emiBudget } = computed;
  const loanRequired = deriveLoan(state) ?? 0;
  const hasIncome = data.monthlyIncome != null;

  const donutSegments = isUC
    ? [
        { name: 'Principal', value: principal, color: 'var(--color-accent)' },
        { name: 'Pre-EMI Interest', value: preEMITotal, color: 'var(--color-warning)' },
        { name: 'EMI Interest', value: emiInterest, color: '#A09890' },
      ]
    : [
        { name: 'Principal', value: principal, color: 'var(--color-accent)' },
        { name: 'Interest', value: emiInterest, color: '#A09890' },
      ];

  return (
    <div className="min-h-screen bg-[var(--color-bg)]">
      {/* Header */}
      <header className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="max-w-3xl mx-auto px-4 py-4 flex justify-between items-start">
          <div>
            <div className="flex items-center gap-2">
              <img src="/logo.svg" alt="PlanMyHomeLoan" className="w-7 h-7 rounded-lg" />
              <p className="font-brand text-lg text-[var(--color-text-primary)]">PlanMyHomeLoan</p>
            </div>
            <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
              Home Loan Report · {reportDate}
            </p>
            {(data.activeTab || data.mode) && (
              <p className="text-xs text-[var(--color-text-muted)]">
                Generated from {data.activeTab ? (TAB_LABELS[data.activeTab] ?? data.activeTab) : data.mode}
              </p>
            )}
          </div>
          <Link
            to="/"
            className="px-4 py-2 rounded-[10px] border border-[var(--color-accent)] text-[var(--color-accent)] text-sm font-medium hover:bg-[var(--color-accent-light)] transition-colors"
          >
            Calculate your own →
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 space-y-8">
        {/* Inputs summary */}
        <section className="p-6 rounded-2xl bg-[var(--color-surface)] shadow-[var(--shadow-card)] space-y-3">
          <h2 className="text-sm font-medium text-[var(--color-text-secondary)] uppercase tracking-wide">Inputs</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-y-3 gap-x-6 text-sm">
            {loanRequired > 0 && (
              <div>
                <p className="text-xs text-[var(--color-text-muted)]">Loan amount</p>
                <p className="font-mono font-medium">{formatINR(loanRequired)}</p>
              </div>
            )}
            {data.propertyValue != null && (
              <div>
                <p className="text-xs text-[var(--color-text-muted)]">Property value</p>
                <p className="font-mono font-medium">{formatINR(data.propertyValue)}</p>
              </div>
            )}
            {data.downPayment != null && data.downPayment > 0 && (
              <div>
                <p className="text-xs text-[var(--color-text-muted)]">Down payment</p>
                <p className="font-mono font-medium">
                  {data.downPaymentIsPercent ? `${data.downPayment}%` : formatINR(data.downPayment)}
                </p>
              </div>
            )}
            <div>
              <p className="text-xs text-[var(--color-text-muted)]">Interest rate</p>
              <p className="font-mono font-medium">{rate}% p.a.{data.selectedBank ? ` · ${data.selectedBank}` : ''}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--color-text-muted)]">Tenure</p>
              <p className="font-mono font-medium">{data.tenureYears ?? 20} years</p>
            </div>
            <div>
              <p className="text-xs text-[var(--color-text-muted)]">Loan start</p>
              <p className="font-mono font-medium">{formatMonthYear(data.loanStartDate.month, data.loanStartDate.year)}</p>
            </div>
            {data.propertyStatus && (
              <div>
                <p className="text-xs text-[var(--color-text-muted)]">Property status</p>
                <p className="font-medium">{data.propertyStatus === 'ready' ? 'Ready to move in' : 'Under construction'}</p>
              </div>
            )}
            {data.propertyUse && (
              <div>
                <p className="text-xs text-[var(--color-text-muted)]">Usage</p>
                <p className="font-medium">{data.propertyUse === 'self' ? 'Self-occupied' : 'Renting out'}</p>
              </div>
            )}
          </div>
        </section>

        {/* Key results */}
        {principal > 0 && (
          <section className="p-6 rounded-2xl bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
            <h2 className="text-sm font-medium text-[var(--color-text-secondary)] uppercase tracking-wide mb-4">Results</h2>

            {isUC ? (
              <div className="space-y-6">
                <div>
                  <p className="text-xs text-[var(--color-text-secondary)] mb-1">Phase 1 — Pre-EMI (during construction)</p>
                  <p className="text-sm">Pre-EMI period: {formatMonthYear(data.loanStartDate.month, data.loanStartDate.year)} → {formatMonthYear(possession.month, possession.year)}</p>
                  <p className="font-mono font-medium mt-1">Total pre-EMI cost: {formatINR(preEMITotal)}</p>
                </div>
                <div>
                  <p className="text-xs text-[var(--color-text-secondary)] mb-1">Phase 2 — Regular EMI (from {formatMonthYear(possession.month, possession.year)})</p>
                  <p className="font-display text-4xl text-[var(--color-accent)] font-mono">{formatINR(emi)}<span className="text-base font-sans font-normal text-[var(--color-text-secondary)] ml-1">/month</span></p>
                  <p className="text-sm mt-2">EMI-phase interest: {formatINR(emiInterest)}</p>
                </div>
                <div className="border-t border-[var(--color-border)] pt-3">
                  <p className="text-sm font-medium">All-in interest: {formatINR(totalInterest)}</p>
                  <p className="text-xs text-[var(--color-text-muted)] mt-0.5">Total payable: {formatINR(principal + totalInterest)}</p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-[var(--color-text-secondary)] mb-1">Monthly EMI</p>
                  <p className="font-display text-5xl text-[var(--color-accent)] font-mono">{formatINR(emi)}</p>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm border-t border-[var(--color-border)] pt-4">
                  <div>
                    <p className="text-xs text-[var(--color-text-muted)]">Total interest</p>
                    <p className="font-mono font-medium">{formatINR(emiInterest)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[var(--color-text-muted)]">Total payable</p>
                    <p className="font-mono font-medium">{formatINR(principal + emiInterest)}</p>
                  </div>
                </div>
                {principal > 0 && (
                  <p className="text-xs text-[var(--color-text-muted)]">
                    For every ₹1 lakh borrowed, you pay {formatINR((emiInterest / principal) * 100000)} in interest.
                  </p>
                )}
              </div>
            )}
          </section>
        )}

        {/* Donut chart */}
        {principal > 0 && (
          <section className="p-6 rounded-2xl bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
            <h2 className="text-sm font-medium text-[var(--color-text-secondary)] uppercase tracking-wide mb-4">
              Loan breakdown
            </h2>
            <div className="w-full min-w-0" style={{ height: 240 }}>
              <ResponsiveContainer width="100%" height={240} minWidth={0}>
                <PieChart>
                  <Pie
                    data={donutSegments.filter(s => s.value > 0)}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius="50%"
                    outerRadius="75%"
                    isAnimationActive={false}
                    label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {donutSegments.filter(s => s.value > 0).map((s) => (
                      <Cell key={s.name} fill={s.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatINR(Number(v ?? 0))} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}

        {/* Amortization */}
        {principal > 0 && (
          <section className="space-y-3">
            <h2 className="text-sm font-medium text-[var(--color-text-secondary)] uppercase tracking-wide">
              Amortization schedule
            </h2>
            <AmortizationTable
              preEMIRows={preEMIRows}
              rows={amortizationRows}
              emiAmount={emi}
              possessionLabel={isUC ? formatMonthYear(possession.month, possession.year) : undefined}
              highlightPrepayment={hasPrepayments}
            />
          </section>
        )}

        {/* Prepayment impact */}
        {hasPrepayments && prepayImpact && (
          <section className="p-6 rounded-2xl bg-[var(--color-surface)] shadow-[var(--shadow-card)] space-y-4">
            <h2 className="text-sm font-medium text-[var(--color-text-secondary)] uppercase tracking-wide">Prepayment impact</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-[var(--color-text-secondary)] border-b border-[var(--color-border)]">
                    <th className="py-2 text-left" />
                    <th className="py-2 text-right">Without prepayment</th>
                    <th className="py-2 text-right text-[var(--color-accent)]">With prepayments</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  <tr>
                    <td className="py-2 text-[var(--color-text-secondary)]">Monthly EMI</td>
                    <td className="py-2 font-mono text-right">{formatINR(emi)}</td>
                    <td className="py-2 font-mono text-right text-[var(--color-accent)]">{formatINR(amortizationRows[0]?.emi ?? emi)}</td>
                  </tr>
                  <tr>
                    <td className="py-2 text-[var(--color-text-secondary)]">Total interest</td>
                    <td className="py-2 font-mono text-right">{prepayImpact ? formatINR(emiInterest + prepayImpact.interestSaved) : formatINR(emiInterest)}</td>
                    <td className="py-2 font-mono text-right text-[var(--color-accent)]">{formatINR(emiInterest)}</td>
                  </tr>
                  <tr>
                    <td className="py-2 text-[var(--color-text-secondary)]">Loan closes in</td>
                    <td className="py-2 font-mono text-right">{prepayImpact ? (amortizationRows.length + prepayImpact.monthsEarly) : amortizationRows.length} mo</td>
                    <td className="py-2 font-mono text-right text-[var(--color-accent)]">{amortizationRows.length} mo</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="p-4 rounded-xl bg-[var(--color-accent-light)] text-center">
              <p className="font-medium text-[var(--color-accent-text)]">
                You save {formatINR(prepayImpact.interestSaved)} in interest
              </p>
              {prepayImpact.monthsEarly > 0 && (
                <p className="text-sm text-[var(--color-accent-text)] opacity-80 mt-0.5">
                  and close the loan {prepayImpact.monthsEarly} months early
                </p>
              )}
            </div>
          </section>
        )}

        {/* Planner mode: income breakdown */}
        {hasIncome && emiBudget != null && (
          <section className="p-6 rounded-2xl bg-[var(--color-surface)] shadow-[var(--shadow-card)] space-y-3">
            <h2 className="text-sm font-medium text-[var(--color-text-secondary)] uppercase tracking-wide">Income & EMI budget</h2>
            <div className="space-y-1 text-sm font-mono">
              <div className="flex justify-between">
                <span className="text-[var(--color-text-secondary)]">Take-home income</span>
                <span>+ {formatINR(data.monthlyIncome!)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--color-text-secondary)]">Fixed expenses</span>
                <span className="text-[var(--color-danger)]">− {formatINR(data.fixedExpenses ?? 0)}</span>
              </div>
              {data.savingsToKeep > 0 && (
                <div className="flex justify-between">
                  <span className="text-[var(--color-text-secondary)]">Savings protected</span>
                  <span className="text-[var(--color-danger)]">− {formatINR(data.savingsToKeep)}</span>
                </div>
              )}
              {data.rentStops && data.rentReleased > 0 && (
                <div className="flex justify-between">
                  <span className="text-[var(--color-text-secondary)]">Rent freed on move-in</span>
                  <span className="text-[var(--color-success)]">+ {formatINR(data.rentReleased)}</span>
                </div>
              )}
              <div className="border-t border-[var(--color-border)] pt-2 flex justify-between font-medium text-base">
                <span className="text-[var(--color-accent-text)]">EMI budget</span>
                <span className="text-[var(--color-accent)]">{formatINR(emiBudget)}/mo</span>
              </div>
            </div>
          </section>
        )}

        {/* Prepayment schedule — annual lump sum + explicit events */}
        {hasPrepayments && (
          <section className="p-6 rounded-2xl bg-[var(--color-surface)] shadow-[var(--shadow-card)] space-y-3">
            <h2 className="text-sm font-medium text-[var(--color-text-secondary)] uppercase tracking-wide">Prepayment schedule</h2>
            <div className="divide-y divide-[var(--color-border)]">
              {/* Annual lump sum — shown only when no explicit events override it */}
              {!hasPrepayments || (data.prepaymentEvents.length === 0 && data.annualLumpSum != null && data.annualLumpSum > 0)
                ? data.annualLumpSum != null && data.annualLumpSum > 0 && (
                    <div className="py-2 flex justify-between text-sm">
                      <span className="text-[var(--color-text-secondary)]">
                        Annual payment · Every year · Finish earlier
                      </span>
                      <span className="font-mono font-medium">{formatINR(data.annualLumpSum)}/year</span>
                    </div>
                  )
                : null}
              {/* Explicit prepayment events from Prepayment Simulator */}
              {data.prepaymentEvents.map((ev, i) => {
                const yr = Math.floor((ev.afterMonths ?? 0) / 12) + 1;
                return (
                  <div key={ev.id ?? i} className="py-2 flex justify-between text-sm">
                    <span className="text-[var(--color-text-secondary)]">
                      Year {yr} · {ev.frequency === 'yearly' ? 'Every year' : 'One-time'} · {ev.type === 'reduce_tenure' ? 'Finish earlier' : 'Lower EMI'}
                    </span>
                    <span className="font-mono font-medium">{formatINR(ev.amount)}</span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Footer */}
        <div className="text-center pt-4 space-y-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-[10px] bg-[var(--color-accent)] text-white text-sm font-medium"
          >
            Calculate your own home loan →
          </Link>
          <Disclaimer />
        </div>
      </main>
    </div>
  );
}
