'use client';

import React, { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import SubNavbar from '@/components/SubNavbar';
import ManageAccountView from '../../../components/ManageAccountView';

export default function ManageYourAccountPage() {
  const [userDetails, setUserDetails] = useState<any>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('sart_user_session');
      if (raw) setUserDetails(JSON.parse(raw));
    } catch {
      setUserDetails(null);
    }
  }, []);

  return (
    <div className="web-app-layout">
      <Navbar />
      <SubNavbar />
      <main className="web-main-content">
        <ManageAccountView partnerDetails={userDetails} />
      </main>
    </div>
  );
}
