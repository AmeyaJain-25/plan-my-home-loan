import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { saveReport } from '../../lib/reportService';
import type { AppState } from '../../context/AppContext';

type Step = 'idle' | 'generating' | 'done' | 'error';

interface ShareReportModalProps {
  open: boolean;
  state: AppState;
  onClose: () => void;
}

export default function ShareReportModal({ open, state, onClose }: ShareReportModalProps) {
  const [step, setStep] = useState<Step>('idle');
  const [reportUrl, setReportUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const generate = async () => {
    setStep('generating');
    try {
      const id = await saveReport(state);
      const url = `${window.location.origin}/report/${id}`;
      setReportUrl(url);
      setStep('done');
      // Auto-copy so the user has it even if they miss the manual copy
      try { await navigator.clipboard.writeText(url); setCopied(true); } catch { /* clipboard may not be available */ }
    } catch {
      setStep('error');
    }
  };

  const copy = async () => {
    await navigator.clipboard.writeText(reportUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClose = () => {
    setStep('idle');
    setReportUrl('');
    setCopied(false);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
        >
          <motion.div
            className="bg-[var(--color-surface)] rounded-2xl p-6 max-w-md w-full shadow-[var(--shadow-raised)]"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-medium text-[var(--color-text-primary)]">Share your loan plan</h3>
                <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">
                  Generate a read-only report link. Anyone with it can view your plan.
                </p>
              </div>
              <button type="button" onClick={handleClose} className="text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)] text-xl ml-3">
                ×
              </button>
            </div>

            {step === 'idle' && (
              <div className="space-y-4">
                <ul className="text-sm text-[var(--color-text-secondary)] space-y-1">
                  <li>✓ All your inputs and results are included</li>
                  <li>✓ Amortization table, charts, prepayments</li>
                  <li>✓ Read-only — recipients can&apos;t change anything</li>
                  <li>✓ No login required to view</li>
                </ul>
                <button
                  type="button"
                  onClick={generate}
                  className="w-full px-4 py-3 rounded-[10px] bg-[var(--color-accent)] text-white text-sm font-medium"
                >
                  Generate shareable link →
                </button>
              </div>
            )}

            {step === 'generating' && (
              <div className="py-8 text-center space-y-3">
                <div className="w-8 h-8 border-2 border-[var(--color-accent)] border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-sm text-[var(--color-text-secondary)]">Saving your plan…</p>
              </div>
            )}

            {step === 'done' && (
              <div className="space-y-4">
                <div className="p-3 rounded-xl bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/40 text-sm text-[var(--color-text-primary)]">
                  <p className="font-medium mb-0.5">Save this link — you won't get it again</p>
                  <p className="text-[var(--color-text-secondary)] text-xs">
                    Once you close this, the link is gone. Copy it now and save it somewhere safe.
                  </p>
                </div>
                <div className="flex gap-2">
                  <input
                    readOnly
                    value={reportUrl}
                    className="flex-1 px-3 py-2 rounded-[10px] bg-[var(--color-surface-raised)] text-sm font-mono text-[var(--color-text-secondary)] outline-none truncate"
                  />
                  <button
                    type="button"
                    onClick={copy}
                    className={`px-4 py-2 rounded-[10px] text-sm font-medium shrink-0 transition-colors ${
                      copied
                        ? 'bg-[var(--color-success)] text-white'
                        : 'bg-[var(--color-accent-light)] text-[var(--color-accent-text)]'
                    }`}
                  >
                    {copied ? 'Copied!' : 'Copy'}
                  </button>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => window.open(reportUrl, '_blank')}
                    className="flex-1 px-4 py-2 rounded-[10px] border border-[var(--color-accent)] text-[var(--color-accent)] text-sm font-medium hover:bg-[var(--color-accent-light)] transition-colors"
                  >
                    Open report
                  </button>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="flex-1 px-4 py-2 rounded-[10px] bg-[var(--color-surface-raised)] text-[var(--color-text-secondary)] text-sm"
                  >
                    Done
                  </button>
                </div>
                <p className="text-xs text-[var(--color-text-muted)]">
                  Anyone with this link can view the report. It never expires.
                </p>
              </div>
            )}

            {step === 'error' && (
              <div className="space-y-4">
                <p className="text-sm text-[var(--color-danger)]">
                  Something went wrong. Check your internet connection and try again.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setStep('idle')}
                    className="flex-1 px-4 py-2 rounded-[10px] bg-[var(--color-accent)] text-white text-sm font-medium"
                  >
                    Try again
                  </button>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="flex-1 px-4 py-2 rounded-[10px] bg-[var(--color-surface-raised)] text-[var(--color-text-secondary)] text-sm"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
