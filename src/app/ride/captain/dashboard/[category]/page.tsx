'use client';

import React, { use } from 'react';
import CaptainHubView from '@/components/captain/CaptainHubView';

export default function CaptainCategoryDashboardPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const resolved = use(params);
  const raw = String(resolved?.category || 'bike').toLowerCase();
  const category = (['bike', 'auto', 'car'].includes(raw) ? raw : 'bike') as
    | 'bike'
    | 'auto'
    | 'car';

  return <CaptainHubView initialCategory={category} />;
}

