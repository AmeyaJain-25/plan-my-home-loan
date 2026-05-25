export type AppMode = 'EMI_MODE' | 'PLANNER_MODE' | 'EXPLORER_MODE';

export type ActiveTab = 'emi' | 'prepayment' | 'afford';

export type PropertyStatus = 'ready' | 'under_construction';

export type PropertyUse = 'self' | 'rent';

export type PrepaymentType = 'reduce_tenure' | 'reduce_emi';

export type PrepaymentFrequency = 'once' | 'yearly';

export interface MonthYear {
  month: number;
  year: number;
}

export interface Tranche {
  amount: number;
  month: number;
  year: number;
}

export interface PrepaymentEvent {
  id: string;
  whenType: 'date' | 'after_months';
  month?: number;
  year?: number;
  afterMonths?: number;
  amount: number;
  type: PrepaymentType;
  frequency: PrepaymentFrequency;
}

export interface PreEMIRow {
  periodLabel: string;
  periodIndex: number;
  cumulativeDisbursed: number;
  preEMIInterest: number;
  totalPaid: number;
  note?: string;
  isTrancheRelease?: boolean;
}

export interface AmortizationRow {
  periodLabel: string;
  periodIndex: number;
  openingBalance: number;
  emi: number;
  principal: number;
  interest: number;
  cumulativeInterest: number;
  closingBalance: number;
  isPrepayment?: boolean;
}

export interface PrepaymentSavings {
  interestSaved: number;
  monthsEarly: number;
  newTenureMonths: number;
  newEmi: number;
}

export interface PrepaymentTeaserStats {
  annualPrepaymentAmount: number;
  interestSavedAnnual: number;
  monthsEarlyOneExtraEmi: number;
  monthlyExtraFromYear2: number;
  interestSavedMonthlyExtra: number;
}

export interface BankRate {
  name: string;
  rate: number | null;
}
