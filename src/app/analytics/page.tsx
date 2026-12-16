'use client';

import { useEffect, useState } from 'react';
import { SidebarLayout } from '@/components/layout/SidebarLayout';
import { AnalyticsDashboard } from '@/components/dashboard/AnalyticsDashboard';
import { CodeEvaluationResult } from '@/types/interview';

export default function AnalyticsPage() {
  const [latestEval, setLatestEval] = useState<CodeEvaluationResult | null>(
    null
  );

  useEffect(() => {
    try {
      const saved = localStorage.getItem('skillforge_last_eval');
      if (saved) {
        setLatestEval(JSON.parse(saved) as CodeEvaluationResult);
      }
    } catch {
      // Ignore malformed cache
    }
  }, []);

  return (
    <SidebarLayout>
      <div className="sf-stagger">
        <AnalyticsDashboard latestEvaluation={latestEval} />
      </div>
    </SidebarLayout>
  );
}