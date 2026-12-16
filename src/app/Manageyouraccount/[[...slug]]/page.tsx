'use client';

import React, { useEffect, useState } from 'react';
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

  return <ManageAccountView partnerDetails={userDetails} />;
}
