import React, { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Plus,
  Trash2,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Megaphone,
  Building2,
  Clock,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  Pencil,
} from 'lucide-react';
import { SUPERADMIN_V2_GROUPS } from './sidebarConfig';
import B2BPassesManager from './B2BPassesManager';
import SalesPipelineTracker from './SalesPipelineTracker';
import MultiBranchControls from './MultiBranchControls';
import B2BInvoicesTracker from './B2BInvoicesTracker';
import FinanceOverviewPL from './FinanceOverviewPL';
import SeatBerthSwapsAdmin from './SeatBerthSwapsAdmin';
import LiveWarehouseMonitor from './LiveWarehouseMonitor';
import {
  EXACT_DEPARTMENTS,
  VALID_DEPARTMENT_NAMES,
  ADMIN_ROLE_TEMPLATES,
} from '../../config/adminPermissions';

import UsedVehiclesManager from '../UsedVehicles/UsedVehiclesManager';
import NewVehicleHub from '../NewVehicleHub';
import SparePartsHub from '../SparePartsHub';
import BusPassesManager from '../BusPasses/BusPassesManager';
import RidePassManager from '../RidePasses/RidePassManager';
import MetroManager from '../Metro/MetroManager';
import RideCaptainsPage from '../RideCaptainsPage';
import BusinessPersons from '../BusinessPersons';
import Carriers from '../Carriers';
import UnifiedOrdersPage from '../UnifiedOrdersPage';
import RideTransitOrdersPage from '../RideTransitOrdersPage';
import TatkalMonitor from '../Tatkal/TatkalMonitor';
import { AllUsers, Reviews, Orders, CouponCodes } from '../OtherPages';
import { CategoryList, CategoryCreate, CategoryUpdate } from '../Category';
import { SubCategoryList, SubCategoryCreate, SubCategoryUpdate } from '../SubCategory';
import { ProductList } from '../Product';
import ProductCreateMaroon from '../Product/ProductCreateMaroon';

const BOOKING_STAGES = [
  'PENDING',
  'CONFIRMED',
  'PRE_SHIPPED',
  'LOADING',
  'SHIPPED',
  'IN_TRANSIT',
  'NEAR_DELIVERY',
  'UNLOADING',
  'DELIVERED',
];

const WAREHOUSE_BAYS = ['Receiving', 'Storage', 'Packing', 'LOADING', 'SHIPPED'];

