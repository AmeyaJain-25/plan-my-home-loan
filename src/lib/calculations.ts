import type {
  AmortizationRow,
  PreEMIRow,
  PrepaymentEvent,
  PrepaymentSavings,
  PrepaymentTeaserStats,
  Tranche,
} from '../types';
import { formatMonthYear, monthYearToIndex } from './formatters';

function roundPaise(n: number): number {
  return Math.round(n * 100) / 100;
}

function roundRupee(n: number): number {
  return Math.round(n);
}

export function monthlyRate(annualRate: number): number {
  return annualRate / 12 / 100;
}

export function calculateEMI(
  principal: number,
  annualRate: number,
  tenureMonths: number,
): number {
  if (principal <= 0 || tenureMonths <= 0) return 0;
  if (annualRate === 0) return roundRupee(principal / tenureMonths);
  const r = monthlyRate(annualRate);
  const factor = Math.pow(1 + r, tenureMonths);
  const emi = (principal * r * factor) / (factor - 1);
  return roundRupee(emi);
}

export function calculateMaxLoan(
  maxEMI: number,
  annualRate: number,
  tenureMonths: number,
): number {
  if (maxEMI <= 0 || tenureMonths <= 0) return 0;
  if (annualRate === 0) return roundRupee(maxEMI * tenureMonths);
  const r = monthlyRate(annualRate);
  const factor = Math.pow(1 + r, tenureMonths);
  const maxLoan = (maxEMI * (factor - 1)) / (r * factor);
  return roundRupee(maxLoan);
}

export function generatePreEMISchedule(
  tranches: Tranche[],
  annualRate: number,
  loanStartMonth: number,
  loanStartYear: number,
  possessionMonth: number,
  possessionYear: number,
): PreEMIRow[] {
  const r = monthlyRate(annualRate);
  const startIdx = 0;
  const endIdx = monthYearToIndex(possessionMonth, possessionYear, loanStartMonth, loanStartYear);
  if (endIdx <= 0) return [];

  const sortedTranches = [...tranches].sort((a, b) => {
    const ia = monthYearToIndex(a.month, a.year, loanStartMonth, loanStartYear);
    const ib = monthYearToIndex(b.month, b.year, loanStartMonth, loanStartYear);
    return ia - ib;
  });

  const rows: PreEMIRow[] = [];
  let runningDisbursed = 0;
  let tranchePtr = 0;

  for (let m = startIdx; m < endIdx; m++) {
    const calMonth = ((loanStartMonth - 1 + m) % 12) + 1;
    const calYear = loanStartYear + Math.floor((loanStartMonth - 1 + m) / 12);

    while (
      tranchePtr < sortedTranches.length &&
      monthYearToIndex(sortedTranches[tranchePtr].month, sortedTranches[tranchePtr].year, loanStartMonth, loanStartYear) === m
    ) {
      runningDisbursed += sortedTranches[tranchePtr].amount;
      tranchePtr++;
    }

    const preEMIInterest = roundPaise(runningDisbursed * r);
    const isTrancheRelease =
      tranchePtr > 0 &&
      sortedTranches[tranchePtr - 1] &&
      monthYearToIndex(sortedTranches[tranchePtr - 1].month, sortedTranches[tranchePtr - 1].year, loanStartMonth, loanStartYear) === m;

    rows.push({
      periodLabel: formatMonthYear(calMonth, calYear),
      periodIndex: m,
      cumulativeDisbursed: roundRupee(runningDisbursed),
      preEMIInterest: roundRupee(preEMIInterest),
      totalPaid: roundRupee(preEMIInterest),
      note: isTrancheRelease ? `Stage ${tranchePtr} released` : undefined,
      isTrancheRelease: !!isTrancheRelease,
    });
  }

  return rows;
}

function getPrepaymentAtMonth(
  events: PrepaymentEvent[],
  monthIndex: number,
  loanStartMonth: number,
  loanStartYear: number,
): { amount: number; hasReduceEmi: boolean } {
  let total = 0;
  let hasReduceEmi = false;

  for (const e of events) {
    let firstEventMonth = -1;
    if (e.whenType === 'after_months' && e.afterMonths != null) {
      firstEventMonth = e.afterMonths;
    } else if (e.whenType === 'date' && e.month != null && e.year != null) {
      firstEventMonth = monthYearToIndex(e.month, e.year, loanStartMonth, loanStartYear);
    }
    if (firstEventMonth < 0) continue;

    const frequency = e.frequency ?? 'once';
    let fires = false;
    if (frequency === 'once') {
      fires = firstEventMonth === monthIndex;
    } else if (frequency === 'yearly') {
      fires =
        monthIndex >= firstEventMonth &&
        (monthIndex - firstEventMonth) % 12 === 0;
    }

    if (fires) {
      total += e.amount;
      if (e.type === 'reduce_emi') hasReduceEmi = true;
    }
  }

  return { amount: total, hasReduceEmi };
}

