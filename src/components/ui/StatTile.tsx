'use client';

import { useEffect, useState } from 'react';

export type StatDotTone = 'violet' | 'amber' | 'green' | 'accent' | 'rose';

export interface StatTileProps {
  label: string;
  value: number | null;
  suffix?: string;
  subLabel?: string;
  dotTone?: StatDotTone;
  className?: string;
}

const DOT_COLORS: Record<StatDotTone, string> = {
  accent: 'var(--c1)',
  violet: 'var(--c2)',
  green: 'var(--c3)',
  amber: 'var(--c4)',
  rose: 'var(--c5)',
};

export const StatTile = ({
  label,
  value,
  suffix = '',
  subLabel,
  dotTone = 'accent',
  className = '',
}: StatTileProps) => {
  const [displayValue, setDisplayValue] = useState<number>(value ?? 0);

  useEffect(() => {
    if (value === null) return;

    let frameId = 0;
    let startTime: number | null = null;
    const duration = 900;

    const step = (ts: number) => {
      if (startTime === null) startTime = ts;
      const progress = Math.min((ts - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(value * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [value]);

  return (
    <div
      className={`sf-lift flex-1 min-w-[190px] rounded-[22px] border-0 bg-[var(--fl)] hover:bg-[var(--hv)] px-[26px] py-[24px] sm:px-[30px] sm:py-[28px] ${className}`}
    >
      <span
        aria-hidden="true"
        className="mb-[18px] block h-[11px] w-[11px] rounded-full"
        style={{ backgroundColor: DOT_COLORS[dotTone] }}
      />
      <span className="block text-[13.5px] text-[var(--mu)]">{label}</span>
      <div className="mt-1 flex items-baseline gap-1.5">
        <strong className="font-display sf-tabular text-[34px] sm:text-[42px] font-bold leading-[1.15] tracking-[-0.03em] text-[var(--ink)]">
          {value !== null ? `${displayValue}${suffix}` : '—'}
        </strong>
        {subLabel && value !== null && (
          <span className="text-[15px] font-medium text-[var(--mu)]">
            {subLabel}
          </span>
        )}
      </div>
    </div>
  );
};