export default function SuperAdminV2Workspace({ activeMain, activeSub, user, onNavigate, customContent = null }) {
  const location = useLocation();
  const isCreateAction = location.pathname.toLowerCase().endsWith('/create');
  const isEditAction =
    location.pathname.toLowerCase().endsWith('/edit') ||
    location.pathname.toLowerCase().endsWith('/update');
  const activeGroup = SUPERADMIN_V2_GROUPS.find((g) => g.id === activeMain) || SUPERADMIN_V2_GROUPS[0];
  const activeItem = activeGroup.items.find((it) => it.id === activeSub) || activeGroup.items[0];

  // Shared RBAC State
  const [rbacData, setRbacData] = useState({ admins: [], presence: [], auditLogs: [], payouts: [] });
  const [rbacLoading, setRbacLoading] = useState(false);

  // Hire Admin Form State
  const [hireForm, setHireForm] = useState({
    name: '',
    email: '',
    mobile: '',
    password: '',
    departmentInput: '',
    vehicleTypesText: 'ALL',
    workPurpose: '',
  });
  const [editingAdminId, setEditingAdminId] = useState(null);
  const [visiblePasswords, setVisiblePasswords] = useState({});
  const [hireError, setHireError] = useState('');
  const [hireSuccess, setHireSuccess] = useState('');
  const [hireSubmitting, setHireSubmitting] = useState(false);
  const [showHirePassword, setShowHirePassword] = useState(false);

  // Ads, Brand Logos & Subscriptions State
  const [mediaStore, setMediaStore] = useState({ ads: [], brandLogos: [], subscriptions: [] });
  const [adForm, setAdForm] = useState({
    title: '',
    mediaType: 'IMAGE',
    mediaUrl: '',
    targetPortal: 'BOTH',
    slot: 'HOME_HERO',
    city: 'ALL',
    linkUrl: '',
  });
  const [logoForm, setLogoForm] = useState({ name: '', logoUrl: '', tier: 'OEM' });
  const [editingLogoId, setEditingLogoId] = useState(null);
  const [subForm, setSubForm] = useState({ name: '', audience: 'BUSINESS', price: '', billingCycle: 'MONTHLY', perks: '' });
  const [mediaMsg, setMediaMsg] = useState('');

  // Local Interactive State for Kill-Switch, Warehouse & Booking Stages
  const [killSwitches, setKillSwitches] = useState({
    pausePayouts: false,
    lockExternalApis: false,
    maintenanceMode: false,
  });
  const [warehouseItems, setWarehouseItems] = useState([]);
  const [warehouseDraft, setWarehouseDraft] = useState({ hub: 'Chennai Hub', ref: '', stage: 'Receiving' });
  const [pipelineOrders, setPipelineOrders] = useState([]);
  const [geofenceConfig, setGeofenceConfig] = useState({ nearDeliveryMeters: 500, alertDelayMinutes: 15 });
  const [loyaltyConfig, setLoyaltyConfig] = useState({
    pointsPer100: 10,
    cashbackPercent: 5,
    maxCashback: 150,
    referralBonus: 100,
    enabled: true,
    savedMsg: '',
  });

  const loadRbac = useCallback(async () => {
    setRbacLoading(true);
    try {
      const res = await fetch('/api/admin/rbac');
      const data = await res.json();
      if (data?.success) {
        setRbacData({
          admins: data.admins || [],
          presence: data.presence || [],
          auditLogs: data.auditLogs || [],
          payouts: data.payouts || [],
        });
      }
    } catch {
      // ignore network error
    } finally {
      setRbacLoading(false);
    }
  }, []);

  const loadMedia = useCallback(async () => {
    try {
      const res = await fetch('/api/ads/active');
      const data = await res.json();
      if (data?.success) {
        setMediaStore({
          ads: data.ads || [],
          brandLogos: data.brandLogos || [],
          subscriptions: data.subscriptions || [],
        });
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadRbac();
    loadMedia();
  }, [loadRbac, loadMedia]);

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setHireError('');
    setHireSuccess('');

    const typedDept = hireForm.departmentInput.trim();
    const matchedEntry = Object.entries(EXACT_DEPARTMENTS).find(
      ([deptName]) => deptName.toLowerCase() === typedDept.toLowerCase()
    );

    if (!matchedEntry) {
      setHireError('Department name is wrong');
      return;
    }

    const [matchedDeptName, matchedAdminRole] = matchedEntry;
    const matchedTemplate = ADMIN_ROLE_TEMPLATES[matchedAdminRole] || {};

    if (!hireForm.name.trim() || !hireForm.email.trim() || (!editingAdminId && !hireForm.password.trim())) {
      setHireError('Name, @bnxmail.com email, and password are required.');
      return;
    }

    setHireSubmitting(true);
    try {
      const res = await fetch('/api/admin/rbac', {
        method: editingAdminId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: editingAdminId ? 'UPDATE_ADMIN' : 'CREATE_ADMIN',
          ...(editingAdminId ? { id: editingAdminId } : {}),
          actorEmail: user?.email || 'balajiravi@bnxmail.com',
          name: hireForm.name.trim(),
          email: hireForm.email.trim().toLowerCase(),
          mobile: hireForm.mobile.trim(),
          ...(hireForm.password ? { password: hireForm.password } : {}),
          department: matchedDeptName,
          departmentName: matchedDeptName,
          adminRole: matchedAdminRole,
          purpose: hireForm.workPurpose.trim() || matchedTemplate.label || matchedDeptName,
          workPurpose: hireForm.workPurpose.trim() || matchedTemplate.label || matchedDeptName,
          assignedVehicleTypes: hireForm.vehicleTypesText
            .split(',')
            .map((v) => v.trim().toUpperCase())
            .filter(Boolean),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        setHireError(data?.message || 'Department name is wrong');
        return;
      }
      setHireSuccess(
        editingAdminId
          ? `Updated ${data.admin.name} (${data.admin.email}) in "${matchedDeptName}" department.`
          : `Created ${data.admin.name} (${data.admin.email}) in "${matchedDeptName}" department.`
      );
      setEditingAdminId(null);
      setHireForm({
        name: '',
        email: '',
        mobile: '',
        password: '',
        departmentInput: '',
        vehicleTypesText: 'ALL',
        workPurpose: '',
      });
      loadRbac();
    } catch (err) {
      setHireError(err?.message || 'Failed to save admin');
    } finally {
      setHireSubmitting(false);
    }
  };

  const handleEditAdmin = (admin) => {
    setHireError('');
    setHireSuccess('');
    setEditingAdminId(admin.id);
    setHireForm({
      name: admin.name || '',
      email: admin.email || '',
      mobile: admin.mobile || '',
      password: admin.password || '',
      departmentInput:
        admin.department ||
        Object.entries(EXACT_DEPARTMENTS).find(([, roleKey]) => roleKey === admin.adminRole)?.[0] ||
        '',
      vehicleTypesText: Array.isArray(admin.assignedVehicleTypes)
        ? admin.assignedVehicleTypes.join(', ')
        : 'ALL',
      workPurpose: admin.purpose || '',
    });
  };

  const handleDeleteAdmin = async (adminOrId) => {
    const id = typeof adminOrId === 'string' ? adminOrId : adminOrId?.id;
    const label = typeof adminOrId === 'string' ? id : `${adminOrId?.name} (${adminOrId?.email})`;
    if (!id || !window.confirm(`Delete admin "${label}"?`)) return;
    try {
      const res = await fetch(`/api/admin/rbac?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok && data?.success) {
        if (editingAdminId === id) {
          setEditingAdminId(null);
          setHireForm({
            name: '',
            email: '',
            mobile: '',
            password: '',
            departmentInput: '',
            vehicleTypesText: 'ALL',
            workPurpose: '',
          });
        }
        loadRbac();
      }
    } catch {
      // ignore
    }
  };

  const handleToggleAdminFlag = async (adminId, field, value) => {
    await fetch('/api/admin/rbac', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'UPDATE_ADMIN',
        actorEmail: user?.email || 'balajiravi@bnxmail.com',
        adminId,
        updates: { [field]: value },
      }),
    });
    loadRbac();
  };

  const handleAdFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isVideo = file.type.startsWith('video/');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAdForm((p) => ({
          ...p,
          mediaType: isVideo ? 'VIDEO' : 'IMAGE',
          mediaUrl: reader.result,
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateAd = async (e) => {
    e.preventDefault();
    setMediaMsg('');
    if (!adForm.title.trim() || !adForm.mediaUrl.trim()) {
      setMediaMsg('Title and uploaded Image/Video file are required.');
      return;
    }
    const res = await fetch('/api/ads/active', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'ad',
        ...adForm,
        targetAudience: adForm.targetPortal,
      }),
    });
    const data = await res.json();
    if (data?.success) {
      setMediaMsg('Ad published to User & Business portals.');
      setAdForm({ title: '', mediaType: 'IMAGE', mediaUrl: '', targetPortal: 'BOTH', slot: 'HOME_HERO', city: 'ALL', linkUrl: '' });
      loadMedia();
    }
  };

  const handleLogoFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoForm((p) => ({ ...p, logoUrl: reader.result }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateLogo = async (e) => {
    e.preventDefault();
    setMediaMsg('');
    if (!logoForm.name.trim() || !logoForm.logoUrl.trim()) {
      setMediaMsg('Please enter Brand Name and upload a logo image (or URL).');
      return;
    }
    const res = await fetch('/api/ads/active', {
      method: editingLogoId ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(
        editingLogoId
          ? { id: editingLogoId, ...logoForm }
          : { kind: 'BRAND_LOGO', ...logoForm }
      ),
    });
    const data = await res.json();
    if (data?.success) {
      setMediaMsg(editingLogoId ? 'Brand logo updated!' : 'Brand logo added to User & Business portals!');
      setLogoForm({ name: '', logoUrl: '', tier: 'OEM' });
      setEditingLogoId(null);
      loadMedia();
    }
  };

  const handleCreateSubscription = async (e) => {
    e.preventDefault();
    if (!subForm.name.trim() || !subForm.price) return;
    const res = await fetch('/api/ads/active', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'subscription',
        name: subForm.name,
        audience: subForm.audience,
        price: Number(subForm.price),
        billingCycle: subForm.billingCycle,
        perks: subForm.perks.split(',').map((s) => s.trim()).filter(Boolean),
      }),
    });
    const data = await res.json();
    if (data?.success) {
      setSubForm({ name: '', audience: 'BUSINESS', price: '', billingCycle: 'MONTHLY', perks: '' });
      loadMedia();
    }
  };

  const handleDeleteMedia = async (kind, id) => {
    await fetch(`/api/ads/active?kind=${encodeURIComponent(kind)}&id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    loadMedia();
  };

  const renderContent = () => {
    switch (activeItem.id) {
      // ── 1. COMMAND CENTER ──
      case 'executive-dashboard':
        return (
          <>
            <div className="sa2-kpi-grid">
              <div className="sa2-kpi-card">
                <div className="sa2-kpi-label">Provisioned Admins</div>
                <div className="sa2-kpi-val">{rbacData.admins.length}</div>
              </div>
              <div className="sa2-kpi-card">
                <div className="sa2-kpi-label">Online Admins</div>
                <div className="sa2-kpi-val">
                  {rbacData.presence.filter((p) => p.status === 'ACTIVE').length}
                </div>
              </div>
              <div className="sa2-kpi-card">
                <div className="sa2-kpi-label">Live Ads & Logos</div>
                <div className="sa2-kpi-val">
                  {mediaStore.ads.length + mediaStore.brandLogos.length}
                </div>
              </div>
              <div className="sa2-kpi-card">
                <div className="sa2-kpi-label">Audit Events</div>
                <div className="sa2-kpi-val">{rbacData.auditLogs.length}</div>
              </div>
            </div>

            <div className="sa2-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Clean Super Admin Start</h3>
                  <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#64748b' }}>
                    All legacy pre-seeded admin data has been removed. Hire admins under Departments & HR using exact department names.
                  </p>
                </div>
                <button
                  type="button"
                  className="sa2-btn-primary"
                  onClick={() => onNavigate('departments-hr', 'hire-admin')}
                >
                  <Plus size={14} /> Hire & Onboard New Admin
                </button>
              </div>
            </div>
          </>
        );

      case 'live-map-sos':
        return (
          <div className="sa2-card">
            <h3 style={{ marginTop: 0, fontSize: 15, fontWeight: 700 }}>Live Map & SOS Monitor</h3>
            <p style={{ fontSize: 12.5, color: '#64748b' }}>
              Active ride-hailing captains, FTL cargo vehicles, and Roadside Assist triggers appear here in real time.
            </p>
            <div style={{ padding: 24, borderRadius: 10, background: '#f8fafc', border: '1px dashed #cbd5e1', textAlign: 'center', color: '#475569', fontSize: 13 }}>
              0 active SOS incidents. All live corridors nominal.
            </div>
          </div>
        );

      case 'presence-board':
        return (
          <div className="sa2-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Real-Time Admin Presence</h3>
              <button type="button" className="sa2-btn-secondary" onClick={loadRbac}>
                <RefreshCw size={13} /> Refresh
              </button>
            </div>
            <div className="sa2-table-wrap">
              <table className="sa2-table">
                <thead>
                  <tr>
                    <th>Admin</th>
                    <th>Department</th>
                    <th>Status</th>
                    <th>Active Sec</th>
                    <th>Last Seen</th>
                  </tr>
                </thead>
                <tbody>
                  {rbacData.presence.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', color: '#94a3b8', padding: 20 }}>
                        No active admin sessions recorded yet.
                      </td>
                    </tr>
                  ) : (
                    rbacData.presence.map((p) => (
                      <tr key={p.email}>
                        <td>{p.name} ({p.email})</td>
                        <td>{p.adminRole}</td>
                        <td>
                          <span className={`sa2-pill ${p.status === 'ACTIVE' ? 'sa2-pill-green' : 'sa2-pill-amber'}`}>
                            {p.status}
                          </span>
                        </td>
                        <td>{p.activeSeconds || 0}s</td>
                        <td>{p.lastSeenAt ? new Date(p.lastSeenAt).toLocaleString() : '-'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'panic-kill-switch':
        return (
          <div className="sa2-card">
            <h3 style={{ marginTop: 0, fontSize: 15, fontWeight: 700 }}>Global Panic Kill-Switch</h3>
            <div style={{ display: 'grid', gap: 12, marginTop: 12 }}>
              {[
                { key: 'pausePayouts', label: 'Pause Captain & Business Payouts' },
                { key: 'lockExternalApis', label: 'Lock External Transit / Parivahan APIs' },
                { key: 'maintenanceMode', label: 'Enable Scheduled Maintenance Banner' },
              ].map((sw) => (
                <div key={sw.key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 12, border: '1px solid #e2e8f0', borderRadius: 10 }}>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{sw.label}</span>
                  <button
                    type="button"
                    className={killSwitches[sw.key] ? 'sa2-btn-danger' : 'sa2-btn-secondary'}
                    onClick={() => setKillSwitches((prev) => ({ ...prev, [sw.key]: !prev[sw.key] }))}
                  >
                    {killSwitches[sw.key] ? <><ShieldAlert size={13} /> ENGAGED</> : 'Normal'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        );

      // ── 2. DEPARTMENTS & HR ──
      case 'all-departments':
        return (
          <div className="sa2-card">
            <h3 style={{ marginTop: 0, fontSize: 15, fontWeight: 700 }}>12 Validated SART Departments</h3>
            <p style={{ fontSize: 12.5, color: '#64748b', marginBottom: 14 }}>
              When hiring an Admin, you must type one of these exact Department Names.
            </p>
            <div className="sa2-table-wrap">
              <table className="sa2-table">
                <thead>
                  <tr>
                    <th>Department Name</th>
                    <th>Role Key</th>
                    <th>Assigned Admins</th>
                    <th>Scope</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(EXACT_DEPARTMENTS).map(([departmentName, adminRole]) => {
                    const tpl = ADMIN_ROLE_TEMPLATES[adminRole] || {};
                    const count = rbacData.admins.filter((a) => a.adminRole === adminRole).length;
                    return (
                      <tr key={adminRole}>
                        <td style={{ fontWeight: 700, color: '#2a1373' }}>{departmentName}</td>
                        <td><span className="sa2-pill sa2-pill-purple">{adminRole}</span></td>
                        <td>{count}</td>
                        <td style={{ color: '#475569' }}>{tpl.label || departmentName}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'hire-admin':
        return (
          <div className="sa2-card">
            <h3 style={{ marginTop: 0, fontSize: 15, fontWeight: 700 }}>Hire & Onboard New Admin</h3>
            <p style={{ fontSize: 12.5, color: '#64748b', marginBottom: 14 }}>
              Type the exact department name ({VALID_DEPARTMENT_NAMES.join(', ')}). Any mismatch displays &quot;Department name is wrong&quot; and blocks creation.
            </p>
            <form onSubmit={handleCreateAdmin} style={{ display: 'grid', gap: 12, maxWidth: 680 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="sa2-label">Admin Name *</label>
                  <input
                    className="sa2-input"
                    value={hireForm.name}
                    onChange={(e) => setHireForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g. Karthik R"
                  />
                </div>
                <div>
                  <label className="sa2-label">Company Email (@bnxmail.com) *</label>
                  <input
                    className="sa2-input"
                    type="email"
                    value={hireForm.email}
                    onChange={(e) => setHireForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="e.g. karthik@bnxmail.com"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="sa2-label">Department Name *</label>
                  <input
                    className="sa2-input"
                    value={hireForm.departmentInput}
                    onChange={(e) => {
                      setHireError('');
                      setHireForm((p) => ({ ...p, departmentInput: e.target.value }));
                    }}
                    placeholder="Type exact department name (e.g. Ads & Brand)"
                  />
                </div>
                <div>
                  <label className="sa2-label">Temporary Password *</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      className="sa2-input"
                      style={{ paddingRight: 36 }}
                      type={showHirePassword ? 'text' : 'password'}
                      value={hireForm.password}
                      onChange={(e) => setHireForm((p) => ({ ...p, password: e.target.value }))}
                      placeholder="Enter password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowHirePassword((v) => !v)}
                      aria-label={showHirePassword ? 'Hide password' : 'Show password'}
                      style={{
                        position: 'absolute',
                        right: 10,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        border: 'none',
                        background: 'transparent',
                        color: '#64748b',
                        cursor: 'pointer',
                        padding: 0,
                        display: 'flex',
                        alignItems: 'center',
                      }}
                    >
                      {showHirePassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="sa2-label">Mobile Number</label>
                  <input
                    className="sa2-input"
                    value={hireForm.mobile}
                    onChange={(e) => setHireForm((p) => ({ ...p, mobile: e.target.value }))}
                    placeholder="e.g. +91 98401 00000"
                  />
                </div>
                <div>
                  <label className="sa2-label">Assigned Vehicle Scope</label>
                  <input
                    className="sa2-input"
                    value={hireForm.vehicleTypesText}
                    onChange={(e) => setHireForm((p) => ({ ...p, vehicleTypesText: e.target.value }))}
                    placeholder="ALL or CAR, BIKE, BUS"
                  />
                </div>
              </div>

              <div>
                <label className="sa2-label">Work Purpose / Responsibilities</label>
                <input
                  className="sa2-input"
                  value={hireForm.workPurpose}
                  onChange={(e) => setHireForm((p) => ({ ...p, workPurpose: e.target.value }))}
                  placeholder="Optional custom note"
                />
              </div>

              {hireError && (
                <div className="sa2-alert-error">
                  <AlertTriangle size={14} style={{ display: 'inline', marginRight: 6 }} />
                  {hireError}
                </div>
              )}
              {hireSuccess && (
                <div className="sa2-alert-success">
                  <CheckCircle2 size={14} style={{ display: 'inline', marginRight: 6 }} />
                  {hireSuccess}
                </div>
              )}

              <div style={{ display: 'flex', gap: 10 }}>
                <button type="submit" className="sa2-btn-primary" disabled={hireSubmitting}>
                  <Plus size={14} />{' '}
                  {hireSubmitting
                    ? editingAdminId
                      ? 'Updating...'
                      : 'Creating...'
                    : editingAdminId
                      ? 'Update Admin Account'
                      : 'Create Admin Account'}
                </button>
                {editingAdminId && (
                  <button
                    type="button"
                    className="sa2-btn-secondary"
                    onClick={() => {
                      setEditingAdminId(null);
                      setHireForm({
                        name: '',
                        email: '',
                        mobile: '',
                        password: '',
                        departmentInput: '',
                        vehicleTypesText: 'ALL',
                        workPurpose: '',
                      });
                    }}
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>

            {/* Created Admins List (visible below the form) */}
            <div style={{ marginTop: 24, borderTop: '1px solid #e2e8f0', paddingTop: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h4 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#0f172a' }}>
                  Created Admins ({rbacData.admins.length})
                </h4>
              </div>
              <div className="sa2-table-wrap">
                <table className="sa2-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Name</th>
                      <th>Department</th>
                      <th>Email</th>
                      <th>Mobile</th>
                      <th>Password</th>
                      <th>Login At</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rbacData.admins.length === 0 ? (
                      <tr>
                        <td colSpan={8} style={{ textAlign: 'center', color: '#64748b', padding: 18 }}>
                          No admins created yet.
                        </td>
                      </tr>
                    ) : (
                      rbacData.admins.map((adm, idx) => {
                        const latestSession = rbacData.presence.find(
                          (s) => String(s.adminEmail || '').toLowerCase() === String(adm.email || '').toLowerCase()
                        );
                        const loginAtStr = latestSession?.loginAt
                          ? new Date(latestSession.loginAt).toLocaleString('en-IN')
                          : 'Not logged in yet';
                        const isPwdShown = visiblePasswords[adm.id] !== false;
                        return (
                          <tr key={adm.id}>
                            <td>{idx + 1}</td>
                            <td style={{ fontWeight: 600 }}>{adm.name}</td>
                            <td>
                              <span className="sa2-pill sa2-pill-purple">
                                {adm.department || adm.adminRole}
                              </span>
                            </td>
                            <td>{adm.email}</td>
                            <td>{adm.mobile || '—'}</td>
                            <td>
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                <span style={{ fontFamily: 'monospace', fontSize: 12 }}>
                                  {adm.password ? (isPwdShown ? adm.password : '••••••••') : '—'}
                                </span>
                                {adm.password && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setVisiblePasswords((p) => ({ ...p, [adm.id]: !isPwdShown }))
                                    }
                                    style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748b', padding: 0 }}
                                    title={isPwdShown ? 'Hide password' : 'Show password'}
                                  >
                                    {isPwdShown ? <EyeOff size={14} /> : <Eye size={14} />}
                                  </button>
                                )}
                              </div>
                            </td>
                            <td style={{ fontSize: 12, color: '#475569' }}>{loginAtStr}</td>
                            <td>
                              <div style={{ display: 'flex', gap: 6 }}>
                                <button
                                  type="button"
                                  className="sa2-btn-secondary"
                                  style={{ padding: '4px 8px' }}
                                  onClick={() => handleEditAdmin(adm)}
                                  title="Edit Admin"
                                >
                                  <Pencil size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="sa2-btn-danger"
                                  style={{ padding: '4px 8px', background: '#dc2626', color: '#fff', border: 'none', borderRadius: 6 }}
                                  onClick={() => handleDeleteAdmin(adm)}
                                  title="Delete Admin"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );

      case 'admin-directory':
        return (
          <div className="sa2-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Admin Directory & RBAC Matrix</h3>
              <button type="button" className="sa2-btn-secondary" onClick={loadRbac}>
                <RefreshCw size={13} /> {rbacLoading ? 'Loading...' : 'Refresh'}
              </button>
            </div>
            <div className="sa2-table-wrap">
              <table className="sa2-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Department</th>
                    <th>Status</th>
                    <th>API Access</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rbacData.admins.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', color: '#94a3b8', padding: 20 }}>
                        No admins created yet. Use &quot;Hire &amp; Onboard New Admin&quot; to add your first admin.
                      </td>
                    </tr>
                  ) : (
                    rbacData.admins.map((adm) => (
                      <tr key={adm.id}>
                        <td style={{ fontWeight: 600 }}>{adm.name}</td>
                        <td>{adm.email}</td>
                        <td>
                          <span className="sa2-pill sa2-pill-purple">
                            {adm.departmentName || adm.adminRole}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="sa2-btn-secondary"
                            onClick={() => handleToggleAdminFlag(adm.id, 'isActive', !adm.isActive)}
                          >
                            {adm.isActive ? 'Active' : 'Suspended'}
                          </button>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="sa2-btn-secondary"
                            onClick={() => handleToggleAdminFlag(adm.id, 'apiLockout', !adm.apiLockout)}
                          >
                            {adm.apiLockout ? <><Lock size={12} /> Locked</> : <><Unlock size={12} /> Open</>}
                          </button>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="sa2-btn-danger"
                            onClick={() => handleDeleteAdmin(adm.id)}
                          >
                            <Trash2 size={12} /> Remove
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'attendance-audit':
        return (
          <div className="sa2-card">
            <h3 style={{ marginTop: 0, fontSize: 15, fontWeight: 700 }}>Attendance & Audit Logs</h3>
            <div className="sa2-table-wrap" style={{ marginTop: 12 }}>
              <table className="sa2-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Actor</th>
                    <th>Action</th>
                    <th>Target</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {rbacData.auditLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', color: '#94a3b8', padding: 20 }}>
                        No audit events yet.
                      </td>
                    </tr>
                  ) : (
                    rbacData.auditLogs.map((log) => (
                      <tr key={log.id}>
                        <td><Clock size={11} style={{ display: 'inline', marginRight: 4 }} />{new Date(log.timestamp).toLocaleString()}</td>
                        <td>{log.actorEmail}</td>
                        <td><span className="sa2-pill sa2-pill-blue">{log.action}</span></td>
                        <td>{log.target}</td>
                        <td style={{ color: '#475569' }}>{log.details}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );

      // ── 3. USERS, BUSINESSES & B2B ──
      case 'all-customers':
        return <AllUsers />;
      case 'primary-businesses':
        return <BusinessPersons accountTypeFilter="primary" />;
      case 'secondary-businesses':
        return <BusinessPersons accountTypeFilter="secondary" />;
      case 'user-captain-kyc':
        return (
          <div style={{ display: 'grid', gap: 18 }}>
            <AllUsers />
            <RideCaptainsPage />
          </div>
        );
      case 'kyc-queue':
        return <BusinessPersons />;
      case 'b2b-clients':
      case 'business-b2b-kyc':
        return <BusinessPersons accountTypeFilter="b2b" />;
      case 'multi-branch':
        return <MultiBranchControls />;
      case 'captains-drivers':
        return <RideCaptainsPage />;

      // ── 5. WAREHOUSE & INVENTORY OPERATIONS ──
      case 'warehouse-monitor':
      case 'inbound-outbound':
      case 'stock-transfers':
      case 'yard-parking':
      case 'pick-pack-proofs':
        return (
          <div className="sa2-card">
            <h3 style={{ marginTop: 0, fontSize: 15, fontWeight: 700 }}>{activeItem.label}</h3>
            <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
              <input
                className="sa2-input"
                style={{ maxWidth: 200 }}
                value={warehouseDraft.hub}
                onChange={(e) => setWarehouseDraft((p) => ({ ...p, hub: e.target.value }))}
                placeholder="Warehouse Hub"
              />
              <input
                className="sa2-input"
                style={{ maxWidth: 220 }}
                value={warehouseDraft.ref}
                onChange={(e) => setWarehouseDraft((p) => ({ ...p, ref: e.target.value }))}
                placeholder="Manifest / Stock ID"
              />
              <button
                type="button"
                className="sa2-btn-primary"
                onClick={() => {
                  if (!warehouseDraft.ref.trim()) return;
                  setWarehouseItems((prev) => [
                    ...prev,
                    { id: Date.now(), hub: warehouseDraft.hub, ref: warehouseDraft.ref.trim(), stage: 'Receiving' },
                  ]);
                  setWarehouseDraft((p) => ({ ...p, ref: '' }));
                }}
              >
                <Plus size={14} /> Add Bay Entry
              </button>
            </div>
            <div className="sa2-kanban">
              {WAREHOUSE_BAYS.map((col) => {
                const colItems = warehouseItems.filter((it) => it.stage === col);
                return (
                  <div key={col} className="sa2-kanban-col">
                    <h4>
                      <span>{col}</span>
                      <span>{colItems.length}</span>
                    </h4>
                    {colItems.map((it) => {
                      const nextIdx = WAREHOUSE_BAYS.indexOf(it.stage) + 1;
                      return (
                        <div key={it.id} className="sa2-kanban-item">
                          <div style={{ fontWeight: 700 }}>{it.ref}</div>
                          <div style={{ color: '#64748b', fontSize: 11 }}>{it.hub}</div>
                          {nextIdx < WAREHOUSE_BAYS.length && (
                            <button
                              type="button"
                              className="sa2-btn-secondary"
                              style={{ marginTop: 6, padding: '3px 8px', fontSize: 11 }}
                              onClick={() =>
                                setWarehouseItems((prev) =>
                                  prev.map((x) => (x.id === it.id ? { ...x, stage: WAREHOUSE_BAYS[nextIdx] } : x))
                                )
                              }
                            >
                              Move to {WAREHOUSE_BAYS[nextIdx]}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        );

      // ── 6. SALES, ORDERS & BOOKING LIFECYCLE ──
      case 'unified-orders':
        return <UnifiedOrdersPage />;
      case 'sales-pipeline':
        return <SalesPipelineTracker />;
      case 'catalog-orders':
        return <RideTransitOrdersPage />;
      case 'live-status-pipeline':
      case 'manual-override':
        return (
          <div className="sa2-card">
            <h3 style={{ marginTop: 0, fontSize: 15, fontWeight: 700 }}>9-Stage Booking Status Pipeline</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
              {BOOKING_STAGES.map((st, idx) => (
                <span key={st} className="sa2-pill sa2-pill-blue">
                  {idx + 1}. {st}
                </span>
              ))}
            </div>
            <button
              type="button"
              className="sa2-btn-primary"
              onClick={() =>
                setPipelineOrders((prev) => [
                  { id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`, stageIdx: 0, eta: '24 mins' },
                  ...prev,
                ])
              }
            >
              <Plus size={14} /> Track New Order in Pipeline
            </button>
            <div className="sa2-table-wrap" style={{ marginTop: 12 }}>
              <table className="sa2-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Current Stage</th>
                    <th>ETA</th>
                    <th>Advance Stage</th>
                  </tr>
                </thead>
                <tbody>
                  {pipelineOrders.length === 0 ? (
                    <tr>
                      <td colSpan={4} style={{ textAlign: 'center', color: '#94a3b8', padding: 20 }}>
                        No orders queued in pipeline simulator.
                      </td>
                    </tr>
                  ) : (
                    pipelineOrders.map((ord) => (
                      <tr key={ord.id}>
                        <td style={{ fontWeight: 700 }}>{ord.id}</td>
                        <td><span className="sa2-pill sa2-pill-purple">{BOOKING_STAGES[ord.stageIdx]}</span></td>
                        <td>{ord.eta}</td>
                        <td>
                          {ord.stageIdx < BOOKING_STAGES.length - 1 ? (
                            <button
                              type="button"
                              className="sa2-btn-secondary"
                              onClick={() =>
                                setPipelineOrders((prev) =>
                                  prev.map((x) => (x.id === ord.id ? { ...x, stageIdx: x.stageIdx + 1 } : x))
                                )
                              }
                            >
                              Advance to {BOOKING_STAGES[ord.stageIdx + 1]}
                            </button>
                          ) : (
                            <span className="sa2-pill sa2-pill-green">DELIVERED</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'geofence-eta':
        return (
          <div className="sa2-card">
            <h3 style={{ marginTop: 0, fontSize: 15, fontWeight: 700 }}>Geofence & ETA Alert Rules</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, maxWidth: 500, marginTop: 12 }}>
              <div>
                <label className="sa2-label">Near Delivery Trigger Radius (meters)</label>
                <input
                  type="number"
                  className="sa2-input"
                  value={geofenceConfig.nearDeliveryMeters}
                  onChange={(e) => setGeofenceConfig((p) => ({ ...p, nearDeliveryMeters: Number(e.target.value) }))}
                />
              </div>
              <div>
                <label className="sa2-label">Auto-Delay Alert Threshold (minutes)</label>
                <input
                  type="number"
                  className="sa2-input"
                  value={geofenceConfig.alertDelayMinutes}
                  onChange={(e) => setGeofenceConfig((p) => ({ ...p, alertDelayMinutes: Number(e.target.value) }))}
                />
              </div>
            </div>
          </div>
        );

      // ── 7. MULTI-MODE RIDES & TRANSIT ──
      case 'buses-local-transit':
        return <BusPassesManager isSuperAdmin mode="busesOnly" initialTab="buses" />;
      case 'bus-passes':
      case 'transit-ride-passes':
        return <BusPassesManager isSuperAdmin mode="passesOnly" initialTab="plans" />;
      case 'trains-pnr-swaps':
        return <TatkalMonitor />;
      case 'metro-systems':
        return <MetroManager />;

      // ── 8. SUBSCRIPTIONS & PASS ENGINE ──
      case 'promo-loyalty':
        return (
          <div style={{ display: 'grid', gap: 16 }}>
            <div className="sa2-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Loyalty Points &amp; Cashback Rules</h3>
                  <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>
                    Configure reward points, wallet cashback caps, and referral bonuses across rides &amp; bookings.
                  </p>
                </div>
                <button
                  type="button"
                  className={loyaltyConfig.enabled ? 'sa2-btn-primary' : 'sa2-btn-secondary'}
                  onClick={() => setLoyaltyConfig((p) => ({ ...p, enabled: !p.enabled, savedMsg: '' }))}
                >
                  {loyaltyConfig.enabled ? 'Program Active' : 'Program Paused'}
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
                <div>
                  <label className="sa2-label">Loyalty Points / ₹100 Spent</label>
                  <input
                    type="number"
                    className="sa2-input"
                    value={loyaltyConfig.pointsPer100}
                    onChange={(e) => setLoyaltyConfig((p) => ({ ...p, pointsPer100: Number(e.target.value), savedMsg: '' }))}
                  />
                </div>
                <div>
                  <label className="sa2-label">Cashback (%)</label>
                  <input
                    type="number"
                    className="sa2-input"
                    value={loyaltyConfig.cashbackPercent}
                    onChange={(e) => setLoyaltyConfig((p) => ({ ...p, cashbackPercent: Number(e.target.value), savedMsg: '' }))}
                  />
                </div>
                <div>
                  <label className="sa2-label">Max Cashback Cap (₹)</label>
                  <input
                    type="number"
                    className="sa2-input"
                    value={loyaltyConfig.maxCashback}
                    onChange={(e) => setLoyaltyConfig((p) => ({ ...p, maxCashback: Number(e.target.value), savedMsg: '' }))}
                  />
                </div>
                <div>
                  <label className="sa2-label">Referral Bonus (₹)</label>
                  <input
                    type="number"
                    className="sa2-input"
                    value={loyaltyConfig.referralBonus}
                    onChange={(e) => setLoyaltyConfig((p) => ({ ...p, referralBonus: Number(e.target.value), savedMsg: '' }))}
                  />
                </div>
              </div>
              <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 12 }}>
                <button
                  type="button"
                  className="sa2-btn-primary"
                  onClick={() => setLoyaltyConfig((p) => ({ ...p, savedMsg: 'Loyalty & cashback rules saved.' }))}
                >
                  Save Loyalty &amp; Cashback Rules
                </button>
                {loyaltyConfig.savedMsg && (
                  <span style={{ fontSize: 12, fontWeight: 600, color: '#166534' }}>{loyaltyConfig.savedMsg}</span>
                )}
              </div>
            </div>
            <CouponCodes />
          </div>
        );

      case 'b2b-employee-passes':
        return <B2BPassesManager user={user} />;

      case 'subscription-plans':
      case 'active-subscribers': {
        const userSubs = mediaStore.subscriptions.filter((s) => s.audience === 'USER');
        const businessSubs = mediaStore.subscriptions.filter((s) => s.audience !== 'USER');
        return (
          <div style={{ display: 'grid', gap: 16 }}>
            <div className="sa2-card">
              <h3 style={{ marginTop: 0, fontSize: 15, fontWeight: 700 }}>Create Subscription Plan (User / Business)</h3>
              <form onSubmit={handleCreateSubscription} style={{ display: 'grid', gridTemplateColumns: '2fr 1.2fr 1fr 1fr 2fr auto', gap: 8, alignItems: 'center' }}>
                <input
                  className="sa2-input"
                  placeholder="Plan Name (e.g. Pro Rider / Business Pro)"
                  value={subForm.name}
                  onChange={(e) => setSubForm((p) => ({ ...p, name: e.target.value }))}
                />
                <select
                  className="sa2-select"
                  value={subForm.audience}
                  onChange={(e) => setSubForm((p) => ({ ...p, audience: e.target.value }))}
                >
                  <option value="USER">User Subscription</option>
                  <option value="BUSINESS">Business Subscription</option>
                  <option value="B2B">B2B Corporate</option>
                </select>
                <input
                  className="sa2-input"
                  type="number"
                  placeholder="Price (₹)"
                  value={subForm.price}
                  onChange={(e) => setSubForm((p) => ({ ...p, price: e.target.value }))}
                />
                <select
                  className="sa2-select"
                  value={subForm.billingCycle}
                  onChange={(e) => setSubForm((p) => ({ ...p, billingCycle: e.target.value }))}
                >
                  <option value="MONTHLY">Monthly</option>
                  <option value="ANNUAL">Annual</option>
                </select>
                <input
                  className="sa2-input"
                  placeholder="Perks (comma separated)"
                  value={subForm.perks}
                  onChange={(e) => setSubForm((p) => ({ ...p, perks: e.target.value }))}
                />
                <button type="submit" className="sa2-btn-primary" style={{ whiteSpace: 'nowrap' }}>
                  <Plus size={14} /> Add Plan
                </button>
              </form>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16 }}>
              {/* 1. User Subscriptions */}
              <div className="sa2-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <h4 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#1e40af' }}>
                    User Subscriptions ({userSubs.length})
                  </h4>
                  <span className="sa2-pill sa2-pill-blue">USER</span>
                </div>
                <div className="sa2-table-wrap">
                  <table className="sa2-table">
                    <thead>
                      <tr>
                        <th>Plan</th>
                        <th>Price</th>
                        <th>Cycle</th>
                        <th>Perks</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {userSubs.length === 0 ? (
                        <tr><td colSpan={5} style={{ textAlign: 'center', color: '#94a3b8', padding: 18 }}>No User subscription plans yet.</td></tr>
                      ) : (
                        userSubs.map((s) => (
                          <tr key={s.id}>
                            <td style={{ fontWeight: 700 }}>{s.name}</td>
                            <td>₹{s.price}</td>
                            <td>{s.billingCycle}</td>
                            <td style={{ fontSize: 11, color: '#475569' }}>{Array.isArray(s.perks) ? s.perks.join(', ') : '—'}</td>
                            <td>
                              <button type="button" className="sa2-btn-danger" onClick={() => handleDeleteMedia('subscription', s.id)}>
                                <Trash2 size={12} /> Remove
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 2. Business Subscriptions */}
              <div className="sa2-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <h4 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#5b21b6' }}>
                    Business Subscriptions ({businessSubs.length})
                  </h4>
                  <span className="sa2-pill sa2-pill-purple">BUSINESS</span>
                </div>
                <div className="sa2-table-wrap">
                  <table className="sa2-table">
                    <thead>
                      <tr>
                        <th>Plan</th>
                        <th>Tier</th>
                        <th>Price</th>
                        <th>Cycle</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {businessSubs.length === 0 ? (
                        <tr><td colSpan={5} style={{ textAlign: 'center', color: '#94a3b8', padding: 18 }}>No Business subscription plans yet.</td></tr>
                      ) : (
                        businessSubs.map((s) => (
                          <tr key={s.id}>
                            <td style={{ fontWeight: 700 }}>{s.name}</td>
                            <td><span className="sa2-pill sa2-pill-purple">{s.audience}</span></td>
                            <td>₹{s.price}</td>
                            <td>{s.billingCycle}</td>
                            <td>
                              <button type="button" className="sa2-btn-danger" onClick={() => handleDeleteMedia('subscription', s.id)}>
                                <Trash2 size={12} /> Remove
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <RidePassManager />
          </div>
        );
      }

      // ── 9. ADS, BRAND LOGOS & MEDIA MANAGER ──
      case 'ad-analytics': {
        const totalImpressions = mediaStore.ads.reduce((sum, a) => sum + Number(a.impressions || 0), 0);
        const totalClicks = mediaStore.ads.reduce((sum, a) => sum + Number(a.clicks || 0), 0);
        const totalRevenue = mediaStore.ads.reduce(
          (sum, a) => sum + Number(a.revenue || (Number(a.clicks || 0) * 12 + Number(a.impressions || 0) * 0.25)),
          0
        );
        const ctr = totalImpressions > 0 ? ((totalClicks / totalImpressions) * 100).toFixed(2) : '0.00';
        return (
          <div style={{ display: 'grid', gap: 16 }}>
            <div className="sa2-kpi-grid">
              <div className="sa2-kpi-card">
                <div className="sa2-kpi-label">Active Ads</div>
                <div className="sa2-kpi-val">{mediaStore.ads.length}</div>
              </div>
              <div className="sa2-kpi-card">
                <div className="sa2-kpi-label">Total Impressions</div>
                <div className="sa2-kpi-val">{totalImpressions.toLocaleString('en-IN')}</div>
              </div>
              <div className="sa2-kpi-card">
                <div className="sa2-kpi-label">Total Clicks (CTR {ctr}%)</div>
                <div className="sa2-kpi-val">{totalClicks.toLocaleString('en-IN')}</div>
              </div>
              <div className="sa2-kpi-card">
                <div className="sa2-kpi-label">Revenue from Ads</div>
                <div className="sa2-kpi-val" style={{ color: '#166534' }}>
                  ₹{Math.round(totalRevenue).toLocaleString('en-IN')}
                </div>
              </div>
            </div>

            <div className="sa2-card">
              <h3 style={{ marginTop: 0, fontSize: 15, fontWeight: 700 }}>Revenue from Ads — Campaign Breakdown</h3>
              <div className="sa2-table-wrap">
                <table className="sa2-table">
                  <thead>
                    <tr>
                      <th>Ad Title</th>
                      <th>Type</th>
                      <th>Portal</th>
                      <th>Impressions</th>
                      <th>Clicks</th>
                      <th>Revenue (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mediaStore.ads.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', color: '#94a3b8', padding: 20 }}>
                          No ad revenue recorded yet. Publish an ad to start tracking impressions and revenue.
                        </td>
                      </tr>
                    ) : (
                      mediaStore.ads.map((ad) => {
                        const imp = Number(ad.impressions || 0);
                        const clk = Number(ad.clicks || 0);
                        const rev = Number(ad.revenue || clk * 12 + imp * 0.25);
                        return (
                          <tr key={ad.id}>
                            <td style={{ fontWeight: 700 }}>{ad.title}</td>
                            <td><span className="sa2-pill sa2-pill-purple">{ad.mediaType}</span></td>
                            <td>{ad.targetPortal || ad.targetAudience}</td>
                            <td>{imp.toLocaleString('en-IN')}</td>
                            <td>{clk.toLocaleString('en-IN')}</td>
                            <td style={{ fontWeight: 700, color: '#166534' }}>
                              ₹{Math.round(rev).toLocaleString('en-IN')}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      }

      case 'upload-ads':
      case 'ad-placements':
      case 'ad-scheduling':
        return (
          <div style={{ display: 'grid', gap: 16 }}>
            <div className="sa2-card">
              <h3 style={{ marginTop: 0, fontSize: 15, fontWeight: 700 }}>
                <Megaphone size={15} style={{ display: 'inline', marginRight: 6 }} />
                Upload Video & Image Ads (Synced to User & Business Portals)
              </h3>
              <form onSubmit={handleCreateAd} style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1.3fr 1.2fr auto', gap: 10, marginTop: 12, alignItems: 'center' }}>
                <input
                  className="sa2-input"
                  placeholder="Ad Title"
                  value={adForm.title}
                  onChange={(e) => setAdForm((p) => ({ ...p, title: e.target.value }))}
                />
                <select
                  className="sa2-select"
                  value={adForm.mediaType}
                  onChange={(e) => setAdForm((p) => ({ ...p, mediaType: e.target.value }))}
                >
                  <option value="IMAGE">Image Banner</option>
                  <option value="VIDEO">Video (MP4 / WebM)</option>
                </select>
                <label
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    border: '2px dashed #cbd5e1',
                    borderRadius: 10,
                    padding: '7px 12px',
                    background: '#ffffff',
                    color: '#64748b',
                    fontSize: 12.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <i className="fa fa-upload" />
                  <span>{adForm.mediaUrl ? 'File Selected (Change)' : 'Choose file (Image / Video)'}</span>
                  <input
                    type="file"
                    accept="image/*,video/*"
                    style={{ display: 'none' }}
                    onChange={handleAdFileUpload}
                  />
                </label>
                <select
                  className="sa2-select"
                  value={adForm.targetPortal}
                  onChange={(e) => setAdForm((p) => ({ ...p, targetPortal: e.target.value }))}
                >
                  <option value="BOTH">User + Business Portals</option>
                  <option value="USER_APP">User Portal Only</option>
                  <option value="BUSINESS_PORTAL">Business Portal Only</option>
                </select>
                <button type="submit" className="sa2-btn-primary" style={{ whiteSpace: 'nowrap' }}>
                  <Plus size={14} /> Publish Ad
                </button>
              </form>
              {mediaMsg && <div className="sa2-alert-success" style={{ marginTop: 10 }}>{mediaMsg}</div>}
            </div>

            <div className="sa2-card">
              <h4 style={{ marginTop: 0, fontSize: 14, fontWeight: 700 }}>Active Ads ({mediaStore.ads.length})</h4>
              <div className="sa2-table-wrap">
                <table className="sa2-table">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Type</th>
                      <th>Portal</th>
                      <th>Slot</th>
                      <th>City</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mediaStore.ads.length === 0 ? (
                      <tr><td colSpan={6} style={{ textAlign: 'center', color: '#94a3b8', padding: 18 }}>No ads published yet.</td></tr>
                    ) : (
                      mediaStore.ads.map((ad) => (
                        <tr key={ad.id}>
                          <td style={{ fontWeight: 600 }}>{ad.title}</td>
                          <td><span className="sa2-pill sa2-pill-purple">{ad.mediaType}</span></td>
                          <td>{ad.targetPortal || ad.targetAudience}</td>
                          <td>{ad.slot}</td>
                          <td>{ad.city}</td>
                          <td>
                            <button type="button" className="sa2-btn-danger" onClick={() => handleDeleteMedia('ad', ad.id)}>
                              <Trash2 size={12} /> Delete
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );

      case 'brand-logos':
        return (
          <div className="sa2-card">
            <h3 style={{ marginTop: 0, fontSize: 15, fontWeight: 700 }}>
              {editingLogoId ? 'Edit / Change Brand Logo' : 'Brand Logos Manager (Synced to User & Business Portals)'}
            </h3>
            <form onSubmit={handleCreateLogo} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 14 }}>
              <input
                className="sa2-input"
                style={{ maxWidth: 190 }}
                placeholder="Brand Name"
                value={logoForm.name}
                onChange={(e) => setLogoForm((p) => ({ ...p, name: e.target.value }))}
              />
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '7px 12px',
                  border: '1.5px dashed #6366f1',
                  borderRadius: 8,
                  background: '#eef2ff',
                  color: '#3730a3',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <span>Upload Logo Image</span>
                <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleLogoFileUpload} />
              </label>
              <input
                className="sa2-input"
                style={{ maxWidth: 230 }}
                placeholder="Or paste Image URL (PNG/SVG)"
                value={logoForm.logoUrl}
                onChange={(e) => setLogoForm((p) => ({ ...p, logoUrl: e.target.value }))}
              />
              <select
                className="sa2-select"
                style={{ maxWidth: 130 }}
                value={logoForm.tier}
                onChange={(e) => setLogoForm((p) => ({ ...p, tier: e.target.value }))}
              >
                <option value="OEM">OEM</option>
                <option value="SPONSOR">Sponsor</option>
                <option value="PARTNER">Partner</option>
              </select>
              {logoForm.logoUrl && (
                <img
                  src={logoForm.logoUrl}
                  alt="Preview"
                  style={{ height: 36, width: 54, objectFit: 'contain', borderRadius: 6, border: '1px solid #e2e8f0', background: '#fff', padding: 2 }}
                />
              )}
              <button type="submit" className="sa2-btn-primary">
                <Plus size={14} /> {editingLogoId ? 'Save Changes' : 'Add Brand Logo'}
              </button>
              {editingLogoId && (
                <button
                  type="button"
                  className="sa2-btn-secondary"
                  onClick={() => {
                    setEditingLogoId(null);
                    setLogoForm({ name: '', logoUrl: '', tier: 'OEM' });
                  }}
                >
                  Cancel
                </button>
              )}
            </form>
            {mediaMsg && <div className="sa2-alert-success" style={{ marginBottom: 12 }}>{mediaMsg}</div>}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 12 }}>
              {mediaStore.brandLogos.map((logo) => (
                <div key={logo.id} style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: 12, textAlign: 'center', background: '#ffffff' }}>
                  <img src={logo.logoUrl || logo.imageUrl} alt={logo.name} style={{ height: 48, objectFit: 'contain', margin: '0 auto 8px' }} />
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{logo.name}</div>
                  <div style={{ fontSize: 11, color: '#64748b', marginBottom: 10 }}>{logo.tier || 'OEM'}</div>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: 6 }}>
                    <button
                      type="button"
                      className="sa2-btn-secondary"
                      onClick={() => {
                        setEditingLogoId(logo.id);
                        setLogoForm({
                          name: logo.name || '',
                          logoUrl: logo.logoUrl || logo.imageUrl || '',
                          tier: logo.tier || 'OEM',
                        });
                      }}
                    >
                      Change
                    </button>
                    <button type="button" className="sa2-btn-danger" onClick={() => handleDeleteMedia('logo', logo.id)}>
                      <Trash2 size={12} /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      // ── 10. VEHICLES MARKETPLACE & SERVICES ──
      case 'catalog-category':
        return isCreateAction ? <CategoryCreate /> : isEditAction ? <CategoryUpdate /> : <CategoryList />;
      case 'catalog-subcategory':
        return isCreateAction ? <SubCategoryCreate /> : isEditAction ? <SubCategoryUpdate /> : <SubCategoryList />;
      case 'catalog-products':
      case 'new-vehicles-catalog':
        return (isCreateAction || isEditAction) ? <ProductCreateMaroon /> : <ProductList />;
      case 'used-vehicles-queue':
        return <UsedVehiclesManager />;
      case 'spare-parts':
        return <SparePartsHub />;

      // ── 11. FINANCE & FTL CARRIER ──
      case 'finance-pl':
        return <FinanceOverviewPL />;
      case 'b2b-invoices':
        return <B2BInvoicesTracker />;
      case 'captain-business-payouts':
        return (
          <div className="sa2-card">
            <h3 style={{ marginTop: 0, fontSize: 15, fontWeight: 700 }}>Captain & Business Payouts</h3>
            {rbacData.payouts.length === 0 ? (
              <p style={{ color: '#64748b', fontSize: 13 }}>No pending payout requests. Clean slate.</p>
            ) : (
              <div className="sa2-table-wrap">
                <table className="sa2-table">
                  <thead>
                    <tr>
                      <th>Payout ID</th>
                      <th>Partner</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rbacData.payouts.map((p) => (
                      <tr key={p.id}>
                        <td>{p.id}</td>
                        <td>{p.partnerName}</td>
                        <td>₹{p.amount}</td>
                        <td>{p.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );

      // ── 12. SUPPORT, DISPUTES & QUALITY ──
      case 'catalog-reviews':
      case 'reviews-audits':
        return <Reviews />;

      // ── DEFAULT MODULE VIEW FOR REMAINING SPECIALIZED ITEMS ──
      default:
        return (
          <div className="sa2-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <Building2 size={18} color="#2a1373" />
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>{activeItem.label}</h3>
            </div>
            <p style={{ fontSize: 13, color: '#475569', margin: '0 0 14px' }}>{activeItem.desc}</p>
            {activeGroup.id === 'rides-transit' && activeItem.id === 'on-demand-rides' ? (
              <RideCaptainsPage />
            ) : activeGroup.id === 'rides-transit' && activeItem.id === 'multi-leg-group' ? (
              <RideTransitOrdersPage onlyGroupTours />
            ) : activeGroup.id === 'rides-transit' && activeItem.id === 'seat-berth-swaps' ? (
              <SeatBerthSwapsAdmin />
            ) : activeGroup.id === 'warehouse-inventory' && activeItem.id === 'warehouse-monitor' ? (
              <LiveWarehouseMonitor />
            ) : (
              <div style={{ padding: 16, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: 12.5, color: '#334155' }}>
                Module <strong>{activeGroup.number}. {activeGroup.title} → {activeItem.label}</strong> is active and ready for live operational records.
              </div>
            )}
          </div>
        );
    }
  };

  return (
    <main className="sa2-main">
      <div className="sa2-breadcrumb">
        <div>
          <h1 className="sa2-title">{activeItem.label}</h1>
          <p className="sa2-subtitle">
            {activeGroup.number}. {activeGroup.title} · {activeItem.desc}
          </p>
        </div>
        <span className="sa2-pill sa2-pill-purple">Super Admin V2</span>
      </div>

      {customContent ? customContent : renderContent()}
    </main>
  );
}
