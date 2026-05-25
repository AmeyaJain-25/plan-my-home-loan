import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../context/AppContext';
import type { AppMode } from '../types';
import OnboardingChat from '../components/onboarding/OnboardingChat';
import StartOverModal from '../components/shared/StartOverModal';
import Disclaimer from '../components/shared/Disclaimer';

const PAIN_CARDS = [
  {
    num: '01',
    title: 'Your bank gave you a rate. Your builder gave you a price. Nobody told you the total.',
    body: "₹80L at 8.75% for 20 years sounds simple. But that's actually ₹1.57Cr you'll pay back. And most people find out only after they sign.",
  },
  {
    num: '02',
    title: '₹50,000/month EMI sounds fine — until your salary changes.',
    body: "Banks approve up to 40% of your take-home. But comfortable and approved are different numbers. Most people are stretching without knowing it.",
  },
  {
    num: '03',
    title: 'A 5-year shorter tenure saves more than you think.',
    body: "On a ₹70L loan at 8.5%, choosing 20 years over 25 saves ₹14L in interest. That's a car. Most calculators don't show you this.",
  },
];

const MODE_CARDS = [
  {
    mode: 'EMI_MODE' as AppMode,
    icon: '🏠',
    title: "I've found a house — now show me the real numbers",
    pain: 'The builder gave you a price. The bank gave you a rate. But what does that actually cost you — month by month, for the next 20 years?',
    gets: 'Your exact EMI, total interest, a month-by-month breakdown, and what happens if you pay extra.',
    needs: 'House price · Bank rate · Tenure',
  },
  {
    mode: 'PLANNER_MODE' as AppMode,
    icon: '🧮',
    title: "I know my salary — what can I afford?",
    pain: "You have a number in your head. But is it what the bank will approve? And what size of house does it actually get you?",
    gets: 'Your real EMI budget, the max loan you can safely take, and a table showing your best deal across all tenures.',
    needs: 'Monthly take-home · Monthly expenses',
  },
  {
    mode: 'EXPLORER_MODE' as AppMode,
    icon: '📊',
    title: "I just want to play with numbers",
    pain: "How much does tenure really matter? What does a 0.5% rate cut save over 20 years? What if I pay ₹1L extra in year 3?",
    gets: 'A fully live simulator — change any number, see every impact instantly.',
    needs: 'Loan amount · Rate · Tenure',
  },
];

