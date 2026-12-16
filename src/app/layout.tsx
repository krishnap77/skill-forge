import type { Metadata } from 'next';
import {
  Bricolage_Grotesque,
  Schibsted_Grotesk,
  JetBrains_Mono,
} from 'next/font/google';
import './globals.css';
import { SidebarLayout } from '@/components/layout/SidebarLayout';
import { Toaster } from 'react-hot-toast';

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-display',
  display: 'swap',
});

const schibsted = Schibsted_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Skill-Forge — Interview and DSA practice',
  description:
    'Mock technical interviews, 210+ DSA problems, and ATS resume analysis for engineering students.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-skin="dark"
      suppressHydrationWarning
      className={`${bricolage.variable} ${schibsted.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[var(--bg)] text-[var(--ink)] font-sans antialiased">
        <SidebarLayout>{children}</SidebarLayout>
        <Toaster
          position="bottom-center"
          toastOptions={{
            duration: 3000,
            ariaProps: {
              role: 'status',
              'aria-live': 'polite',
            },
            style: {
              background: 'var(--ink)',
              color: 'var(--bg)',
              border: 'none',
              borderRadius: '12px',
              fontSize: '14px',
              fontWeight: 600,
              padding: '13px 22px',
            },
          }}
        />
      </body>
    </html>
  );
}