export function generateAmortizationSchedule(
  principal: number,
  annualRate: number,
  tenureMonths: number,
  startMonth: number,
  startYear: number,
  prepayments: PrepaymentEvent[] = [],
): AmortizationRow[] {
  if (principal <= 0 || tenureMonths <= 0) return [];

  const r = monthlyRate(annualRate);
  let emi = calculateEMI(principal, annualRate, tenureMonths);
  let balance = principal;
  let cumulativeInterest = 0;
  const rows: AmortizationRow[] = [];
  let month = 0;
  const maxMonths = tenureMonths + 120;

  while (balance > 0.5 && month < maxMonths) {
    const calMonth = ((startMonth - 1 + month) % 12) + 1;
    const calYear = startYear + Math.floor((startMonth - 1 + month) / 12);

    const interest = roundPaise(balance * r);
    let principalComponent = roundPaise(emi - interest);
    if (principalComponent > balance) principalComponent = balance;

    let closing = roundPaise(balance - principalComponent);
    const { amount: prepay, hasReduceEmi } = getPrepaymentAtMonth(prepayments, month, startMonth, startYear);
    let isPrepayment = false;

    if (prepay > 0) {
      isPrepayment = true;
      if (prepay > closing) {
        closing = 0;
      } else {
        closing = roundPaise(closing - prepay);
      }
    }

    cumulativeInterest = roundPaise(cumulativeInterest + interest);

    rows.push({
      periodLabel: formatMonthYear(calMonth, calYear),
      periodIndex: month,
      openingBalance: roundRupee(balance),
      emi: roundRupee(emi),
      principal: roundRupee(principalComponent + (isPrepayment ? prepay : 0)),
      interest: roundRupee(interest),
      cumulativeInterest: roundRupee(cumulativeInterest),
      closingBalance: roundRupee(Math.max(0, closing)),
      isPrepayment,
    });

    balance = closing;
    month++;

    if (balance <= 0.5) break;

    // Per-event type: reduce_emi recalculates EMI on remaining months;
    // reduce_tenure keeps EMI the same and the loop just exits earlier.
    if (prepay > 0 && hasReduceEmi) {
      const remainingMonths = tenureMonths - month;
      if (remainingMonths > 0 && balance > 0.5) {
        emi = calculateEMI(balance, annualRate, remainingMonths);
      }
    }
  }

  return rows;
}

export function buildFullSchedule(
  isUnderConstruction: boolean,
  tranches: Tranche[],
  principal: number,
  annualRate: number,
  tenureMonths: number,
  loanStartMonth: number,
  loanStartYear: number,
  possessionMonth: number,
  possessionYear: number,
  prepayments: PrepaymentEvent[] = [],
): { preEMIRows: PreEMIRow[]; amortizationRows: AmortizationRow[] } {
  if (!isUnderConstruction) {
    return {
      preEMIRows: [],
      amortizationRows: generateAmortizationSchedule(
        principal,
        annualRate,
        tenureMonths,
        loanStartMonth,
        loanStartYear,
        prepayments,
      ),
    };
  }

  const preEMIRows = generatePreEMISchedule(
    tranches,
    annualRate,
    loanStartMonth,
    loanStartYear,
    possessionMonth,
    possessionYear,
  );

  const emiStartMonth = possessionMonth;
  const emiStartYear = possessionYear;
  const amortizationRows = generateAmortizationSchedule(
    principal,
    annualRate,
    tenureMonths,
    emiStartMonth,
    emiStartYear,
    prepayments,
  );

  return { preEMIRows, amortizationRows };
}

export function totalInterestFromSchedule(rows: AmortizationRow[]): number {
  if (rows.length === 0) return 0;
  return rows[rows.length - 1].cumulativeInterest;
}

export function calculateSavingsWithPrepayment(
  baseSchedule: AmortizationRow[],
  prepaySchedule: AmortizationRow[],
): PrepaymentSavings {
  const baseInterest = totalInterestFromSchedule(baseSchedule);
  const prepayInterest = totalInterestFromSchedule(prepaySchedule);
  const monthsEarly = Math.max(0, baseSchedule.length - prepaySchedule.length);
  const newEmi = prepaySchedule[0]?.emi ?? 0;

  return {
    interestSaved: roundRupee(baseInterest - prepayInterest),
    monthsEarly,
    newTenureMonths: prepaySchedule.length,
    newEmi,
  };
}

