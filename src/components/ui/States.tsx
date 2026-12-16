'use client';

import React from 'react';
import { Button } from '@/components/ui/Button';

export const SkeletonBlock = ({ className = 'h-6 w-full' }: { className?: string }) => (
  <div
    aria-hidden="true"
    className={`sf-skeleton rounded-[14px] ${className}`}
  />
);

export const EmptyPanel = ({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) => (
  <div className="rounded-[20px] bg-[var(--fl)] px-7 py-9 text-center">
    <h3 className="font-display text-[17px] font-semibold text-[var(--ink)]">
      {title}
    </h3>
    <p className="mx-auto mt-1.5 max-w-md text-[14.5px] text-[var(--mu)]">
      {description}
    </p>
    {actionLabel && onAction && (
      <div className="mt-5">
        <Button variant="primary" onClick={onAction}>
          {actionLabel}
        </Button>
      </div>
    )}
  </div>
);

export const NoticePanel = ({
  tone = 'error',
  title,
  description,
  actionLabel,
  onAction,
}: {
  tone?: 'error' | 'warning';
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) => {
  const bg = tone === 'error' ? 'bg-[var(--ers)]' : 'bg-[var(--wns)]';
  const headingColor = tone === 'error' ? 'text-[var(--er)]' : 'text-[var(--wn)]';

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex flex-wrap items-center justify-between gap-4 rounded-[18px] px-6 py-5 ${bg}`}
    >
      <div className="space-y-1">
        <p className={`text-[14.5px] font-semibold ${headingColor}`}>{title}</p>
        <p className="text-[14px] text-[var(--ink)] opacity-90">{description}</p>
      </div>
      {actionLabel && onAction && (
        <Button variant="secondary" size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
};