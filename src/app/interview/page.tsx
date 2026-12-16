'use client';

import { SidebarLayout } from '@/components/layout/SidebarLayout';
import { InterviewRoom } from '@/components/interview/InterviewRoom';

export default function InterviewPage() {
  return (
    <SidebarLayout>
      <div className="sf-stagger">
        <InterviewRoom />
      </div>
    </SidebarLayout>
  );
}