export function calculatePrepaymentTeaserStats(
  principal: number,
  annualRate: number,
  tenureMonths: number,
): PrepaymentTeaserStats {
  const emi = calculateEMI(principal, annualRate, tenureMonths);
  const annualPrepaymentAmount = Math.max(10000, Math.round(principal * 0.01 / 10000) * 10000);

  const baseSchedule = generateAmortizationSchedule(principal, annualRate, tenureMonths, 1, new Date().getFullYear());
  // Simulate yearly prepayments for teaser
  const yearlyEvents: PrepaymentEvent[] = [];
  for (let y = 1; y <= Math.floor(tenureMonths / 12); y++) {
    yearlyEvents.push({
      id: `teaser-y${y}`,
      whenType: 'after_months',
      afterMonths: y * 12,
      amount: annualPrepaymentAmount,
      type: 'reduce_tenure',
      frequency: 'once' as const,
    });
  }

  const prepaySchedule = generateAmortizationSchedule(
    principal,
    annualRate,
    tenureMonths,
    1,
    new Date().getFullYear(),
    yearlyEvents,
  );
  const savings = calculateSavingsWithPrepayment(baseSchedule, prepaySchedule);

  const oneExtraEmiEvent: PrepaymentEvent[] = [];
  for (let y = 1; y <= Math.floor(tenureMonths / 12); y++) {
    oneExtraEmiEvent.push({
      id: `extra-${y}`,
      whenType: 'after_months',
      afterMonths: y * 12,
      amount: emi,
      type: 'reduce_tenure',
      frequency: 'once' as const,
    });
  }
  const extraEmiSchedule = generateAmortizationSchedule(
    principal,
    annualRate,
    tenureMonths,
    1,
    new Date().getFullYear(),
    oneExtraEmiEvent,
  );
  const monthsEarlyOneExtraEmi = Math.max(0, baseSchedule.length - extraEmiSchedule.length);

  const monthlyExtra = Math.max(5000, Math.round(emi * 0.05 / 1000) * 1000);
  const monthlyEvents: PrepaymentEvent[] = [];
  for (let m = 24; m < tenureMonths; m += 12) {
    monthlyEvents.push({
      id: `m-${m}`,
      whenType: 'after_months',
      afterMonths: m,
      amount: monthlyExtra * 12,
      type: 'reduce_tenure',
      frequency: 'once' as const,
    });
  }
  const monthlySchedule = generateAmortizationSchedule(
    principal,
    annualRate,
    tenureMonths,
    1,
    new Date().getFullYear(),
    monthlyEvents,
  );
  const monthlySavings = calculateSavingsWithPrepayment(baseSchedule, monthlySchedule);

  return {
    annualPrepaymentAmount,
    interestSavedAnnual: savings.interestSaved,
    monthsEarlyOneExtraEmi,
    monthlyExtraFromYear2: monthlyExtra,
    interestSavedMonthlyExtra: monthlySavings.interestSaved,
  };
}

export function calculateEMIBudget(
  takeHome: number,
  expenses: number,
  savingsToKeep: number,
  rentReleased: number,
  rentStops: boolean,
): number {
  const base = takeHome - expenses - savingsToKeep;
  return Math.max(0, rentStops ? base + rentReleased : base);
}

export function aggregateYearly(rows: AmortizationRow[]): AmortizationRow[] {
  const byYear = new Map<number, AmortizationRow>();
  for (const row of rows) {
    const yearMatch = row.periodLabel.match(/\d{4}/);
    const year = yearMatch ? parseInt(yearMatch[0], 10) : 0;
    const existing = byYear.get(year);
    if (!existing) {
      byYear.set(year, { ...row });
    } else {
      existing.emi += row.emi;
      existing.principal += row.principal;
      existing.interest += row.interest;
      existing.cumulativeInterest = row.cumulativeInterest;
      existing.closingBalance = row.closingBalance;
      // Mark the year as having a prepayment if any month in the year does
      if (row.isPrepayment) existing.isPrepayment = true;
    }
  }
  return Array.from(byYear.entries())
    .sort(([a], [b]) => a - b)
    .map(([year, row]) => ({
      ...row,
      periodLabel: String(year),
    }));
}

export function rateSensitivityRows(
  principal: number,
  tenureMonths: number,
  currentRate: number,
): { rate: number; emi: number; totalInterest: number; vsCurrent: number }[] {
  const steps = [-1, -0.5, -0.25, 0, 0.25, 0.5, 1];
  const baseEmi = calculateEMI(principal, currentRate, tenureMonths);

  return steps.map((delta) => {
    const rate = roundPaise(currentRate + delta);
    const emi = calculateEMI(principal, rate, tenureMonths);
    const schedule = generateAmortizationSchedule(principal, rate, tenureMonths, 1, 2026);
    const totalInterest = totalInterestFromSchedule(schedule);
    return {
      rate,
      emi,
      totalInterest,
      vsCurrent: delta === 0 ? 0 : emi - baseEmi,
    };
  });
}

export function totalPreEMIInterest(preEMIRows: PreEMIRow[]): number {
  return preEMIRows.reduce((sum, r) => sum + r.preEMIInterest, 0);
}
