import { useState } from 'react';
import { BANK_RATES, BANK_DISCLAIMER } from '../../lib/bankRates';

interface BankSelectorProps {
  selectedBank: string | null;
  rate: number | null;
  onSelectBank: (name: string, rate: number | null) => void;
  onRateChange: (rate: number) => void;
  onClear: () => void;
  compact?: boolean;
}

export default function BankSelector({
  selectedBank,
  rate,
  onSelectBank,
  onRateChange,
  onClear,
  compact = false,
}: BankSelectorProps) {
  const [open, setOpen] = useState(!selectedBank);
  const [search, setSearch] = useState('');

  const filtered = search
    ? BANK_RATES.filter((b) => b.name.toLowerCase().includes(search.toLowerCase()))
    : BANK_RATES;

  const isManual = selectedBank === 'Other / Enter manually';

  return (
    <div className="space-y-3">
      {/* Label */}
      <label className="block text-xs text-[var(--color-text-secondary)]">
        Bank &amp; interest rate
      </label>

      {/* Collapsed — bank already selected */}
      {selectedBank && !open && (
        <div className="flex items-center justify-between px-3 py-2 rounded-[10px] bg-[var(--color-accent-light)] border border-[var(--color-accent)]">
          <span className="text-sm text-[var(--color-accent-text)] font-medium">{selectedBank}</span>
          <button
            type="button"
            onClick={() => { onClear(); setOpen(true); setSearch(''); }}
            className="text-xs text-[var(--color-accent)] hover:underline ml-3 shrink-0"
          >
            Change
          </button>
        </div>
      )}

      {/* Open — show bank list */}
      {(!selectedBank || open) && (
        <div className="rounded-xl border border-[var(--color-border)] overflow-hidden">
          {!compact && (
            <div className="p-2 border-b border-[var(--color-border)]">
              <input
                type="text"
                placeholder="Search banks..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full px-3 py-2 rounded-[8px] bg-[var(--color-surface-raised)] text-sm outline-none focus:bg-white focus:shadow-[var(--shadow-input-focus)]"
              />
            </div>
          )}
          <div className="flex flex-wrap gap-2 p-3 max-h-[160px] overflow-y-auto">
            {filtered.map((bank) => (
              <button
                key={bank.name}
                type="button"
                onClick={() => {
                  onSelectBank(bank.name, bank.rate);
                  setOpen(false);
                  setSearch('');
                }}
                className={`px-3 py-1.5 rounded-xl text-sm transition-colors ${
                  selectedBank === bank.name
                    ? 'bg-[var(--color-accent-light)] text-[var(--color-accent-text)] border border-[var(--color-accent)]'
                    : 'bg-[var(--color-surface-raised)] text-[var(--color-text-secondary)] hover:border-[var(--color-border)] border border-transparent'
                }`}
              >
                {bank.name}
                {bank.rate != null && (
                  <span className="ml-1 opacity-70">{bank.rate}%</span>
                )}
              </button>
            ))}
          </div>
          {selectedBank && open && (
            <div className="px-3 pb-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      )}

      {/* Rate input — only shown when a bank is confirmed (list closed) */}
      {selectedBank && !open && (
        <div>
          <label className="block text-xs text-[var(--color-text-secondary)] mb-1">
            Interest rate (% per year)
          </label>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 bg-[var(--color-surface-raised)] rounded-[10px] px-3 py-2 focus-within:bg-white focus-within:shadow-[var(--shadow-input-focus)]">
              <input
                type="number"
                step="0.05"
                min="0"
                max="30"
                value={rate ?? ''}
                onChange={(e) => onRateChange(parseFloat(e.target.value) || 0)}
                placeholder={isManual ? 'e.g. 8.75' : ''}
                className="w-20 bg-transparent font-mono text-sm outline-none text-[var(--color-text-primary)]"
              />
              <span className="text-[var(--color-text-secondary)] font-mono text-sm">%</span>
            </div>
            {!isManual && rate != null && (
              <span className="text-xs text-[var(--color-text-muted)]">Auto-filled from {selectedBank} — confirm with your bank</span>
            )}
          </div>
          {isManual && (
            <p className="text-xs text-[var(--color-text-muted)] mt-1">
              Enter the rate your bank quoted you.
            </p>
          )}
          <p className="text-xs text-[var(--color-text-muted)] mt-1 italic">{BANK_DISCLAIMER}</p>
        </div>
      )}
    </div>
  );
}
