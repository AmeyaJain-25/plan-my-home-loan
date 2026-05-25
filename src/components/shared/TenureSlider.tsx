const QUICK_PICKS = [5, 10, 15, 20, 25, 30];

interface TenureSliderProps {
  value: number;
  onChange: (years: number) => void;
  min?: number;
  max?: number;
}

export default function TenureSlider({
  value,
  onChange,
  min = 1,
  max = 30,
}: TenureSliderProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-sm text-[var(--color-text-secondary)]">Loan repayment period</span>
        <span className="font-mono text-lg text-[var(--color-accent)]">{value} {value === 1 ? 'year' : 'years'}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
        style={{
          background: `linear-gradient(to right, var(--color-accent) 0%, var(--color-accent) ${((value - min) / (max - min)) * 100}%, var(--color-border) ${((value - min) / (max - min)) * 100}%, var(--color-border) 100%)`,
        }}
      />
      <div className="flex flex-wrap gap-2">
        {QUICK_PICKS.filter((y) => y >= min && y <= max).map((y) => (
          <button
            key={y}
            type="button"
            onClick={() => onChange(y)}
            className={`px-3 py-1 rounded-xl text-sm ${
              value === y
                ? 'bg-[var(--color-accent-light)] text-[var(--color-accent-text)] border border-[var(--color-accent)]'
                : 'bg-[var(--color-surface-raised)] text-[var(--color-text-secondary)]'
            }`}
          >
            {y} yr
          </button>
        ))}
      </div>
    </div>
  );
}
