'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Logo } from '@/components/ui/Logo';
import { NAV_ITEMS, NavMenu } from '@/components/layout/NavMenu';

export interface TopBarProps {
  pathname: string;
  userName: string;
  targetRole: string;
  proctoringStatusText?: string;
  proctoringAlert?: boolean;
  skin: 'dark' | 'light';
  onToggleSkin: () => void;
  onLogout: () => void;
}

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export const TopBar = ({
  pathname,
  userName,
  targetRole,
  skin,
  onToggleSkin,
  onLogout,
}: TopBarProps) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const burgerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const activeNav = NAV_ITEMS.find((i) => i.href === pathname) || NAV_ITEMS[0];
  const initials = getInitials(userName);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        menuOpen &&
        menuRef.current &&
        !menuRef.current.contains(target) &&
        burgerRef.current &&
        !burgerRef.current.contains(target)
      ) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && menuOpen) {
        setMenuOpen(false);
        burgerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-30 bg-[var(--bg)]">
      <div className="sf-container relative flex h-[68px] items-center gap-3.5">
        <button
          ref={burgerRef}
          type="button"
          aria-label="Menu"
          aria-expanded={menuOpen}
          aria-controls="sf-nav-menu"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="sf-btn grid h-[42px] w-[42px] shrink-0 cursor-pointer content-center justify-items-center rounded-[12px] border-0 bg-[var(--fl)] text-[var(--ink)] hover:bg-[var(--hv)]"
        >
          <span
            className={`my-[2.5px] block h-[2px] w-[18px] rounded-[1px] bg-current transition-transform duration-200 ${
              menuOpen ? 'translate-y-[7px] rotate-45' : ''
            }`}
          />
          <span
            className={`my-[2.5px] block h-[2px] w-[18px] rounded-[1px] bg-current transition-opacity duration-200 ${
              menuOpen ? 'opacity-0' : 'opacity-100'
            }`}
          />
          <span
            className={`my-[2.5px] block h-[2px] w-[18px] rounded-[1px] bg-current transition-transform duration-200 ${
              menuOpen ? '-translate-y-[7px] -rotate-45' : ''
            }`}
          />
        </button>

        <Link
          href="/"
          className="inline-flex items-center rounded-[10px] py-1 no-underline"
        >
          <Logo size={32} />
        </Link>

        <span className="ml-0.5 hidden items-center gap-1.5 text-[14px] text-[var(--mu)] sm:inline-flex">
          <span aria-hidden="true">/</span>
          <strong className="font-semibold text-[var(--ink)]">
            {activeNav.label}
          </strong>
        </span>

        <div className="ml-auto flex items-center gap-3">
          <Link
            href="/profile"
            aria-label={`Profile for ${userName}`}
            title={userName}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--acs)] font-display text-[13px] font-bold text-[var(--ac)] no-underline transition hover:brightness-110"
          >
            {initials}
          </Link>
        </div>

        <NavMenu
          open={menuOpen}
          pathname={pathname}
          userName={userName}
          targetRole={targetRole}
          skin={skin}
          onToggleSkin={onToggleSkin}
          onLogout={() => {
            setMenuOpen(false);
            onLogout();
          }}
          onClose={() => setMenuOpen(false)}
          menuRef={menuRef}
        />
      </div>
    </header>
  );
};