'use client';

import React from 'react';

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'secondary',
      size = 'md',
      className = '',
      children,
      disabled,
      type = 'button',
      ...props
    },
    ref
  ) => {
    const sizeClasses = {
      sm: 'px-3.5 py-2 text-[13px] min-h-[36px]',
      md: 'px-[18px] py-2.5 text-[14px] min-h-[42px]',
      lg: 'px-6 py-3 text-[15px] min-h-[46px]',
    }[size];

    const variantClasses = {
      primary:
        'bg-[var(--ac)] text-[var(--bg)] hover:brightness-110 disabled:opacity-45',
      secondary:
        'bg-[var(--fl)] text-[var(--ink)] hover:bg-[var(--hv)] disabled:opacity-45',
      danger:
        'bg-[var(--ers)] text-[var(--er)] hover:brightness-110 disabled:opacity-45',
      ghost:
        'bg-transparent text-[var(--mu)] hover:bg-[var(--hv)] hover:text-[var(--ink)] disabled:opacity-45',
    }[variant];

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled}
        className={`sf-btn inline-flex items-center justify-center gap-2 rounded-[10px] border-0 font-semibold whitespace-nowrap cursor-pointer disabled:cursor-not-allowed ${sizeClasses} ${variantClasses} ${className}`}
        {...props}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';