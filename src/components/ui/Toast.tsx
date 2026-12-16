'use client';

import React from 'react';

export interface ToastProps {
  message: string | null;
  visible: boolean;
  tone?: 'default' | 'error';
}

export const Toast = ({ message, visible, tone = 'default' }: ToastProps) => {
  const toneClasses =
    tone === 'error'
      ? 'bg-[var(--er)] text-[var(--bg)]'
      : 'bg-[var(--ink)] text-[var(--bg)]';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed left-1/2 bottom-7 z-50 max-w-[calc(100vw-40px)] -translate-x-1/2 rounded-[12px] px-[22px] py-[13px] text-center text-[14px] font-semibold transition-all duration-200 pointer-events-none ${toneClasses} ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
      }`}
    >
      {message ?? ''}
    </div>
  );
};