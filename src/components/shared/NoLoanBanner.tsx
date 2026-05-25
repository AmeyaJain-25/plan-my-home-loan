import { useApp } from '../../context/AppContext';

interface NoLoanBannerProps {
  message?: string;
}

export default function NoLoanBanner({
  message = 'Enter your loan details in the EMI Calculator tab to get started.',
}: NoLoanBannerProps) {
  const { dispatch } = useApp();

  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      <div className="w-14 h-14 rounded-2xl bg-[var(--color-accent-light)] flex items-center justify-center text-2xl mb-4">
        🏠
      </div>
      <h3 className="text-base font-medium text-[var(--color-text-primary)] mb-2">
        No loan details yet
      </h3>
      <p className="text-sm text-[var(--color-text-secondary)] max-w-xs mb-6">
        {message}
      </p>
      <button
        type="button"
        onClick={() => dispatch({ type: 'SET_ACTIVE_TAB', tab: 'emi' })}
        className="px-5 py-2.5 rounded-[10px] bg-[var(--color-accent)] text-white text-sm font-medium"
      >
        Go to EMI Calculator →
      </button>
    </div>
  );
}
