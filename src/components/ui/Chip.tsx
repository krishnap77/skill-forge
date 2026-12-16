'use client';

import React from 'react';

export interface ChipProps {
  children: React.ReactNode;
  tone?: 'default' | 'accent' | 'warning' | 'success' | 'error';
  pressed?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}

export const Chip = ({
  children,
  tone = 'default',
  pressed,
  onClick,
  disabled = false,
  className = '',
}: ChipProps) => {
  const isInteractive = typeof onClick === 'function';

  const resolvedTone =
    pressed === true
      ? 'bg-[var(--acs)] text-[var(--ac)] font-semibold'
      : {
          default: 'bg-[var(--fl)] text-[var(--ink)] font-medium',
          accent: 'bg-[var(--acs)] text-[var(--ac)] font-medium',
          warning: 'bg-[var(--wns)] text-[var(--wn)] font-medium',
          success: 'bg-[var(--gds)] text-[var(--gd)] font-medium',
          error: 'bg-[var(--ers)] text-[var(--er)] font-medium',
        }[tone];

  if (isInteractive) {
    return (
      <button
        type="button"
        aria-pressed={pressed}
        disabled={disabled}
        onClick={onClick}
        className={`sf-btn inline-flex items-center gap-1.5 rounded-full border-0 px-3.5 py-1.5 text-[13.5px] cursor-pointer hover:bg-[var(--hv)] disabled:cursor-not-allowed disabled:opacity-45 ${resolvedTone} ${className}`}
      >
        {children}
      </button>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border-0 px-3.5 py-1.5 text-[13.5px] ${resolvedTone} ${className}`}
    >
      {children}
    </span>
  );
};