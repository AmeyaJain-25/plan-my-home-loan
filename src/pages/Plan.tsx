import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import EMICalculator from '../components/tabs/EMICalculator';
import PrepaymentSimulator from '../components/tabs/PrepaymentSimulator';
import WhatCanIAfford from '../components/tabs/WhatCanIAfford';
import StartOverModal from '../components/shared/StartOverModal';
import ShareReportModal from '../components/shared/ShareReportModal';
import Disclaimer from '../components/shared/Disclaimer';

const TABS = [
  { id: 'emi' as const, label: 'EMI Calculator' },
  { id: 'prepayment' as const, label: 'Prepayment Simulator' },
  { id: 'afford' as const, label: 'What Can I Afford?' },
];

export default function Plan() {
  const { state, dispatch } = useApp();
  const navigate = useNavigate();
  const [modalOpen, setModalOpen] = useState(false);
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    if (!state.onboardingComplete) {
      navigate('/');
    }
  }, [state.onboardingComplete, navigate]);

  if (!state.onboardingComplete) return null;

  return (
    <div className="min-h-screen bg-[var(--color-bg)]">
      <header className="sticky top-0 z-30 bg-[var(--color-surface)] border-b border-[var(--color-border)]">
        <div className="max-w-5xl mx-auto px-4 py-3 flex justify-between items-center">
          <button
            type="button"
            onClick={() => setLeaveModalOpen(true)}
            className="flex items-center gap-2"
          >
            <img src="/logo.svg" alt="PlanMyHomeLoan" className="w-7 h-7 rounded-lg" />
            <span className="font-brand text-lg">PlanMyHomeLoan</span>
          </button>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-accent)] border border-[var(--color-border)] rounded-[10px] px-3 py-1.5"
            >
              Start Over
            </button>
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[var(--color-accent)] text-white text-sm font-medium hover:opacity-90 transition-opacity"
            >
              Share plan ↗
            </button>
          </div>
        </div>
        <nav className="max-w-5xl mx-auto px-4 flex gap-1 overflow-x-auto pb-0">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => dispatch({ type: 'SET_ACTIVE_TAB', tab: tab.id })}
              className={`px-4 py-3 text-sm whitespace-nowrap border-b-2 transition-colors ${
                state.activeTab === tab.id
                  ? 'border-[var(--color-accent)] text-[var(--color-accent)] font-medium'
                  : 'border-transparent text-[var(--color-text-secondary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        {state.activeTab === 'emi' && <EMICalculator />}
        {state.activeTab === 'prepayment' && <PrepaymentSimulator />}
        {state.activeTab === 'afford' && <WhatCanIAfford />}
      </main>

      <Disclaimer />

      <ShareReportModal
        open={shareOpen}
        state={state}
        onClose={() => setShareOpen(false)}
      />

      {/* Start Over — clears inputs, stays on tab */}
      <StartOverModal
        open={modalOpen}
        variant="plan"
        onCancel={() => setModalOpen(false)}
        onConfirm={() => {
          dispatch({ type: 'RESET_DATA' });
          setModalOpen(false);
        }}
      />

      {/* Logo click — leaves the calculator and goes home */}
      <StartOverModal
        open={leaveModalOpen}
        variant="onboarding"
        onCancel={() => setLeaveModalOpen(false)}
        onConfirm={() => {
          dispatch({ type: 'RESET_ALL' });
          setLeaveModalOpen(false);
          navigate('/');
        }}
      />
    </div>
  );
}
