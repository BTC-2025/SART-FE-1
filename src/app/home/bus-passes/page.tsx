'use client';

import React from 'react';
import UserBusPasses from '@/components/buspass/UserBusPasses';
import UserFastTagPasses from '@/components/fastag/UserFastTagPasses';

export default function HomeBusPassesPage() {
  return (
    <main className="min-h-screen bg-slate-50 py-4">
      <UserBusPasses />
      <UserFastTagPasses />
    </main>
  );
}
