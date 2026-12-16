'use client';

import Link from 'next/link';
import React from 'react';

export interface NavItemConfig {
  label: string;
  href: string;
  icon: 'home' | 'profile' | 'interview' | 'dsa' | 'analytics';
}

export const NAV_ITEMS: NavItemConfig[] = [
  { label: 'Home', href: '/', icon: 'home' },
  { label: 'Resume and profile', href: '/profile', icon: 'profile' },
  { label: 'Mock interview', href: '/interview', icon: 'interview' },
  { label: 'Coding practice', href: '/dsa', icon: 'dsa' },
  { label: 'Reports', href: '/analytics', icon: 'analytics' },
];

const NavIcon = ({ type }: { type: NavItemConfig['icon'] }) => {
  const commonProps = {
    viewBox: '0 0 24 24',
    'aria-hidden': true as const,
    className: 'h-[18px] w-[18px] shrink-0 stroke-current fill-none',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  switch (type) {
    case 'home':
      return (
        <svg {...commonProps}>
          <path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />
        </svg>
      );
    case 'profile':
      return (
        <svg {...commonProps}>
          <path d="M7 3h7l5 5v13H7z" />
          <path d="M14 3v5h5" />
        </svg>
      );
    case 'interview':
      return (
        <svg {...commonProps}>
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
        </svg>
      );
    case 'dsa':
      return (
        <svg {...commonProps}>
          <path d="M9 8l-5 4 5 4M15 8l5 4-5 4" />
        </svg>
      );
    case 'analytics':
      return (
        <svg {...commonProps}>
          <path d="M5 20V10M12 20V4M19 20v-7" />
        </svg>
      );
  }
};

export interface NavMenuProps {
  open: boolean;
  pathname: string;
  userName: string;
  targetRole: string;
  skin: 'dark' | 'light';
  onToggleSkin: () => void;
  onLogout: () => void;
  onClose: () => void;
  menuRef: React.RefObject<HTMLDivElement | null>;
}

export const NavMenu = ({
  open,
  pathname,
  userName,
  targetRole,
  skin,
  onToggleSkin,
  onLogout,
  onClose,
  menuRef,
}: NavMenuProps) => {
  return (
    <div
      id="sf-nav-menu"
      ref={menuRef}
      role="dialog"
      aria-label="Navigation menu"
      aria-hidden={!open}
      className={`absolute left-[clamp(12px,3.5vw,62px)] top-[calc(100%+4px)] z-40 w-[min(340px,calc(100vw-24px))] origin-top-left rounded-[20px] border-0 bg-[var(--fl)] p-2.5 transition-all duration-200 ${
        open
          ? 'sf-menu-open visible translate-y-0 scale-100 opacity-100'
          : 'invisible -translate-y-2 scale-[0.98] opacity-0 pointer-events-none'
      }`}
      style={{ boxShadow: 'var(--menu-shadow)' }}
    >
      <nav aria-label="Main" className="flex flex-col gap-0.5">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              tabIndex={open ? 0 : -1}
              aria-current={isActive ? 'page' : undefined}
              onClick={onClose}
              className={`flex items-center gap-3 rounded-[12px] px-3.5 py-[13px] text-[15.5px] transition-colors duration-150 ${
                isActive
                  ? 'bg-[var(--acs)] font-semibold text-[var(--ac)]'
                  : 'font-medium text-[var(--mu)] hover:bg-[var(--hv)] hover:text-[var(--ink)]'
              }`}
            >
              <NavIcon type={item.icon} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-2 px-3.5 pb-1.5 pt-3.5 text-[13px] text-[var(--mu)]">
        <strong className="block truncate text-[14px] font-semibold text-[var(--ink)]">
          {userName}
        </strong>
        <span className="block truncate">Target: {targetRole}</span>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            tabIndex={open ? 0 : -1}
            onClick={onToggleSkin}
            className="sf-btn rounded-[8px] border-0 bg-[var(--hv)] px-3.5 py-2 text-[13px] font-semibold text-[var(--ink)] hover:brightness-110 cursor-pointer"
          >
            {skin === 'light' ? 'Switch to dark' : 'Switch to light'}
          </button>

          <button
            type="button"
            tabIndex={open ? 0 : -1}
            onClick={onLogout}
            className="sf-btn rounded-[8px] border-0 bg-[var(--ers)] px-3.5 py-2 text-[13px] font-semibold text-[var(--er)] hover:brightness-110 cursor-pointer"
          >
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
};