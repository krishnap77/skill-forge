import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { SidebarLayout } from '@/components/layout/SidebarLayout';
import { Toaster } from 'react-hot-toast';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Skill-Forge | AI Technical Interview & DSA Workspace',
  description:
    'AI-powered technical interview studio, 210+ problem DSA arena, and ATS resume profiler.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-slate-950 text-slate-100 antialiased`}>
        <SidebarLayout>{children}</SidebarLayout>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#0f172a',
              color: '#f8fafc',
              border: '1px solid #334155',
              fontSize: '12px',
            },
          }}
        />
      </body>
    </html>
  );
}