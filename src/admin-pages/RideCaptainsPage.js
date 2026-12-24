import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { io as socketIO } from 'socket.io-client';
import { toast } from 'react-toastify';
import { getAdminCaptains, updateAdminCaptainStatus } from '../services/api';
import { maskMobile, maskAadhaar } from '../utils/masking';

const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  'http://localhost:5000';

const STATUS_BADGE = {
  PENDING: 'bg-amber-100 text-amber-800',
  APPROVED: 'bg-green-100 text-green-700',
  REJECTED: 'bg-red-100 text-red-700',
  SUSPENDED: 'bg-gray-200 text-gray-700',
};

const CATEGORY_BADGE = {
  BIKE: 'bg-blue-100 text-blue-800',
  AUTO: 'bg-yellow-100 text-yellow-800',
  CAR: 'bg-purple-100 text-purple-800',
};

export default function RideCaptainsPage() {
  const [captains, setCaptains] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);

  const loadCaptains = useCallback(async () => {
    try {
      const { data } = await getAdminCaptains();
      setCaptains(Array.isArray(data?.captains) ? data.captains : []);
    } catch {
      toast.error('Failed to load captains.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => loadCaptains(), 0);
    return () => window.clearTimeout(timer);
  }, [loadCaptains]);

  // Real-time Socket.io sync for captain:registered and captain:updated
  useEffect(() => {
    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem('superadmin_token') || localStorage.getItem('token') || ''
        : '';

    const socket = socketIO(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      auth: token ? { token } : undefined,
    });

    socket.on('connect', () => {
      socket.emit('join_portal_room', { role: 'ADMIN' });
    });

    socket.on('captain:registered', (newCaptain) => {
      if (!newCaptain || !newCaptain.id) return;
      setCaptains((prev) => {
        if (prev.some((c) => c.id === newCaptain.id)) return prev;
        return [newCaptain, ...prev];
      });
      toast.info(`New ${newCaptain.captainProfile?.vehicleCategory || ''} captain registered: ${newCaptain.name}`);
    });

    socket.on('captain:updated', (updatedCaptain) => {
      if (!updatedCaptain || !updatedCaptain.id) return;
      setCaptains((prev) =>
        prev.map((c) => (c.id === updatedCaptain.id ? { ...c, ...updatedCaptain } : c)),
      );
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const handleStatusChange = async (id, nextStatus) => {
    setUpdatingId(id);
    try {
      const { data } = await updateAdminCaptainStatus(id, nextStatus, 'Admin');
      const updated = data?.captain;
      setCaptains((prev) =>
        prev.map((c) => (c.id === id ? (updated ? { ...c, ...updated } : {
          ...c,
          captainProfile: { ...c.captainProfile, verificationStatus: nextStatus },
        }) : c)),
      );
      toast.success(`Captain status updated to ${nextStatus}`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update captain status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const counts = useMemo(() => {
    const c = { ALL: captains.length, BIKE: 0, AUTO: 0, CAR: 0, PENDING: 0, APPROVED: 0 };
    captains.forEach((cap) => {
      const cat = String(cap.captainProfile?.vehicleCategory || '').toUpperCase();
      const st = String(cap.captainProfile?.verificationStatus || 'PENDING').toUpperCase();
      if (cat === 'BIKE' || cat === 'AUTO' || cat === 'CAR') c[cat] += 1;
      if (st === 'PENDING') c.PENDING += 1;
      if (st === 'APPROVED') c.APPROVED += 1;
    });
    return c;
  }, [captains]);

  const filtered = useMemo(() => {
    return captains.filter((cap) => {
      const p = cap.captainProfile || {};
      if (categoryFilter !== 'ALL' && String(p.vehicleCategory).toUpperCase() !== categoryFilter) {
        return false;
      }
      if (statusFilter !== 'ALL' && String(p.verificationStatus || 'PENDING').toUpperCase() !== statusFilter) {
        return false;
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          String(p.fullName || cap.name || '').toLowerCase().includes(q) ||
          String(p.generatedEmail || cap.email || '').toLowerCase().includes(q) ||
          String(p.vehicleNumber || '').toLowerCase().includes(q) ||
          String(p.licenseNumber || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [captains, categoryFilter, statusFilter, search]);

  return (
    <div className="space-y-5">
      <div className="page-header flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="page-title">Ride Captains &amp; Verification</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Review live camera photos, generated @bnxmail.com emails, vehicle/RC/DL details, and approve captains
          </p>
        </div>
        <button type="button" onClick={loadCaptains} className="btn-secondary text-xs">
          <i className="fa fa-refresh mr-1" /> Refresh
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Captains', value: counts.ALL, icon: 'fa-users', color: '#52378A' },
          { label: 'Pending Approval', value: counts.PENDING, icon: 'fa-clock-o', color: '#52378A' },
          { label: 'Approved Captains', value: counts.APPROVED, icon: 'fa-check-circle', color: '#52378A' },
          { label: 'Bike / Auto / Car', value: `${counts.BIKE} / ${counts.AUTO} / ${counts.CAR}`, icon: 'fa-car', color: '#52378A' },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-xl p-4 text-white flex items-center gap-3 shadow"
            style={{ backgroundColor: card.color }}
          >
            <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0">
              <i className={`fa ${card.icon} text-yellow-200`} />
            </div>
            <div>
              <p className="text-xs font-semibold text-yellow-200 uppercase tracking-wide">{card.label}</p>
              <p className="text-xl font-bold">{card.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Category & Search Controls */}
      <div className="bg-white rounded-xl shadow-sm p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {['ALL', 'BIKE', 'AUTO', 'CAR'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                categoryFilter === cat
                  ? 'text-white border-transparent'
                  : 'bg-white text-gray-700 border-gray-200'
              }`}
              style={categoryFilter === cat ? { backgroundColor: '#52378A' } : {}}
            >
              {cat} ({counts[cat] ?? 0})
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 flex-1 justify-end min-w-[240px]">
          <input
            type="text"
            className="kanchira-input max-w-xs"
            placeholder="Search name, @bnxmail.com, vehicle #, DL..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="kanchira-input w-auto"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'].map((st) => (
              <option key={st} value={st}>
                {st === 'ALL' ? 'All Statuses' : st}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Captains Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
        {loading ? (
          <div className="flex justify-center py-12">
            <div
              className="spinner"
              style={{
                width: 36,
                height: 36,
                borderTopColor: '#52378A',
                borderColor: 'rgba(100,1,1,0.2)',
                borderWidth: 4,
              }}
            />
          </div>
        ) : (
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="text-white text-xs uppercase" style={{ backgroundColor: '#52378A' }}>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Live Photo &amp; Name</th>
                <th className="px-4 py-3">Generated Email</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Vehicle / RC / DL</th>
                <th className="px-4 py-3">Mobile</th>
                <th className="px-4 py-3">Aadhaar</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center text-gray-500 py-10">
                    No captain registrations found.
                  </td>
                </tr>
              ) : (
                filtered.map((cap, idx) => {
                  const p = cap.captainProfile || {};
                  const status = String(p.verificationStatus || 'PENDING').toUpperCase();
                  const cat = String(p.vehicleCategory || 'BIKE').toUpperCase();
                  return (
                    <tr key={cap.id || idx} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-gray-500">{idx + 1}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {p.livePhotoUrl ? (
                            <img
                              src={p.livePhotoUrl}
                              alt={p.fullName || cap.name}
                              onClick={() => setPhotoPreview(p.livePhotoUrl)}
                              className="w-11 h-11 rounded-full object-cover border border-gray-200 cursor-pointer flex-shrink-0"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-full bg-gray-200 flex items-center justify-center text-xs text-gray-500 flex-shrink-0">
                              N/A
                            </div>
                          )}
                          <div>
                            <div className="font-semibold text-gray-800">{p.fullName || cap.name}</div>
                            <div className="text-xs text-gray-500">DOB: {p.dateOfBirth || '—'}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-blue-700">
                        {p.generatedEmail || cap.email}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${CATEGORY_BADGE[cat] || 'bg-gray-100 text-gray-700'}`}>
                          {cat}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs space-y-0.5">
                        <div><strong>Veh:</strong> {p.vehicleNumber || '—'}</div>
                        <div><strong>RC:</strong> {p.rcNumber || '—'}</div>
                        <div><strong>DL:</strong> {p.licenseNumber || '—'}</div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">{maskMobile(p.mobileNumber || cap.phone)}</td>
                      <td className="px-4 py-3 font-mono text-xs">{maskAadhaar(p.aadhaarNumber)}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${STATUS_BADGE[status] || 'bg-gray-100 text-gray-700'}`}>
                          {status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {status !== 'APPROVED' && (
                            <button
                              type="button"
                              disabled={updatingId === cap.id}
                              onClick={() => handleStatusChange(cap.id, 'APPROVED')}
                              className="px-2.5 py-1 rounded bg-green-600 hover:bg-green-700 text-white text-xs font-semibold border-0 cursor-pointer"
                            >
                              Approve
                            </button>
                          )}
                          {status !== 'REJECTED' && (
                            <button
                              type="button"
                              disabled={updatingId === cap.id}
                              onClick={() => handleStatusChange(cap.id, 'REJECTED')}
                              className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-700 text-white text-xs font-semibold border-0 cursor-pointer"
                            >
                              Reject
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        )}
      </div>

      {photoPreview && (
        <div className="modal-overlay" onClick={() => setPhotoPreview(null)}>
          <div className="bg-white rounded-xl p-4 max-w-md w-full mx-4" onClick={(e) => e.stopPropagation()}>
            <img src={photoPreview} alt="Captain Live Photo" className="w-full rounded-lg object-contain max-h-[70vh]" />
            <div className="flex justify-end mt-3">
              <button type="button" className="btn-secondary text-xs" onClick={() => setPhotoPreview(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

