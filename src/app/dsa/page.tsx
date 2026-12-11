'use client';

import { DSAArena } from '@/components/interview/DSAArena';

export default function DSAPage() {
  return (
    <DSAArena
      onEvaluationComplete={(res) => {
        localStorage.setItem('skillforge_last_eval', JSON.stringify(res));
      }}
    />
  );
}