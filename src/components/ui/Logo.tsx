interface LogoProps {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}

export const Logo = ({
  size = 32,
  showWordmark = true,
  className = '',
}: LogoProps) => {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="9" style={{ fill: 'var(--ac)' }} />
        <g
          transform="translate(0 0.9)"
          fill="none"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ stroke: 'var(--bg)' }}
        >
          <path d="M22.5 10.3C22 8.2 19.7 7 16 7 12.4 7 10 8.4 10 10.9 10 13.4 12.3 14.3 16 15.1" />
          <path
            d="M16 15.1C19.7 15.9 22 16.8 22 19.3 22 21.8 19.6 23.2 16 23.2 12.3 23.2 10 22 9.5 19.9"
            opacity="0.55"
          />
        </g>
      </svg>

      {showWordmark && (
        <span className="font-display text-[17px] font-bold tracking-[-0.02em] text-[var(--ink)]">
          Skill
          <span style={{ color: 'var(--ac)' }}>-</span>
          Forge
        </span>
      )}
    </span>
  );
};