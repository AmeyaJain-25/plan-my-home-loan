import {
  createContext,
  useContext,
  useReducer,
  type Dispatch,
  type ReactNode,
} from 'react';
import type {
  ActiveTab,
  AppMode,
  MonthYear,
  PrepaymentEvent,
  PropertyStatus,
  PropertyUse,
  Tranche,
} from '../types';

export interface AppState {
  mode: AppMode | null;
  onboardingComplete: boolean;
  activeTab: ActiveTab;
  loanAmount: number | null;
  interestRate: number | null;
  tenureYears: number | null;
  selectedBank: string | null;
  loanStartDate: MonthYear;
  propertyValue: number | null;
  downPayment: number | null;
  downPaymentIsPercent: boolean;
  propertyStatus: PropertyStatus | null;
  possessionDate: MonthYear | null;
  tranches: Tranche[];
  propertyUse: PropertyUse | null;
  expectedRentalIncome: number | null;
  monthlyIncome: number | null;
  fixedExpenses: number | null;
  rentStops: boolean;
  rentReleased: number;
  savingsToKeep: number;
  annualLumpSum: number | null;
  annualLumpSumStartYear: number | null;
  budgetExploring: boolean;
  budgetMin: number | null;
  budgetMax: number | null;
  registrationPercent: number;
  prepaymentEvents: PrepaymentEvent[];
  chatStarted: boolean;
  answersCount: number;
}

const now = new Date();

export const initialState: AppState = {
  mode: null,
  onboardingComplete: false,
  activeTab: 'emi',
  loanAmount: null,
  interestRate: null,
  tenureYears: 20,
  selectedBank: null,
  loanStartDate: { month: now.getMonth() + 1, year: now.getFullYear() },
  propertyValue: null,
  downPayment: null,
  downPaymentIsPercent: false,
  propertyStatus: null,
  possessionDate: null,
  tranches: [],
  propertyUse: null,
  expectedRentalIncome: null,
  monthlyIncome: null,
  fixedExpenses: null,
  rentStops: false,
  rentReleased: 0,
  savingsToKeep: 0,
  annualLumpSum: null,
  annualLumpSumStartYear: 1,
  budgetExploring: false,
  budgetMin: null,
  budgetMax: null,
  registrationPercent: 6,
  prepaymentEvents: [],
  chatStarted: false,
  answersCount: 0,
};

export type AppAction =
  | { type: 'SET_MODE'; mode: AppMode }
  | { type: 'RESET_ONBOARDING' }
  | { type: 'COMPLETE_ONBOARDING'; defaultTab?: ActiveTab }
  | { type: 'SET_ACTIVE_TAB'; tab: ActiveTab }
  | { type: 'SET_LOAN_AMOUNT'; value: number | null }
  | { type: 'SET_INTEREST_RATE'; value: number | null }
  | { type: 'SET_TENURE_YEARS'; value: number | null }
  | { type: 'SET_SELECTED_BANK'; value: string | null }
  | { type: 'SET_LOAN_START_DATE'; value: MonthYear }
  | { type: 'SET_PROPERTY_VALUE'; value: number | null }
  | { type: 'SET_DOWN_PAYMENT'; value: number | null; isPercent?: boolean }
  | { type: 'SET_PROPERTY_STATUS'; value: PropertyStatus | null }
  | { type: 'SET_POSSESSION_DATE'; value: MonthYear | null }
  | { type: 'SET_TRANCHES'; value: Tranche[] }
  | { type: 'SET_PROPERTY_USE'; value: PropertyUse | null }
  | { type: 'SET_EXPECTED_RENTAL'; value: number | null }
  | { type: 'SET_MONTHLY_INCOME'; value: number | null }
  | { type: 'SET_FIXED_EXPENSES'; value: number | null }
  | { type: 'SET_RENT_STOPS'; rentStops: boolean; rentReleased?: number }
  | { type: 'SET_SAVINGS_TO_KEEP'; value: number }
  | { type: 'SET_ANNUAL_LUMP_SUM'; amount: number | null; startYear?: number | null }
  | { type: 'SET_BUDGET_EXPLORING'; exploring: boolean; min?: number; max?: number }
  | { type: 'SET_REGISTRATION_PERCENT'; value: number }
  | { type: 'SET_PREPAYMENT_EVENTS'; events: PrepaymentEvent[] }
  | { type: 'INCREMENT_ANSWERS' }
  | { type: 'SET_CHAT_STARTED' }
  | { type: 'RESET_ALL' }
  | { type: 'RESET_DATA' };

function reducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_MODE':
      return {
        ...initialState,
        mode: action.mode,
        chatStarted: true,
        activeTab:
          action.mode === 'EMI_MODE'
            ? 'emi'
            : action.mode === 'PLANNER_MODE'
              ? 'afford'
              : 'emi',
      };
    case 'RESET_ONBOARDING':
      return {
        ...state,
        mode: null,
        chatStarted: false,
        answersCount: 0,
        onboardingComplete: false,
      };
    case 'COMPLETE_ONBOARDING': {
      const tab =
        action.defaultTab ??
        (state.mode === 'PLANNER_MODE'
          ? 'afford'
          : state.mode === 'EXPLORER_MODE'
            ? 'emi'
            : 'emi');
      let loanAmount = state.loanAmount;
      if (
        loanAmount == null &&
        state.propertyValue != null &&
        state.downPayment != null
      ) {
        const dp = state.downPaymentIsPercent
          ? (state.propertyValue * state.downPayment) / 100
          : state.downPayment;
        loanAmount = state.propertyValue - dp;
      }
      return {
        ...state,
        onboardingComplete: true,
        activeTab: tab,
        loanAmount,
      };
    }
    case 'SET_ACTIVE_TAB':
      return { ...state, activeTab: action.tab };
    case 'SET_LOAN_AMOUNT':
      return { ...state, loanAmount: action.value };
    case 'SET_INTEREST_RATE':
      return { ...state, interestRate: action.value };
    case 'SET_TENURE_YEARS':
      return { ...state, tenureYears: action.value };
    case 'SET_SELECTED_BANK':
      return { ...state, selectedBank: action.value };
    case 'SET_LOAN_START_DATE':
      return { ...state, loanStartDate: action.value };
    case 'SET_PROPERTY_VALUE':
      return { ...state, propertyValue: action.value };
    case 'SET_DOWN_PAYMENT':
      return {
        ...state,
        downPayment: action.value,
        downPaymentIsPercent: action.isPercent ?? state.downPaymentIsPercent,
      };
    case 'SET_PROPERTY_STATUS':
      return { ...state, propertyStatus: action.value };
    case 'SET_POSSESSION_DATE':
      return { ...state, possessionDate: action.value };
    case 'SET_TRANCHES':
      return { ...state, tranches: action.value };
    case 'SET_PROPERTY_USE':
      return { ...state, propertyUse: action.value };
    case 'SET_EXPECTED_RENTAL':
      return { ...state, expectedRentalIncome: action.value };
    case 'SET_MONTHLY_INCOME':
      return { ...state, monthlyIncome: action.value };
    case 'SET_FIXED_EXPENSES':
      return { ...state, fixedExpenses: action.value };
    case 'SET_RENT_STOPS':
      return {
        ...state,
        rentStops: action.rentStops,
        rentReleased: action.rentReleased ?? 0,
      };
    case 'SET_SAVINGS_TO_KEEP':
      return { ...state, savingsToKeep: action.value };
    case 'SET_ANNUAL_LUMP_SUM':
      return {
        ...state,
        annualLumpSum: action.amount,
        annualLumpSumStartYear: action.startYear ?? state.annualLumpSumStartYear,
      };
    case 'SET_BUDGET_EXPLORING':
      return {
        ...state,
        budgetExploring: action.exploring,
        budgetMin: action.min ?? state.budgetMin,
        budgetMax: action.max ?? state.budgetMax,
      };
    case 'SET_REGISTRATION_PERCENT':
      return { ...state, registrationPercent: action.value };
    case 'SET_PREPAYMENT_EVENTS':
      return { ...state, prepaymentEvents: action.events };
    case 'INCREMENT_ANSWERS':
      return { ...state, answersCount: state.answersCount + 1 };
    case 'SET_CHAT_STARTED':
      return { ...state, chatStarted: true };
    case 'RESET_ALL':
      return { ...initialState };
    case 'RESET_DATA':
      // Clears all financial inputs but keeps the user on the same tab
      return {
        ...initialState,
        mode: state.mode,
        onboardingComplete: state.onboardingComplete,
        activeTab: state.activeTab,
        chatStarted: false,
        answersCount: 0,
      };
    default:
      return state;
  }
}

const AppContext = createContext<{
  state: AppState;
  dispatch: Dispatch<AppAction>;
} | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

export function getLoanRequired(state: AppState): number | null {
  if (state.loanAmount != null) return state.loanAmount;
  if (state.propertyValue != null) {
    // Down payment defaults to 0 if not entered — full property price is the loan
    const dp =
      state.downPayment == null
        ? 0
        : state.downPaymentIsPercent
          ? (state.propertyValue * state.downPayment) / 100
          : state.downPayment;
    return state.propertyValue - dp;
  }
  // "Still exploring" path — use 80% of budget max as approximate loan
  if (state.budgetExploring && state.budgetMax != null) {
    return Math.round(state.budgetMax * 0.8);
  }
  return null;
}
