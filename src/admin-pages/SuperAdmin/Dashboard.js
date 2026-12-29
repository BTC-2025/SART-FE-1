import React, { useState } from 'react';
import SuperAdminV2Sidebar from '../SuperAdminV2/SuperAdminV2Sidebar';
import SuperAdminV2Workspace from '../SuperAdminV2/SuperAdminV2Workspace';
import '../SuperAdminV2/SuperAdminV2.css';

const TAB_MAP = {
  overview: ['command-center', 'executive-dashboard'],
  admins: ['departments-hr', 'hire-admin'],
  users: ['users-businesses-b2b', 'all-customers'],
  orders: ['sales-orders-lifecycle', 'unified-orders'],
};

function readCurrentSuperAdmin() {
  try {
    const raw = localStorage.getItem('superadmin') || localStorage.getItem('user');
    return raw ? JSON.parse(raw) : { name: 'Super Admin', email: 'balajiravi@bnxmail.com', role: 'SUPER_ADMIN' };
  } catch {
    return { name: 'Super Admin', email: 'balajiravi@bnxmail.com', role: 'SUPER_ADMIN' };
  }
}

export default function SuperAdminDashboard({ initialTab = 'overview' }) {
  const initialPair = TAB_MAP[initialTab] || TAB_MAP.overview;
  const [activeMain, setActiveMain] = useState(initialPair[0]);
  const [activeSub, setActiveSub] = useState(initialPair[1]);
  const [user] = useState(readCurrentSuperAdmin);

  const handleSelect = (mainId, subId) => {
    setActiveMain(mainId);
    setActiveSub(subId);
  };

  return (
    <div className="sa2-shell flex w-full min-h-[calc(100vh-48px)] bg-[#f5f7fa]">
      <SuperAdminV2Sidebar
        activeMain={activeMain}
        activeSub={activeSub}
        onSelect={handleSelect}
        user={user}
      />
      <SuperAdminV2Workspace
        activeMain={activeMain}
        activeSub={activeSub}
        user={user}
        onNavigate={handleSelect}
      />
    </div>
  );
}
