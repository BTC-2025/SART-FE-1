'use client';

import React from 'react';
import { useSartStore } from '@/store/useSartStore';
import SupportPage from '@/app/home/support/page';

export default function SupportTab() {
  const activeTab = useSartStore((s) => s.activeTab);
  if (activeTab !== 'support') return null;

  return <SupportPage />;
}
