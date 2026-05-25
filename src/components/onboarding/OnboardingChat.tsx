import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { useApp, getLoanRequired } from '../../context/AppContext';
import type { PropertyStatus, PropertyUse, Tranche } from '../../types';
import ChatBubble from './ChatBubble';
import StickySummaryStrip from './StickySummaryStrip';
import CurrencyInput from '../shared/CurrencyInput';
import BankSelector from '../shared/BankSelector';
import TenureSlider from '../shared/TenureSlider';
import TrancheScheduleInput from '../shared/TrancheScheduleInput';
import { formatINR, formatMonthYear } from '../../lib/formatters';

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
interface OnboardingChatProps {}

type StepId =
  | 'property_value'
  | 'down_payment'
  | 'property_status'
  | 'possession'
  | 'tranches'
  | 'property_use'
  | 'rental_income'
  | 'bank'
  | 'tenure'
  | 'income'
  | 'expenses'
  | 'rent_intent'
  | 'rent_amount'
  | 'savings'
  | 'lump_sum'
  | 'lump_sum_amount'
  | 'property_known'
  | 'property_details'
  | 'budget'
  | 'loan_amount';

function chipClass(selected: boolean) {
  return `px-3 py-2 rounded-xl text-sm text-left transition-colors ${
    selected
      ? 'bg-[var(--color-accent-light)] text-[var(--color-accent-text)] border border-[var(--color-accent)]'
      : 'bg-[var(--color-surface-raised)] text-[var(--color-text-secondary)] border border-transparent hover:border-[var(--color-border)]'
  }`;
}

