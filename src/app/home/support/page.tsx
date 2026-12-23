'use client';

import React from 'react';
import Footer from '@/components/Footer';
import UserSupportPage from '@/components/support/UserSupportPage';

export default function HomeSupportRoute() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#f8fafc' }}>
      <div style={{ flex: 1 }}>
        <UserSupportPage />
      </div>
      <Footer />
    </div>
  );
}
