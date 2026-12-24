'use client';

import React from 'react';
import Navbar from '@/components/Navbar';
import SubNavbar from '@/components/SubNavbar';
import Footer from '@/components/Footer';
import TourBuilderView from '@/components/trains/TourBuilderView';

export default function FullTourPlannerPage() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#f8fafc' }}>
      <Navbar />
      <SubNavbar />
      <main style={{ flex: 1, paddingTop: '12px' }}>
        <TourBuilderView />
      </main>
      <Footer />
    </div>
  );
}
