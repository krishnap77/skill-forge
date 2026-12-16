import React from 'react';

export interface WaveformProps {
  variant?: 'hero' | 'live';
  active?: boolean;
  className?: string;
}

const HERO_BAR_COUNT = 24;

export const Waveform = ({
  variant = 'live',
  active = true,
  className = '',
}: WaveformProps) => {
  if (variant === 'hero') {
    return (
      <div
        aria-hidden="true"
        className={`flex h-[150px] w-full items-center justify-center gap-[7px] ${className}`}
      >
        {Array.from({ length: HERO_BAR_COUNT }, (_, idx) => {
          const heightPx = Math.round(22 + Math.abs(Math.sin(idx * 1.25)) * 100);
          const colorVar =
            idx % 3 === 0 ? 'var(--c1)' : idx % 3 === 1 ? 'var(--c2)' : 'var(--c3)';

          return (
            <span
              key={idx}
              className="sf-hero-wave-bar block w-[7px] rounded-[4px]"
              style={{
                height: `${heightPx}px`,
                backgroundColor: colorVar,
                animationDelay: `${idx * -0.09}s`,
              }}
            />
          );
        })}
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`mt-3.5 flex h-[22px] items-center justify-center gap-1 transition-opacity duration-200 ${
        active ? 'opacity-100' : 'opacity-30'
      } ${className}`}
    >
      {[0, 0.12, 0.24, 0.36, 0.48].map((delay, idx) => (
        <span
          key={idx}
          className={`block w-[4px] rounded-[2px] bg-[var(--ac)] ${
            active ? 'sf-live-wave-bar' : 'h-[6px]'
          }`}
          style={active ? { animationDelay: `${delay}s` } : undefined}
        />
      ))}
    </div>
  );
};