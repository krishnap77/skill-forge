import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        subtle: 'var(--sb)',
        panel: 'var(--fl)',
        'panel-hover': 'var(--hv)',
        track: 'var(--tr)',
        'code-bg': 'var(--cd)',
        ink: 'var(--ink)',
        muted: 'var(--mu)',
        accent: 'var(--ac)',
        'accent-soft': 'var(--acs)',
        violet: 'var(--c2)',
        green: 'var(--gd)',
        amber: 'var(--wn)',
        'amber-soft': 'var(--wns)',
        rose: 'var(--c5)',
        error: 'var(--er)',
      },
      fontFamily: {
        display: ['var(--font-display)', 'var(--font-sans)', 'system-ui', 'sans-serif'],
        sans: ['var(--font-sans)', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'Consolas', 'monospace'],
      },
      borderRadius: {
        btn: '10px',
        panel: '20px',
        'panel-lg': '26px',
        hero: '30px',
        pill: '9999px',
      },
      maxWidth: {
        shell: '1080px',
      },
    },
  },
  plugins: [],
};

export default config;