import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import SuperAdminV2Sidebar from '../SuperAdminV2/SuperAdminV2Sidebar';
import SuperAdminV2Workspace from '../SuperAdminV2/SuperAdminV2Workspace';
import { SUPERADMIN_V2_GROUPS } from '../SuperAdminV2/sidebarConfig';
import '../SuperAdminV2/SuperAdminV2.css';

const TAB_MAP = {
  overview: ['command-center', 'executive-dashboard'],
  admins: ['departments-hr', 'hire-admin'],
  users: ['users-businesses-b2b', 'all-customers'],
  orders: ['sales-orders-lifecycle', 'unified-orders'],
  vehicles: ['vehicles-services', 'new-vehicles-catalog'],
};

function readCurrentSuperAdmin() {
  try {
    const raw = localStorage.getItem('superadmin') || localStorage.getItem('user');
    return raw ? JSON.parse(raw) : { name: 'Super Admin', email: 'balajiravi@bnxmail.com', role: 'SUPER_ADMIN' };
  } catch {
    return { name: 'Super Admin', email: 'balajiravi@bnxmail.com', role: 'SUPER_ADMIN' };
  }
}

export default function SuperAdminDashboard({ initialTab = 'overview', customContent = null }) {
  const { mainId: paramMain, subId: paramSub } = useParams();
  const navigate = useNavigate();
  const initialPair = TAB_MAP[initialTab] || TAB_MAP.overview;

  const resolveFromParams = (mId, sId) => {
    if (!mId) return null;
    const grp = SUPERADMIN_V2_GROUPS.find((g) => g.id === mId);
    if (!grp) return null;
    const item = grp.items.find((it) => it.id === sId) || grp.items[0];
    return [grp.id, item.id];
  };

  const matchedUrl = resolveFromParams(paramMain, paramSub);
  const [activeMain, setActiveMain] = useState(matchedUrl ? matchedUrl[0] : initialPair[0]);
  const [activeSub, setActiveSub] = useState(matchedUrl ? matchedUrl[1] : initialPair[1]);
  const [user] = useState(readCurrentSuperAdmin);

  useEffect(() => {
    const next = resolveFromParams(paramMain, paramSub);
    if (next) {
      setActiveMain(next[0]);
      setActiveSub(next[1]);
    }
  }, [paramMain, paramSub]);

  const handleSelect = (mainId, subId) => {
    setActiveMain(mainId);
    setActiveSub(subId);
    navigate(`/superadmin/${mainId}/${subId}`);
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
        customContent={customContent}
      />
    </div>
  );
}
