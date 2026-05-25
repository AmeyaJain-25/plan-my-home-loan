import { motion, AnimatePresence } from 'framer-motion';

type Variant = 'onboarding' | 'plan';

interface StartOverModalProps {
  open: boolean;
  variant: Variant;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function StartOverModal({
  open,
  variant,
  onCancel,
  onConfirm,
}: StartOverModalProps) {
  const isOnboarding = variant === 'onboarding';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onCancel}
        >
          <motion.div
            className="bg-[var(--color-surface)] rounded-2xl p-6 max-w-md w-full shadow-[var(--shadow-raised)]"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-medium text-[var(--color-text-primary)] mb-2">
              {isOnboarding ? 'Go back to home?' : 'Clear all inputs?'}
            </h3>
            <p className="text-sm text-[var(--color-text-secondary)] mb-6">
              {isOnboarding
                ? "You'll lose your current calculations and go back to the mode selector."
                : "This will clear all your numbers and calculations. You'll stay on this tab and can start fresh."}
            </p>
            <motion.div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2 rounded-[10px] text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-raised)]"
              >
                {isOnboarding ? 'Stay here' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className="px-4 py-2 rounded-[10px] text-sm bg-[var(--color-accent)] text-white"
              >
                {isOnboarding ? 'Yes, go home' : 'Yes, clear inputs'}
              </button>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
