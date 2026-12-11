'use client';

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', className = '', children, disabled, ...props }, ref) => {
    const sizeClasses = {
      sm: 'min-h-[36px] px-3 py-1.5 text-xs',
      md: 'min-h-[40px] px-4 py-2 text-sm',
      lg: 'min-h-[44px] px-5 py-2.5 text-sm',
    }[size];

    const variantClasses = {
      primary:
        'bg-[#F97316] text-[#0B0B0D] font-medium hover:bg-[#FB923C] hover:shadow-ember active:translate-y-[1px] disabled:bg-[#26262D] disabled:text-[#6B6B76] disabled:shadow-none',
      secondary:
        'bg-[#121215] text-[#F4F4F5] border border-[#26262D] shadow-inset font-medium hover:bg-[#17171C] hover:border-[#6B6B76] active:translate-y-[1px] disabled:opacity-45',
      ghost:
        'bg-transparent text-[#A1A1AA] font-medium hover:bg-[#17171C] hover:text-[#F4F4F5] active:translate-y-[1px] disabled:opacity-40',
      danger:
        'bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/30 font-medium hover:bg-[#EF4444]/25 active:translate-y-[1px] disabled:opacity-40',
    }[variant];

    return (
      <button
        ref={ref}
        disabled={disabled}
        className={`inline-flex items-center justify-center gap-2 rounded-[8px] transition-all duration-150 ease-out forge-focus disabled:cursor-not-allowed ${sizeClasses} ${variantClasses} ${className}`}
        {...props}
      >
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';

export const Card = ({
  children,
  className = '',
  interactive = false,
  large = false,
}: {
  children: React.ReactNode;
  className?: string;
  interactive?: boolean;
  large?: boolean;
}) => {
  const prefersReducedMotion = useReducedMotion();

  if (interactive) {
    return (
      <motion.div
        whileHover={prefersReducedMotion ? undefined : { y: -2 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        className={`${
          large ? 'rounded-[16px]' : 'rounded-[12px]'
        } bg-[#121215] border border-[#1E1E24] hover:border-[#26262D] shadow-inset p-5 sm:p-6 transition-colors duration-150 ${className}`}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <div
      className={`${
        large ? 'rounded-[16px]' : 'rounded-[12px]'
      } bg-[#121215] border border-[#1E1E24] hover:border-[#26262D] shadow-inset p-5 sm:p-6 transition-colors duration-150 ${className}`}
    >
      {children}
    </div>
  );
};

export const Chip = ({
  children,
  tone = 'neutral',
  className = '',
}: {
  children: React.ReactNode;
  tone?: 'neutral' | 'ember' | 'success' | 'warning' | 'danger' | 'info';
  className?: string;
}) => {
  const toneStyles = {
    neutral: 'bg-[#17171C] text-[#A1A1AA] border border-[#26262D]',
    ember: 'bg-[#F97316]/12 text-[#F97316] border border-[#F97316]/25',
    success: 'bg-[#22C55E]/12 text-[#22C55E] border border-[#22C55E]/25',
    warning: 'bg-[#EAB308]/12 text-[#EAB308] border border-[#EAB308]/25',
    danger: 'bg-[#EF4444]/12 text-[#EF4444] border border-[#EF4444]/25',
    info: 'bg-[#38BDF8]/12 text-[#38BDF8] border border-[#38BDF8]/25',
  }[tone];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-xs font-medium leading-none ${toneStyles} ${className}`}
    >
      {children}
    </span>
  );
};

export const DifficultyTag = ({ difficulty }: { difficulty: 'Easy' | 'Medium' | 'Hard' }) => {
  const tone =
    difficulty === 'Easy' ? 'success' : difficulty === 'Medium' ? 'warning' : 'danger';
  return <Chip tone={tone}>{difficulty}</Chip>;
};

export const Skeleton = ({ className = 'h-6 w-full' }: { className?: string }) => (
  <div
    aria-hidden="true"
    className={`animate-pulse rounded-[8px] bg-[#17171C] border border-[#1E1E24] ${className}`}
  />
);

export const EmptyState = ({
  title,
  description,
  actionLabel,
  onAction,
  icon,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}) => (
  <div className="flex flex-col items-center justify-center rounded-[12px] border border-[#1E1E24] bg-[#121215] p-8 text-center shadow-inset">
    {icon && (
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#26262D] bg-[#17171C] text-[#A1A1AA]">
        {icon}
      </div>
    )}
    <h3 className="font-display text-base font-semibold text-[#F4F4F5]">{title}</h3>
    <p className="mt-1 max-w-md text-sm text-[#A1A1AA]">{description}</p>
    {actionLabel && onAction && (
      <div className="mt-5">
        <Button variant="primary" size="md" onClick={onAction}>
          {actionLabel}
        </Button>
      </div>
    )}
  </div>
);

export const ScoreRing = ({
  score,
  size = 112,
  label,
}: {
  score: number | null;
  size?: number;
  label?: string;
}) => {
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const validScore = score !== null && score >= 0 ? Math.min(100, Math.max(0, score)) : null;
  const offset = validScore !== null ? circumference - (validScore / 100) * circumference : circumference;

  const strokeColor =
    validScore === null
      ? '#26262D'
      : validScore >= 80
      ? '#22C55E'
      : validScore >= 60
      ? '#F97316'
      : '#EF4444';

  return (
    <div className="inline-flex flex-col items-center">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90 transform">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="#1E1E24"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-200 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-mono text-lg font-semibold text-[#F4F4F5] tabular-nums">
            {validScore !== null ? `${validScore}%` : 'N/A'}
          </span>
        </div>
      </div>
      {label && <span className="mt-2 text-xs text-[#A1A1AA]">{label}</span>}
    </div>
  );
};

export const ProgressBar = ({
  value,
  label,
  rightLabel,
}: {
  value: number | null;
  label?: string;
  rightLabel?: string;
}) => {
  const safeVal = value !== null ? Math.min(100, Math.max(0, value)) : 0;
  return (
    <div className="w-full space-y-1.5">
      {(label || rightLabel) && (
        <div className="flex items-center justify-between text-xs">
          {label && <span className="text-[#A1A1AA]">{label}</span>}
          <span className="font-mono text-[#F4F4F5] tabular-nums">
            {rightLabel ?? (value !== null ? `${safeVal}%` : 'N/A')}
          </span>
        </div>
      )}
      <div className="h-1.5 w-full overflow-hidden rounded-[6px] bg-[#1E1E24]">
        <div
          className="h-full rounded-[6px] bg-[#F97316] transition-all duration-200 ease-out"
          style={{ width: `${safeVal}%` }}
        />
      </div>
    </div>
  );
};