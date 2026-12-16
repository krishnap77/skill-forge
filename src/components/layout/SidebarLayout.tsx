'use client';

import React from 'react';
import { AppShell } from '@/components/layout/AppShell';

export const SidebarLayout = ({ children }: { children: React.ReactNode }) => {
  return <AppShell>{children}</AppShell>;
};