export default function Home() {
  const { state, dispatch } = useApp();
  const navigate = useNavigate();
  const [showLanding, setShowLanding] = useState(!state.chatStarted);
  const [modalOpen, setModalOpen] = useState(false);
  const [changeModeConfirm, setChangeModeConfirm] = useState(false);

  const startMode = (mode: AppMode) => {
    dispatch({ type: 'SET_MODE', mode });
    setShowLanding(false);
  };

  const handleLogoClick = () => {
    if (state.chatStarted && state.answersCount > 0) {
      setModalOpen(true);
    } else if (state.onboardingComplete) {
      setModalOpen(true);
    }
  };

  const resetAll = () => {
    dispatch({ type: 'RESET_ALL' });
    setShowLanding(true);
    setModalOpen(false);
    setChangeModeConfirm(false);
  };

  useEffect(() => {
    if (state.onboardingComplete) navigate('/plan');
  }, [state.onboardingComplete, navigate]);

  return (
    <div className="min-h-screen bg-[var(--color-bg)]">
      <header className="px-4 py-4 flex justify-between items-center max-w-4xl mx-auto">
        <button
          type="button"
          onClick={handleLogoClick}
          className="flex items-center gap-2"
        >
          <img src="/logo.svg" alt="PlanMyHomeLoan" className="w-8 h-8 rounded-lg" />
          <span className="font-brand text-xl text-[var(--color-text-primary)]">PlanMyHomeLoan</span>
        </button>
        {state.chatStarted && (
          <button
            type="button"
            onClick={() => {
              if (state.answersCount > 0) {
                setChangeModeConfirm(true);
              } else {
                dispatch({ type: 'RESET_ONBOARDING' });
                setShowLanding(true);
              }
            }}
            className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-accent)]"
          >
            Start over
          </button>
        )}
      </header>

      <AnimatePresence mode="wait">
        {showLanding && !state.mode ? (
          <motion.main
            key="landing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -12 }}
            className="max-w-4xl mx-auto px-4 pb-12"
          >
            <section className="py-12 text-center">
              <h1 className="text-4xl md:text-5xl mb-3 font-medium">The home loan math,<br />done right.</h1>
              <p className="text-lg text-[var(--color-text-secondary)] mb-8">
                Know your numbers. Before you talk to a bank.
              </p>
              <p className="text-lg text-[var(--color-text-secondary)] max-w-xl mx-auto leading-relaxed">
                You&apos;ve done the research. You know the rough numbers. But the real math —
                what you can actually afford, what you&apos;ll really pay in interest, whether
                that prepayment makes sense — that&apos;s what nobody tells you. This does.
              </p>
            </section>

            <section className="grid md:grid-cols-3 gap-4 mb-12">
              {PAIN_CARDS.map((card) => (
                <article
                  key={card.num}
                  className="p-6 rounded-2xl bg-[var(--color-surface)] shadow-[var(--shadow-card)]"
                >
                  <span className="text-[var(--color-accent)] font-mono text-sm">{card.num}</span>
                  <h2 className="text-sm font-medium mt-2 mb-3 leading-snug text-[var(--color-text-primary)]">{card.title}</h2>
                  <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">{card.body}</p>
                </article>
              ))}
            </section>

            <section className="mb-12">
              <ChatBubblePlaceholder />
              <p className="text-center font-bold text-3xl text-[var(--color-text-primary)] mb-4">
                Pick one to get started
              </p>
              <div className="grid md:grid-cols-3 gap-4">
                {MODE_CARDS.map((card) => (
                  <button
                    key={card.mode}
                    type="button"
                    onClick={() => startMode(card.mode)}
                    className="p-6 rounded-2xl bg-[var(--color-surface)] shadow-[var(--shadow-card)] text-left hover:shadow-[var(--shadow-raised)] transition-shadow border border-transparent hover:border-[var(--color-accent)] flex flex-col items-start"
                  >
                    <span className="text-2xl leading-none mb-3">{card.icon}</span>
                    <h3 className="font-medium text-[var(--color-text-primary)] mb-3">{card.title}</h3>
                    <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed mb-3">{card.pain}</p>
                    <p className="text-xs text-[var(--color-accent-text)] bg-[var(--color-accent-light)] px-2 py-1.5 rounded-lg leading-relaxed mb-3">
                      → {card.gets}
                    </p>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      You'll need: {card.needs}
                    </p>
                  </button>
                ))}
              </div>

              {/* Direct calculator escape */}
              <div className="mt-8 text-center">
                <button
                  type="button"
                  onClick={() => {
                    dispatch({ type: 'SET_MODE', mode: 'EMI_MODE' });
                    dispatch({ type: 'COMPLETE_ONBOARDING', defaultTab: 'emi' });
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[10px] border border-[var(--color-accent)] text-[var(--color-accent)] text-sm font-medium hover:bg-[var(--color-accent-light)] transition-colors"
                >
                  Skip to calculator →
                </button>
              </div>
            </section>

            <section className="grid md:grid-cols-3 gap-6 text-center text-xs text-[var(--color-text-muted)] mb-12">
              <div>
                <p className="font-medium">₹0 in data collected.</p>
                <p>Everything runs in your browser.</p>
              </div>
              <div>
                <p className="font-medium">No login required.</p>
                <p>Your numbers stay on your screen.</p>
              </div>
              <div>
                <p className="font-medium">Works on any device.</p>
                <p>Mobile, tablet, desktop — same experience.</p>
              </div>
            </section>

            <footer className="text-center text-sm text-[var(--color-text-secondary)] space-y-2">
              <p className="font-display">PlanMyHomeLoan</p>
              <p>Built for anyone buying a home in India.</p>
              <p>No bank. No bias. No data collected.</p>
              <Disclaimer />
            </footer>
          </motion.main>
        ) : (
          <motion.div key="chat" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            {changeModeConfirm ? (
              <div className="max-w-md mx-auto mt-8 p-6 bg-[var(--color-surface)] rounded-2xl shadow-[var(--shadow-card)]">
                <h3 className="font-medium mb-2">Switch to a different mode?</h3>
                <p className="text-sm text-[var(--color-text-secondary)] mb-4">
                  Your answers so far will be cleared.
                </p>
                <div className="flex gap-3 justify-end">
                  <button type="button" onClick={() => setChangeModeConfirm(false)} className="text-sm px-4 py-2">
                    Keep going
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      dispatch({ type: 'RESET_ONBOARDING' });
                      setShowLanding(true);
                      setChangeModeConfirm(false);
                    }}
                    className="text-sm px-4 py-2 bg-[var(--color-accent)] text-white rounded-[10px]"
                  >
                    Yes, change mode
                  </button>
                </div>
              </div>
            ) : (
              <OnboardingChat />
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <StartOverModal
        open={modalOpen}
        variant="onboarding"
        onCancel={() => setModalOpen(false)}
        onConfirm={resetAll}
      />
    </div>
  );
}

function ChatBubblePlaceholder() {
  return (
    <div className="flex justify-center mb-6 max-w-2xl mx-auto">
      <div className="px-4 py-3 rounded-[18px] bg-[var(--color-chat-app)] text-sm">
        💬 Which one sounds like you right now?
      </div>
    </div>
  );
}
