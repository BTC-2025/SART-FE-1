'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import {
  ADMIN_ROLE_TEMPLATES,
  ALL_PERMISSIONS,
  VEHICLE_SCOPES,
} from '../../config/adminPermissions';
import { formatDuration } from '../../hooks/useAdminPresence';
import '../adminNeonTheme.css';

export default function RbacRolesConsole({ actorEmail = 'balajiravi@bnxmail.com' }) {
  const [section, setSection] = useState('roles'); // 'roles' | 'directory' | 'presence' | 'payouts' | 'audit'
  const [admins, setAdmins] = useState([]);
  const [presence, setPresence] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Create Admin Form
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [adminRole, setAdminRole] = useState('KYC_ADMIN');
  const [selectedPerms, setSelectedPerms] = useState(ADMIN_ROLE_TEMPLATES.KYC_ADMIN.permissions);
  const [vehicleTypes, setVehicleTypes] = useState(['ALL']);
  const [creating, setCreating] = useState(false);

  const loadRbac = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/rbac', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setAdmins(data.admins || []);
        setPresence(data.presence || []);
        setPayouts(data.payouts || []);
        setAuditLogs(data.auditLogs || []);
      }
    } catch {
      toast.error('Failed to load RBAC console data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRbac();
  }, [loadRbac]);

  const handleRoleChange = (nextRole) => {
    setAdminRole(nextRole);
    const tpl = ADMIN_ROLE_TEMPLATES[nextRole];
    setSelectedPerms(tpl ? [...tpl.permissions] : []);
  };

  const togglePerm = (perm) => {
    setSelectedPerms((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const toggleVehicle = (vt) => {
    if (vt === 'ALL') {
      setVehicleTypes(['ALL']);
      return;
    }
    setVehicleTypes((prev) => {
      const cleaned = prev.filter((x) => x !== 'ALL');
      const next = cleaned.includes(vt) ? cleaned.filter((x) => x !== vt) : [...cleaned, vt];
      return next.length === 0 ? ['ALL'] : next;
    });
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim().endsWith('@bnxmail.com')) {
      toast.error('Enter full name and a valid @bnxmail.com email');
      return;
    }
    setCreating(true);
    try {
      const res = await fetch('/api/admin/rbac', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'CREATE_ADMIN',
          name: name.trim(),
          email: email.trim(),
          mobile: mobile.trim(),
          adminRole,
          permissions: selectedPerms,
          assignedVehicleTypes: vehicleTypes,
          actorEmail,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        toast.error(data.message || 'Could not create admin');
        return;
      }
      toast.success(`Created ${data.admin.email} (${data.admin.adminRole})`);
      setName('');
      setEmail('');
      setMobile('');
      loadRbac();
    } catch {
      toast.error('Error creating admin');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (adm) => {
    const res = await fetch('/api/admin/rbac', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'UPDATE_ADMIN',
        id: adm.id,
        isActive: !adm.isActive,
        actorEmail,
      }),
    });
    const data = await res.json();
    if (data.success) {
      toast.success(`${adm.name} marked ${!adm.isActive ? 'ACTIVE' : 'SUSPENDED'}`);
      loadRbac();
    }
  };

  const handleProcessPayout = async (txn, nextStatus) => {
    const utr = nextStatus === 'COMPLETED' ? window.prompt('Enter Bank UTR Number:', `UTR${Date.now().toString().slice(-8)}`) : null;
    if (nextStatus === 'COMPLETED' && !utr) return;
    const res = await fetch('/api/admin/rbac', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'PROCESS_PAYOUT',
        transactionId: txn.transactionId,
        status: nextStatus,
        utrNumber: utr,
        actorEmail,
      }),
    });
    const data = await res.json();
    if (data.success) {
      toast.success(`Payout ${txn.transactionId} → ${nextStatus}`);
      loadRbac();
    }
  };

  return (
    <div className="sart-neon-portal rounded-3xl p-6 space-y-6">
      {/* Header + Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-white tracking-tight">
            18-Role Super Admin RBAC, Presence &amp; Payouts
          </h2>
          <p className="text-xs text-purple-200/80 mt-0.5">
            Create unlimited @bnxmail.com admins, scope vehicles, monitor live tab-switch presence, and audit payouts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'roles', label: 'Create Admin & 18 Roles' },
            { id: 'directory', label: `Admin Directory (${admins.length})` },
            { id: 'presence', label: `Live Presence (${presence.length})` },
            { id: 'payouts', label: `Payouts (${payouts.length})` },
            { id: 'audit', label: `Audit Logs (${auditLogs.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSection(t.id)}
              className={`px-4 py-2 text-xs font-bold cursor-pointer ${
                section === t.id ? 'sart-neon-pill-btn' : 'sart-neon-outline-pill'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {section === 'roles' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Create Admin Form */}
          <form onSubmit={handleCreateAdmin} className="lg:col-span-5 sart-neon-card p-5 space-y-4">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-purple-200">
              Create Unlimited Admin (@bnxmail.com)
            </h3>
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full text-xs sart-neon-input"
            />
            <input
              type="email"
              placeholder="Email (e.g. kyc.ops@bnxmail.com)"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full text-xs sart-neon-input"
            />
            <input
              type="text"
              placeholder="Registered Mobile (for SMS/WhatsApp)"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              className="w-full text-xs sart-neon-input"
            />

            <div>
              <label className="block text-[11px] font-bold text-purple-200 mb-1.5 uppercase">
                Role Template (17 Specialized + Custom)
              </label>
              <select
                value={adminRole}
                onChange={(e) => handleRoleChange(e.target.value)}
                className="w-full text-xs sart-neon-input"
              >
                {Object.entries(ADMIN_ROLE_TEMPLATES).map(([key, tpl]) => (
                  <option key={key} value={key} className="bg-[#12062b] text-white">
                    {tpl.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-purple-200 mb-1.5 uppercase">
                Assigned Vehicle Scopes
              </label>
              <div className="flex flex-wrap gap-1.5">
                {VEHICLE_SCOPES.map((vt) => (
                  <button
                    key={vt}
                    type="button"
                    onClick={() => toggleVehicle(vt)}
                    className={`px-3 py-1 text-[11px] font-bold cursor-pointer ${
                      vehicleTypes.includes(vt) ? 'sart-neon-pill-btn' : 'sart-neon-outline-pill'
                    }`}
                  >
                    {vt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-purple-200 mb-1.5 uppercase">
                Granular Permissions ({selectedPerms.length} selected)
              </label>
              <div className="max-h-44 overflow-y-auto grid grid-cols-2 gap-1.5 pr-1">
                {ALL_PERMISSIONS.map((perm) => (
                  <label
                    key={perm}
                    className="flex items-center gap-1.5 text-[11px] text-purple-100 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedPerms.includes(perm)}
                      onChange={() => togglePerm(perm)}
                      className="accent-fuchsia-500"
                    />
                    <span className="truncate">{perm}</span>
                  </label>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={creating}
              className="w-full py-2.5 text-xs uppercase cursor-pointer sart-neon-pill-btn"
            >
              {creating ? 'Creating Admin...' : 'Create Admin Account'}
            </button>
          </form>

          {/* 18-Role Matrix */}
          <div className="lg:col-span-7 sart-neon-card p-5 space-y-3">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-purple-200">
              Specialized Admin Roles Matrix (0–17)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[520px] overflow-y-auto pr-1">
              {Object.entries(ADMIN_ROLE_TEMPLATES).map(([key, tpl]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleRoleChange(key)}
                  className={`text-left p-3 rounded-2xl border transition cursor-pointer ${
                    adminRole === key
                      ? 'border-fuchsia-400 bg-fuchsia-950/40'
                      : 'border-purple-500/30 bg-purple-950/20 hover:border-purple-400'
                  }`}
                >
                  <div className="text-xs font-extrabold text-white">{tpl.label}</div>
                  <div className="text-[10.5px] text-purple-300 mt-0.5">{key}</div>
                  <div className="text-[10px] text-purple-200/70 mt-1 truncate">
                    {tpl.permissions.length ? tpl.permissions.join(', ') : 'Super Admin picks any permissions'}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'directory' && (
        <div className="sart-neon-card p-5 overflow-x-auto">
          <table className="w-full text-left text-xs sart-neon-table">
            <thead>
              <tr>
                <th className="py-2.5 px-3">Admin</th>
                <th className="py-2.5 px-3">Role</th>
                <th className="py-2.5 px-3">Vehicle Scope</th>
                <th className="py-2.5 px-3">Permissions</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {admins.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-purple-200/70">
                    {loading ? 'Loading...' : 'No specialized admins created yet.'}
                  </td>
                </tr>
              ) : (
                admins.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-white">{a.name}</div>
                      <div className="text-[11px] text-purple-300">{a.email}</div>
                    </td>
                    <td className="py-2.5 px-3 font-bold text-fuchsia-300">{a.adminRole}</td>
                    <td className="py-2.5 px-3">{(a.assignedVehicleTypes || ['ALL']).join(', ')}</td>
                    <td className="py-2.5 px-3 max-w-xs truncate">{(a.permissions || []).join(', ')}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold ${
                          a.isActive ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {a.isActive ? 'ACTIVE' : 'SUSPENDED'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(a)}
                        className="px-3 py-1 text-[11px] cursor-pointer sart-neon-outline-pill"
                      >
                        {a.isActive ? 'Suspend' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {section === 'presence' && (
        <div className="sart-neon-card p-5 overflow-x-auto">
          <table className="w-full text-left text-xs sart-neon-table">
            <thead>
              <tr>
                <th className="py-2.5 px-3">Admin &amp; Role</th>
                <th className="py-2.5 px-3">Live Status</th>
                <th className="py-2.5 px-3">Last State Change</th>
                <th className="py-2.5 px-3">Total Active</th>
                <th className="py-2.5 px-3">Total Inactive</th>
              </tr>
            </thead>
            <tbody>
              {presence.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-purple-200/70">
                    No active admin presence sessions recorded yet.
                  </td>
                </tr>
              ) : (
                presence.map((s) => (
                  <tr key={s.sessionId}>
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-white">{s.adminName}</div>
                      <div className="text-[11px] text-purple-300">
                        {s.adminEmail} • {s.adminRole}
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold ${
                          s.currentStatus === 'ACTIVE'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : s.currentStatus === 'INACTIVE'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-slate-500/20 text-slate-300'
                        }`}
                      >
                        {s.currentStatus}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-purple-200">
                      {new Date(s.lastStateChangedAt).toLocaleTimeString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-emerald-300">
                      {formatDuration(s.totalActiveSeconds)}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-amber-300">
                      {formatDuration(s.totalInactiveSeconds)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {section === 'payouts' && (
        <div className="sart-neon-card p-5 overflow-x-auto">
          <table className="w-full text-left text-xs sart-neon-table">
            <thead>
              <tr>
                <th className="py-2.5 px-3">Txn ID</th>
                <th className="py-2.5 px-3">Payee</th>
                <th className="py-2.5 px-3">From Account → To Account</th>
                <th className="py-2.5 px-3">Net Amount</th>
                <th className="py-2.5 px-3">Status / UTR</th>
                <th className="py-2.5 px-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {payouts.map((p) => (
                <tr key={p.transactionId}>
                  <td className="py-2.5 px-3 font-bold text-fuchsia-300">{p.transactionId}</td>
                  <td className="py-2.5 px-3">
                    <div className="font-bold text-white">{p.payeeName}</div>
                    <div className="text-[11px] text-purple-300">{p.payeeType}</div>
                  </td>
                  <td className="py-2.5 px-3 text-[11px] text-purple-100">
                    <div>
                      <strong>{p.fromAccount?.accountLabel}</strong> ({p.fromAccount?.maskedAccountNo})
                    </div>
                    <div className="text-fuchsia-300">
                      → {p.toAccount?.accountHolderName} ({p.toAccount?.method}: {p.toAccount?.maskedAccountNoOrUpi})
                    </div>
                  </td>
                  <td className="py-2.5 px-3 font-extrabold text-white">
                    ₹{Number(p.netTransferAmount || 0).toLocaleString('en-IN')}
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-purple-500/25 text-purple-200">
                      {p.status}
                    </span>
                    {p.utrNumber && <div className="text-[10.5px] text-emerald-300 mt-0.5">{p.utrNumber}</div>}
                  </td>
                  <td className="py-2.5 px-3">
                    {p.status === 'PENDING' && (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleProcessPayout(p, 'COMPLETED')}
                          className="px-3 py-1 text-[11px] cursor-pointer sart-neon-pill-btn"
                        >
                          Approve &amp; UTR
                        </button>
                        <button
                          type="button"
                          onClick={() => handleProcessPayout(p, 'REJECTED')}
                          className="px-3 py-1 text-[11px] cursor-pointer sart-neon-outline-pill"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {section === 'audit' && (
        <div className="sart-neon-card p-5 overflow-x-auto">
          <table className="w-full text-left text-xs sart-neon-table">
            <thead>
              <tr>
                <th className="py-2.5 px-3">Time</th>
                <th className="py-2.5 px-3">Actor</th>
                <th className="py-2.5 px-3">Action</th>
                <th className="py-2.5 px-3">Target</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-purple-200/70">
                    No audit entries yet.
                  </td>
                </tr>
              ) : (
                auditLogs.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2.5 px-3 text-purple-200">
                      {new Date(l.createdAt).toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3">
                      {l.actorEmail} ({l.actorRole})
                    </td>
                    <td className="py-2.5 px-3 font-bold text-fuchsia-300">{l.action}</td>
                    <td className="py-2.5 px-3">{l.targetId}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
