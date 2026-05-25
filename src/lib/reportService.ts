import {
  collection,
  addDoc,
  doc,
  getDoc,
} from 'firebase/firestore';
import { db } from './firebase';
import type { AppState } from '../context/AppContext';
import type { AppMode, PrepaymentEvent, PropertyStatus, PropertyUse, Tranche } from '../types';

export interface ReportData {
  version: 1;
  createdAt: number;
  activeTab: string;
  mode: AppMode | null;
  // Core loan (all tabs)
  loanAmount: number | null;
  interestRate: number | null;
  tenureYears: number | null;
  selectedBank: string | null;
  loanStartDate: { month: number; year: number };
  // Property (EMI + Prepayment)
  propertyValue: number | null;
  downPayment: number | null;
  downPaymentIsPercent: boolean;
  propertyStatus: PropertyStatus | null;
  possessionDate: { month: number; year: number } | null;
  tranches: Tranche[];
  propertyUse: PropertyUse | null;
  expectedRentalIncome: number | null;
  registrationPercent: number;
  // Prepayments (Prepayment Simulator tab only)
  prepaymentEvents: PrepaymentEvent[];
  // Income / affordability (What Can I Afford tab only)
  monthlyIncome: number | null;
  fixedExpenses: number | null;
  rentStops: boolean;
  rentReleased: number;
  savingsToKeep: number;
  // Annual lump sum (What Can I Afford tab only — never combined with prepaymentEvents)
  annualLumpSum: number | null;
}

/** Fields included per tab — each tab reports only its own data */
function pickFields(state: AppState): ReportData {
  const tab = state.activeTab;

  // Base fields every tab shares
  const base = {
    version: 1 as const,
    createdAt: Date.now(),
    activeTab: tab,
    mode: state.mode,
    loanAmount: state.loanAmount,
    interestRate: state.interestRate,
    tenureYears: state.tenureYears,
    selectedBank: state.selectedBank,
    loanStartDate: state.loanStartDate,
    propertyValue: state.propertyValue,
    downPayment: state.downPayment,
    downPaymentIsPercent: state.downPaymentIsPercent,
    propertyStatus: state.propertyStatus,
    possessionDate: state.possessionDate,
    tranches: state.tranches,
    propertyUse: state.propertyUse,
    expectedRentalIncome: state.expectedRentalIncome,
    registrationPercent: state.registrationPercent,
    // Tab-specific fields default to empty/null
    prepaymentEvents: [] as PrepaymentEvent[],
    monthlyIncome: null as number | null,
    fixedExpenses: null as number | null,
    rentStops: false,
    rentReleased: 0,
    savingsToKeep: 0,
    annualLumpSum: null as number | null,
  };

  if (tab === 'prepayment') {
    // Prepayment Simulator: include explicit prepayment events
    return { ...base, prepaymentEvents: state.prepaymentEvents };
  }

  if (tab === 'afford') {
    // What Can I Afford: income side + annual lump sum; no Prepayment Simulator events
    return {
      ...base,
      monthlyIncome: state.monthlyIncome,
      fixedExpenses: state.fixedExpenses,
      rentStops: state.rentStops,
      rentReleased: state.rentReleased,
      savingsToKeep: state.savingsToKeep,
      annualLumpSum: state.annualLumpSum,
    };
  }

  // EMI Calculator (default): loan + property, no prepayments, no income
  return base;
}

export async function saveReport(state: AppState): Promise<string> {
  const data = pickFields(state);
  const ref = await addDoc(collection(db, 'reports'), data);
  return ref.id;
}

export async function loadReport(id: string): Promise<ReportData | null> {
  const snap = await getDoc(doc(db, 'reports', id));
  if (!snap.exists()) return null;
  return snap.data() as ReportData;
}