export default function OnboardingChat(_props: OnboardingChatProps) {
  const { state, dispatch } = useApp();
  const navigate = useNavigate();
  const [stepIndex, setStepIndex] = useState(0);
  const [downPercent, setDownPercent] = useState(false);
  const [hasLumpSum, setHasLumpSum] = useState<boolean | null>(null);
  const [propertyKnown, setPropertyKnown] = useState<boolean | null>(null);
  const [rentIntent, setRentIntent] = useState<'move' | 'stay' | 'none' | null>(null);
  const [stageCount, setStageCount] = useState(1);

  const loanRequired = getLoanRequired(state) ?? 0;

  const steps = useMemo((): StepId[] => {
    if (state.mode === 'EXPLORER_MODE') {
      return ['loan_amount', 'bank', 'tenure'];
    }
    if (state.mode === 'PLANNER_MODE') {
      // Only finance-side questions — property details live in the "What Can I Afford?" tab
      const s: StepId[] = ['income', 'expenses', 'rent_intent'];
      if (rentIntent === 'move') s.push('rent_amount');
      s.push('savings', 'bank', 'tenure');
      return s;
    }
    // EMI_MODE
    const s: StepId[] = ['property_value', 'down_payment', 'property_status'];
    if (state.propertyStatus === 'under_construction') {
      s.push('possession', 'tranches');
    }
    s.push('property_use');
    if (state.propertyUse === 'rent') s.push('rental_income');
    s.push('bank', 'tenure');
    return s;
  }, [state.mode, state.propertyStatus, state.propertyUse, rentIntent, hasLumpSum, propertyKnown]);

  const currentStep = steps[stepIndex] ?? 'tenure';

  const goNext = () => {
    dispatch({ type: 'INCREMENT_ANSWERS' });
    const next = stepIndex + 1;
    if (next >= steps.length) {
      dispatch({ type: 'COMPLETE_ONBOARDING' });
      navigate('/plan');
    } else {
      setStepIndex(next);
    }
  };

  const trancheTotal = state.tranches.reduce((s, t) => s + t.amount, 0);
  const tranchesValid =
    state.propertyStatus !== 'under_construction' ||
    (trancheTotal === loanRequired && loanRequired > 0);

  const skipBtn = (label = 'Skip', onSkip?: () => void) => (
    <button
      type="button"
      onClick={() => { onSkip?.(); goNext(); }}
      className="text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)] underline underline-offset-2"
    >
      {label}
    </button>
  );

  const renderInput = () => {
    switch (currentStep) {
      case 'property_value':
        return (
          <div className="space-y-2">
            <CurrencyInput
              value={state.propertyValue}
              onChange={(v) => dispatch({ type: 'SET_PROPERTY_VALUE', value: v })}
            />
            <button
              type="button"
              disabled={!state.propertyValue}
              onClick={goNext}
              className="mt-1 px-4 py-2 rounded-[10px] bg-[var(--color-accent)] text-white text-sm disabled:opacity-40"
            >
              Continue
            </button>
          </div>
        );
      case 'down_payment':
        return (
          <div className="space-y-2">
            <div className="flex gap-2">
              <button type="button" className={chipClass(!downPercent)} onClick={() => { setDownPercent(false); dispatch({ type: 'SET_DOWN_PAYMENT', value: null }); }}>
                Enter amount (₹)
              </button>
              <button type="button" className={chipClass(downPercent)} onClick={() => { setDownPercent(true); dispatch({ type: 'SET_DOWN_PAYMENT', value: null }); }}>
                Enter % of property
              </button>
            </div>
            {downPercent ? (
              <div className={`flex items-center gap-1 bg-[var(--color-surface-raised)] rounded-[10px] px-3 py-3 focus-within:bg-white focus-within:shadow-[var(--shadow-input-focus)] focus-within:border focus-within:border-[var(--color-border)]`}>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  inputMode="decimal"
                  placeholder="e.g. 20"
                  value={state.downPayment ?? ''}
                  onChange={(e) =>
                    dispatch({ type: 'SET_DOWN_PAYMENT', value: Number(e.target.value) || null, isPercent: true })
                  }
                  className="flex-1 bg-transparent outline-none font-mono text-[var(--color-text-primary)] min-w-0"
                />
                <span className="text-[var(--color-text-secondary)] font-mono text-sm">%</span>
              </div>
            ) : (
              <CurrencyInput
                value={state.downPayment}
                onChange={(v) =>
                  dispatch({ type: 'SET_DOWN_PAYMENT', value: v, isPercent: false })
                }
              />
            )}
            {loanRequired > 0 && (
              <div className="space-y-1.5">
                <p className="text-sm bg-[var(--color-accent-light)] text-[var(--color-accent-text)] px-3 py-2 rounded-xl font-mono">
                  Loan Required: {formatINR(loanRequired)}
                </p>
                <p className="text-xs text-[var(--color-text-muted)]">
                  Note: you&apos;ll also need ~5–8% of the property value as cash for registration &amp; stamp duty — banks don&apos;t include this in the loan.
                </p>
              </div>
            )}
            <div className="flex items-center gap-3 mt-2">
              <button
                type="button"
                disabled={state.downPayment == null || state.propertyValue == null}
                onClick={() => {
                  dispatch({ type: 'SET_LOAN_AMOUNT', value: loanRequired });
                  goNext();
                }}
                className="px-4 py-2 rounded-[10px] bg-[var(--color-accent)] text-white text-sm disabled:opacity-40"
              >
                Continue
              </button>
              {skipBtn('Skip — no down payment', () => {
                dispatch({ type: 'SET_DOWN_PAYMENT', value: 0, isPercent: false });
                dispatch({ type: 'SET_LOAN_AMOUNT', value: state.propertyValue ?? 0 });
              })}
            </div>
          </div>
        );
      case 'property_status':
        return (
          <div className="flex flex-wrap gap-2">
            {(['ready', 'under_construction'] as PropertyStatus[]).map((s) => (
              <button
                key={s}
                type="button"
                className={chipClass(state.propertyStatus === s)}
                onClick={() => {
                  dispatch({ type: 'SET_PROPERTY_STATUS', value: s });
                  if (s === 'under_construction') {
                    const now = new Date();
                    if (state.tranches.length === 0) {
                      dispatch({
                        type: 'SET_TRANCHES',
                        value: [{ amount: 0, month: now.getMonth() + 1, year: now.getFullYear() }],
                      });
                    }
                    if (!state.possessionDate) {
                      dispatch({
                        type: 'SET_POSSESSION_DATE',
                        value: { month: now.getMonth() + 1, year: now.getFullYear() + 2 },
                      });
                    }
                  }
                  goNext();
                }}
              >
                {s === 'ready' ? 'Ready to move in' : 'Under construction'}
              </button>
            ))}
          </div>
        );
      case 'possession':
        return (
          <div className="space-y-4">
            {/* Date first — this directly answers the question "when is possession?" */}
            <div>
              <label className="block text-xs text-[var(--color-text-secondary)] mb-2">
                Expected possession date
              </label>
              <div className="flex gap-2">
                <select
                  className="px-2 py-2 rounded-[10px] bg-[var(--color-surface-raised)]"
                  value={state.possessionDate?.month ?? new Date().getMonth() + 1}
                  onChange={(e) =>
                    dispatch({
                      type: 'SET_POSSESSION_DATE',
                      value: {
                        month: Number(e.target.value),
                        year: state.possessionDate?.year ?? new Date().getFullYear() + 2,
                      },
                    })
                  }
                >
                  {Array.from({ length: 12 }, (_, i) => (
                    <option key={i + 1} value={i + 1}>
                      {formatMonthYear(i + 1, 2000).split(' ')[0]}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  className="w-24 px-2 py-2 rounded-[10px] bg-[var(--color-surface-raised)] font-mono"
                  value={state.possessionDate?.year ?? new Date().getFullYear() + 2}
                  onChange={(e) =>
                    dispatch({
                      type: 'SET_POSSESSION_DATE',
                      value: {
                        month: state.possessionDate?.month ?? 1,
                        year: Number(e.target.value),
                      },
                    })
                  }
                />
              </div>
              <p className="text-xs text-[var(--color-text-muted)] mt-1">
                This is when you expect to get the keys — not the disbursement date.
              </p>
            </div>

            {/* Explanation + stage selector — relevant to the next sub-question */}
            <div className="p-3 rounded-xl bg-[var(--color-surface-raised)] text-xs text-[var(--color-text-secondary)] space-y-1">
              <p className="font-medium text-[var(--color-text-primary)]">How does loan disbursement work?</p>
              <p>
                The bank doesn&apos;t hand over the full loan on day one. It pays the builder
                in stages as construction progresses — linked to your builder&apos;s payment plan.
                You pay interest only on what has been released so far. This is called pre-EMI.
              </p>
            </div>

            <div>
              <p className="text-sm mb-2">How many disbursement stages does your builder&apos;s plan have?</p>
              <div className="flex flex-wrap gap-2">
                {[1, 2, 3].map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={chipClass(stageCount === n)}
                    onClick={() => {
                      setStageCount(n);
                      const rows: Tranche[] = Array.from({ length: n }, () => {
                        const now = new Date();
                        return { amount: 0, month: now.getMonth() + 1, year: now.getFullYear() };
                      });
                      dispatch({ type: 'SET_TRANCHES', value: rows });
                    }}
                  >
                    {n === 1 ? '1 stage' : n === 2 ? '2–3 stages' : '4 or more stages'}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={!state.possessionDate}
              onClick={goNext}
              className="px-4 py-2 rounded-[10px] bg-[var(--color-accent)] text-white text-sm"
            >
              Continue
            </button>
          </div>
        );
      case 'tranches':
        return (
          <div className="space-y-3">
            <TrancheScheduleInput
              tranches={state.tranches}
              loanRequired={loanRequired}
              onChange={(t) => dispatch({ type: 'SET_TRANCHES', value: t })}
            />
            <button
              type="button"
              disabled={!tranchesValid}
              onClick={goNext}
              className="px-4 py-2 rounded-[10px] bg-[var(--color-accent)] text-white text-sm disabled:opacity-40"
            >
              Continue
            </button>
          </div>
        );
      case 'property_use':
        return (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              {(['self', 'rent'] as PropertyUse[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  className={chipClass(state.propertyUse === u)}
                  onClick={() => {
                    dispatch({ type: 'SET_PROPERTY_USE', value: u });
                    goNext();
                  }}
                >
                  {u === 'self' ? 'Living in it' : 'Renting it out'}
                </button>
              ))}
            </div>
            {skipBtn('Skip — I\'ll decide later (defaults to self-occupied)', () =>
              dispatch({ type: 'SET_PROPERTY_USE', value: 'self' })
            )}
          </div>
        );
      case 'rental_income':
        return (
          <div className="space-y-2">
            <CurrencyInput
              value={state.expectedRentalIncome}
              onChange={(v) => dispatch({ type: 'SET_EXPECTED_RENTAL', value: v })}
            />
            <div className="flex items-center gap-3">
              <button type="button" onClick={goNext} className="px-4 py-2 rounded-[10px] bg-[var(--color-accent)] text-white text-sm">
                Continue
              </button>
              {skipBtn("Skip — I'll fill this in later", () =>
                dispatch({ type: 'SET_EXPECTED_RENTAL', value: null })
              )}
            </div>
          </div>
        );
      case 'bank':
        return (
          <div className="space-y-3">
            <BankSelector
              selectedBank={state.selectedBank}
              rate={state.interestRate}
              onSelectBank={(name, rate) => {
                dispatch({ type: 'SET_SELECTED_BANK', value: name });
                dispatch({ type: 'SET_INTEREST_RATE', value: rate ?? null });
              }}
              onClear={() => {
                dispatch({ type: 'SET_SELECTED_BANK', value: null });
                dispatch({ type: 'SET_INTEREST_RATE', value: null });
              }}
              onRateChange={(r) => dispatch({ type: 'SET_INTEREST_RATE', value: r })}
            />
            <button
              type="button"
              disabled={state.interestRate == null}
              onClick={goNext}
              className="px-4 py-2 rounded-[10px] bg-[var(--color-accent)] text-white text-sm disabled:opacity-40"
            >
              Continue
            </button>
          </div>
        );
      case 'tenure':
        return (
          <div className="space-y-3">
            <p className="text-xs text-[var(--color-text-muted)]">
              Longer tenure → smaller EMI, but you pay more interest overall. Shorter → higher EMI, less interest. Most Indian home loans are 15–25 years. Bank minimum is typically 5 years, but you can simulate any tenure here.
            </p>
            <TenureSlider
              value={state.tenureYears ?? 20}
              onChange={(y) => dispatch({ type: 'SET_TENURE_YEARS', value: y })}
            />
            <button type="button" onClick={goNext} className="px-4 py-2 rounded-[10px] bg-[var(--color-accent)] text-white text-sm">
              See my results →
            </button>
          </div>
        );
      case 'loan_amount':
        return (
          <div className="space-y-3">
            <CurrencyInput
              value={state.loanAmount}
              onChange={(v) => dispatch({ type: 'SET_LOAN_AMOUNT', value: v })}
            />
            <button
              type="button"
              disabled={!state.loanAmount}
              onClick={goNext}
              className="px-4 py-2 rounded-[10px] bg-[var(--color-accent)] text-white text-sm"
            >
              Continue
            </button>
          </div>
        );
      case 'income':
        return (
          <div className="space-y-2">
            <p className="text-xs text-[var(--color-text-muted)]">
              Enter what lands in your bank account each month — after taxes and
              PF deductions. Not your CTC or annual package.
            </p>
            <CurrencyInput
              value={state.monthlyIncome}
              onChange={(v) => dispatch({ type: 'SET_MONTHLY_INCOME', value: v })}
              badge="per month"
            />
            {state.monthlyIncome != null && state.monthlyIncome > 0 && (
              <p className="text-xs text-[var(--color-text-secondary)] font-mono">
                = {formatINR(state.monthlyIncome * 12)} per year
              </p>
            )}
            <button
              type="button"
              disabled={!state.monthlyIncome}
              onClick={goNext}
              className="px-4 py-2 rounded-[10px] bg-[var(--color-accent)] text-white text-sm"
            >
              Continue
            </button>
          </div>
        );
      case 'expenses':
        return (
          <div className="space-y-2">
            <p className="text-xs text-[var(--color-text-muted)]">
              If you currently pay rent for where you live, include that here too.
            </p>
            <CurrencyInput
              value={state.fixedExpenses}
              onChange={(v) => dispatch({ type: 'SET_FIXED_EXPENSES', value: v })}
              badge="per month"
            />
            {state.monthlyIncome != null && state.fixedExpenses != null && (
              <p className="text-sm text-[var(--color-text-secondary)]">
                That leaves{' '}
                <span className="font-mono">
                  {formatINR(state.monthlyIncome - state.fixedExpenses)}
                </span>
                /month.
              </p>
            )}
            <button
              type="button"
              disabled={state.fixedExpenses == null}
              onClick={goNext}
              className="px-4 py-2 rounded-[10px] bg-[var(--color-accent)] text-white text-sm"
            >
              Continue
            </button>
          </div>
        );
      case 'rent_intent':
        return (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              className={chipClass(rentIntent === 'move')}
              onClick={() => {
                setRentIntent('move');
                dispatch({ type: 'SET_RENT_STOPS', rentStops: true });
                // Don't goNext yet — next step asks for rent amount
              }}
            >
              Yes — I&apos;ll move in and stop paying rent
            </button>
            <button
              type="button"
              className={chipClass(rentIntent === 'stay' || rentIntent === 'none')}
              onClick={() => {
                setRentIntent('stay');
                dispatch({ type: 'SET_RENT_STOPS', rentStops: false, rentReleased: 0 });
                goNext();
              }}
            >
              No — or I don&apos;t pay rent
            </button>
            {rentIntent === 'move' && (
              <button
                type="button"
                onClick={goNext}
                className="px-4 py-2 rounded-[10px] bg-[var(--color-accent)] text-white text-sm mt-1 self-start"
              >
                Continue
              </button>
            )}
          </div>
        );
      case 'rent_amount':
        return (
          <div className="space-y-2">
            <p className="text-xs text-[var(--color-text-secondary)]">
              Since you included rent in your expenses, we&apos;ll add it back as EMI budget once
              you move in.
            </p>
            <CurrencyInput
              value={state.rentReleased || null}
              onChange={(v) =>
                dispatch({
                  type: 'SET_RENT_STOPS',
                  rentStops: true,
                  rentReleased: v ?? 0,
                })
              }
            />
            <div className="flex items-center gap-3">
              <button type="button" onClick={goNext} className="px-4 py-2 rounded-[10px] bg-[var(--color-accent)] text-white text-sm">
                Continue
              </button>
              {skipBtn('Skip — treat as ₹0', () =>
                dispatch({ type: 'SET_RENT_STOPS', rentStops: true, rentReleased: 0 })
              )}
            </div>
          </div>
        );
      case 'savings':
        return (
          <div className="space-y-2">
            <CurrencyInput
              value={state.savingsToKeep}
              onChange={(v) => dispatch({ type: 'SET_SAVINGS_TO_KEEP', value: v ?? 0 })}
            />
            <div className="flex items-center gap-3">
              <button type="button" onClick={goNext} className="px-4 py-2 rounded-[10px] bg-[var(--color-accent)] text-white text-sm">
                Continue
              </button>
              {skipBtn('Skip — no protected savings', () =>
                dispatch({ type: 'SET_SAVINGS_TO_KEEP', value: 0 })
              )}
            </div>
          </div>
        );
      case 'lump_sum':
        return (
          <div className="flex flex-col gap-2">
            <div className="flex gap-2">
              <button
                type="button"
                className={chipClass(hasLumpSum === true)}
                onClick={() => setHasLumpSum(true)}
              >
                Yes
              </button>
              <button
                type="button"
                className={chipClass(hasLumpSum === false)}
                onClick={() => {
                  setHasLumpSum(false);
                  dispatch({ type: 'SET_ANNUAL_LUMP_SUM', amount: null });
                  goNext();
                }}
              >
                No
              </button>
            </div>
            {hasLumpSum === true && (
              <button
                type="button"
                onClick={goNext}
                className="px-4 py-2 rounded-[10px] bg-[var(--color-accent)] text-white text-sm mt-1 self-start"
              >
                Continue
              </button>
            )}
          </div>
        );
      case 'lump_sum_amount':
        return (
          <div className="space-y-2">
            <CurrencyInput
              value={state.annualLumpSum}
              onChange={(v) => dispatch({ type: 'SET_ANNUAL_LUMP_SUM', amount: v })}
            />
            <label className="text-xs text-[var(--color-text-secondary)]">Starting year</label>
            <input
              type="number"
              min={1}
              className="w-20 px-2 py-2 rounded-[10px] bg-[var(--color-surface-raised)]"
              value={state.annualLumpSumStartYear ?? 1}
              onChange={(e) =>
                dispatch({
                  type: 'SET_ANNUAL_LUMP_SUM',
                  amount: state.annualLumpSum,
                  startYear: Number(e.target.value),
                })
              }
            />
            <button type="button" onClick={goNext} className="px-4 py-2 rounded-[10px] bg-[var(--color-accent)] text-white text-sm">
              Continue
            </button>
          </div>
        );
      case 'property_known':
        return (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              className={chipClass(propertyKnown === true)}
              onClick={() => setPropertyKnown(true)}
            >
              Yes, I know the property
            </button>
            <button
              type="button"
              className={chipClass(propertyKnown === false)}
              onClick={() => {
                setPropertyKnown(false);
                dispatch({ type: 'SET_BUDGET_EXPLORING', exploring: true, min: 2000000, max: 8000000 });
                goNext();
              }}
            >
              Still exploring
            </button>
            {propertyKnown === true && (
              <button
                type="button"
                onClick={goNext}
                className="px-4 py-2 rounded-[10px] bg-[var(--color-accent)] text-white text-sm mt-1 self-start"
              >
                Continue
              </button>
            )}
          </div>
        );
      case 'property_details':
        return (
          <div className="space-y-2">
            <CurrencyInput
              label="Property value"
              value={state.propertyValue}
              onChange={(v) => dispatch({ type: 'SET_PROPERTY_VALUE', value: v })}
            />
            <CurrencyInput
              label="Down payment (optional)"
              value={state.downPayment}
              onChange={(v) => dispatch({ type: 'SET_DOWN_PAYMENT', value: v })}
            />
            <p className="text-xs text-[var(--color-text-muted)]">
              Leave down payment blank to assume full loan on property value.
            </p>
            <button
              type="button"
              disabled={!state.propertyValue}
              onClick={() => {
                if (state.downPayment == null) {
                  dispatch({ type: 'SET_DOWN_PAYMENT', value: 0 });
                }
                // Loan amount is derived from propertyValue - downPayment; no need to store separately
                dispatch({ type: 'SET_LOAN_AMOUNT', value: null });
                goNext();
              }}
              className="px-4 py-2 rounded-[10px] bg-[var(--color-accent)] text-white text-sm disabled:opacity-40"
            >
              Continue
            </button>
          </div>
        );
      case 'budget':
        return (
          <div className="space-y-3">
            <p className="text-sm">Rough budget for the house?</p>
            <input
              type="range"
              min={2000000}
              max={30000000}
              step={500000}
              value={state.budgetMax ?? 8000000}
              onChange={(e) =>
                dispatch({
                  type: 'SET_BUDGET_EXPLORING',
                  exploring: true,
                  max: Number(e.target.value),
                })
              }
              className="w-full"
              style={{
                background: `linear-gradient(to right, var(--color-accent) 0%, var(--color-accent) ${(((state.budgetMax ?? 8000000) - 2000000) / (30000000 - 2000000)) * 100}%, var(--color-border) ${(((state.budgetMax ?? 8000000) - 2000000) / (30000000 - 2000000)) * 100}%, var(--color-border) 100%)`,
              }}
            />
            <div className="flex justify-between text-xs text-[var(--color-text-muted)]">
              <span>₹20L</span><span>₹3Cr</span>
            </div>
            <p className="font-mono text-center text-lg text-[var(--color-accent)]">{formatINR(state.budgetMax ?? 8000000)}</p>
            <p className="text-xs text-[var(--color-text-muted)] text-center">
              Rough budget · we'll assume ~20% down payment
            </p>
            <button type="button" onClick={goNext} className="px-4 py-2 rounded-[10px] bg-[var(--color-accent)] text-white text-sm">
              Continue
            </button>
          </div>
        );
      default:
        return null;
    }
  };

  const questionText: Record<StepId, string> = {
    property_value: "What's the total price of the property?",
    down_payment: 'How much are you putting in as down payment?',
    property_status: 'Is the property ready to move in, or still under construction?',
    possession: 'When is possession expected?',
    tranches: "Enter your builder's payment plan stages",
    property_use: 'Will you be living in this house, or renting it out?',
    rental_income: 'What monthly rent do you expect to earn?',
    bank: "Which bank are you considering? We'll use their approximate rate.",
    tenure: 'How many years do you want to repay the loan? (Loan repayment tenure)',
    loan_amount: 'What loan amount do you want to explore?',
    income: "What's your monthly take-home salary? (what lands in your account each month, after taxes)",
    expenses:
      "What are your total monthly expenses? — rent, groceries, existing EMIs, school fees, utilities. Leave blank if zero.",
    rent_intent: 'Will you stop paying rent after buying this home?',
    rent_amount: 'How much rent are you currently paying each month?',
    savings:
      "Any monthly savings you want to protect? — SIPs, RD, etc. We won't use this for your EMI budget. Skip if none.",
    lump_sum: 'Do you expect any yearly lump sum you could put into the loan?',
    lump_sum_amount: 'How much yearly extra payment?',
    property_known: 'Do you have a specific property in mind?',
    property_details: 'Tell us about the property',
    budget: "What's your rough budget for the house?",
  };

  return (
    <div className="relative flex flex-col min-h-[60vh]">
      <StickySummaryStrip />
      <div className="flex-1 overflow-y-auto px-4 py-6 max-w-2xl mx-auto w-full">
        <AnimatePresence mode="popLayout">
          <ChatBubble key={`q-${currentStep}`} role="app">
            {questionText[currentStep]}
          </ChatBubble>
        </AnimatePresence>
        <div className="mt-2 mb-6">{renderInput()}</div>
      </div>
    </div>
  );
}
