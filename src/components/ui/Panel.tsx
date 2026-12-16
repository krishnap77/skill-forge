import React from 'react';

export interface PanelProps {
  children: React.ReactNode;
  tone?: 'default' | 'accent' | 'subtle' | 'code' | 'warning' | 'error';
  radius?: 'md' | 'lg' | 'xl' | 'hero';
  interactive?: boolean;
  className?: string;
}

export const Panel = ({
  children,
  tone = 'default',
  radius = 'lg',
  interactive = false,
  className = '',
}: PanelProps) => {
  const toneClasses = {
    default: 'bg-[var(--fl)]',
    accent: 'bg-[var(--acs)]',
    subtle: 'bg-[var(--sb)]',
    code: 'bg-[var(--cd)]',
    warning: 'bg-[var(--wns)]',
    error: 'bg-[var(--ers)]',
  }[tone];

  const radiusClasses = {
    md: 'rounded-[16px]',
    lg: 'rounded-[20px]',
    xl: 'rounded-[26px]',
    hero: 'rounded-[30px]',
  }[radius];

  const interactiveClasses = interactive
    ? 'sf-lift hover:bg-[var(--hv)]'
    : '';

  return (
    <div
      className={`border-0 ${toneClasses} ${radiusClasses} ${interactiveClasses} ${className}`}
    >
      {children}
    </div>
  );
};