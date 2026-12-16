'use client';

import { SidebarLayout } from '@/components/layout/SidebarLayout';
import { DSAArena } from '@/components/interview/DSAArena';
import { CodeEvaluationResult } from '@/types/interview';

export default function DSAPage() {
  const handleEvaluationComplete = (res: CodeEvaluationResult) => {
    try {
      localStorage.setItem('skillforge_last_eval', JSON.stringify(res));
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <SidebarLayout>
      <div className="sf-stagger">
        <DSAArena onEvaluationComplete={handleEvaluationComplete} />
      </div>
    </SidebarLayout>
  );
}