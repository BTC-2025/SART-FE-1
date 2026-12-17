'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import SubNavbar from '@/components/SubNavbar';
import NewVehicleDetailView from '@/components/tabs/store/NewVehicleDetailView';

export default function NewVehicleDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = Array.isArray(params?.slug) ? params.slug[0] : params?.slug || '';

  return (
    <div className="web-app-layout">
      <Navbar />
      <SubNavbar />
      <main className="web-main-content">
        <NewVehicleDetailView slug={slug} />
      </main>
    </div>
  );
}
