import { useEffect, useRef, useState } from 'react';
import { formatINR, parseIndianNumber } from '../../lib/formatters';
import { useDebounce } from '../../hooks/useDebounce';

interface CurrencyInputProps {
  label?: string;
  badge?: string;
  value: number | null;
  onChange: (value: number | null) => void;
  helperText?: string;
  placeholder?: string;
  className?: string;
  compact?: boolean;
}

export default function CurrencyInput({
  label,
  badge,
  value,
  onChange,
  helperText,
  placeholder = '0',
  className = '',
  compact = false,
}: CurrencyInputProps) {
  const [raw, setRaw] = useState(value != null ? String(value) : '');
  const debounced = useDebounce(raw, 150);
  const onChangeRef = useRef(onChange);
  const lastEmittedRef = useRef<number | null | undefined>(value);

  onChangeRef.current = onChange;

  useEffect(() => {
    if (value === lastEmittedRef.current) return;
    lastEmittedRef.current = value;
    setRaw(value != null ? String(value) : '');
  }, [value]);

  useEffect(() => {
    let next: number | null = null;
    if (debounced !== '') {
      const parsed = parseIndianNumber(debounced);
      if (parsed == null) return;
      next = parsed;
    }
    if (next === lastEmittedRef.current) return;
    lastEmittedRef.current = next;
    onChangeRef.current(next);
  }, [debounced]);

  return (
    <div className={className}>
      {(label || badge) && (
        <div className="flex items-center gap-1.5 mb-1">
          {label && (
            <label className="text-xs text-[var(--color-text-secondary)]">{label}</label>
          )}
          {badge && (
            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-[var(--color-accent)] text-white tracking-wide uppercase">
              {badge}
            </span>
          )}
        </div>
      )}
      <div
        className={`flex items-center gap-1 bg-[var(--color-surface-raised)] rounded-[10px] px-3 focus-within:bg-white focus-within:shadow-[var(--shadow-input-focus)] focus-within:border focus-within:border-[var(--color-border)] ${
          compact ? 'py-2' : 'py-3'
        }`}
      >
        <span className="text-[var(--color-text-secondary)] font-mono text-sm">₹</span>
        <input
          type="text"
          inputMode="numeric"
          className="flex-1 bg-transparent outline-none font-mono text-[var(--color-text-primary)] min-w-0"
          value={raw}
          onChange={(e) => setRaw(e.target.value.replace(/[^0-9]/g, ''))}
          placeholder={placeholder}
        />
      </div>
      {value != null && value > 0 && !compact && (
        <p className="text-xs text-[var(--color-text-muted)] mt-1 font-mono">
          {formatINR(value)}
        </p>
      )}
      {helperText && (
        <p className="text-xs text-[var(--color-text-muted)] mt-1">{helperText}</p>
      )}
    </div>
  );
}
