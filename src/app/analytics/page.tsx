'use client';

import { useState } from 'react';
import { AnalyticsDashboard } from '@/components/dashboard/AnalyticsDashboard';
import { CodeEvaluationResult } from '@/types/interview';

export default function AnalyticsPage() {
  const [latestEval] = useState<CodeEvaluationResult | null>(() => {
    if (typeof window === 'undefined') return null;
    const saved = localStorage.getItem('skillforge_last_eval');
    return saved ? (JSON.parse(saved) as CodeEvaluationResult) : null;
  });

  return <AnalyticsDashboard latestEvaluation={latestEval} />;
}