import React from 'react';

export type MeterTone = 'accent' | 'violet' | 'green' | 'amber' | 'rose';

export interface MeterProps {
  label: string;
  value: number | null;
  tone?: MeterTone;
  className?: string;
}

const TONE_COLOR: Record<MeterTone, string> = {
  accent: 'var(--c1)',
  violet: 'var(--c2)',
  green: 'var(--c3)',
  amber: 'var(--c4)',
  rose: 'var(--c5)',
};

export const Meter = ({
  label,
  value,
  tone = 'accent',
  className = '',
}: MeterProps) => {
  const clamped =
    value !== null ? Math.min(100, Math.max(0, Math.round(value))) : null;

  return (
    <div className={`w-full ${className}`}>
      <div className="flex items-center justify-between text-[14.5px]">
        <span className="text-[var(--ink)]">{label}</span>
        <strong className="sf-tabular font-semibold text-[var(--ink)]">
          {clamped !== null ? `${clamped}%` : '—'}
        </strong>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={clamped ?? 0}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-2 h-[8px] w-full overflow-hidden rounded-[4px] bg-[var(--tr)]"
      >
        <div
          className="sf-meter-fill h-full rounded-[4px]"
          style={{
            width: `${clamped ?? 0}%`,
            backgroundColor: TONE_COLOR[tone],
          }}
        />
      </div>
    </div>
  );
};