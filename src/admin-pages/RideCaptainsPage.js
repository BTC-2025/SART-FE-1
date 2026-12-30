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
  const [rideOtps, setRideOtps] = useState([]);
  const [sendingOtpId, setSendingOtpId] = useState(null);

  const loadRideOtps = useCallback(async () => {
    try {
      const res = await fetch('http://localhost:5000/api/rides/admin/ride-otps');
      const data = await res.json();
      if (data?.success && Array.isArray(data.rides)) {
        setRideOtps(data.rides);
      }
    } catch {}
  }, []);

  const handleSendRideOtp = async (orderId) => {
    setSendingOtpId(orderId);
    try {
      let adminLabel = 'Super Admin';
      try {
        const raw = localStorage.getItem('superadmin') || localStorage.getItem('admin');
        if (raw) {
          const parsed = JSON.parse(raw);
          adminLabel = parsed?.department ? `${parsed.name || parsed.email} (${parsed.department})` : (parsed?.name || parsed?.email || 'Super Admin');
        }
      } catch {}
      const res = await fetch('http://localhost:5000/api/rides/admin/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, sentBy: adminLabel }),
      });
      const data = await res.json();
      if (data?.success) {
        toast.success(data.message || `OTP ${data.otp} sent via WhatsApp & SMS!`);
        loadRideOtps();
      } else {
        toast.error(data?.message || 'Failed to send OTP.');
      }
    } catch {
      toast.error('Failed to dispatch Ride OTP.');
    } finally {
      setSendingOtpId(null);
    }
  };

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
    const timer = window.setTimeout(() => {
      loadCaptains();
      loadRideOtps();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadCaptains, loadRideOtps]);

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
        <button type="button" onClick={() => { loadCaptains(); loadRideOtps(); }} className="btn-secondary text-xs">
          <i className="fa fa-refresh mr-1" /> Refresh
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { label: 'Total Captains', value: counts.ALL, icon: 'fa-users' },
          { label: 'Pending Approval', value: counts.PENDING, icon: 'fa-clock-o' },
          { label: 'Approved Captains', value: counts.APPROVED, icon: 'fa-check-circle' },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-xl p-3.5 bg-white border border-slate-200 flex items-center gap-3 shadow-xs"
          >
            <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center flex-shrink-0">
              <i className={`fa ${card.icon}`} />
            </div>
            <div>
              <p className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wide">{card.label}</p>
              <p className="text-lg font-extrabold text-slate-900">{card.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Live Ride OTPs & WhatsApp / SMS Dispatch (Super Admin & Dept Admins) */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div>
            <h2 className="text-xs font-extrabold text-slate-900 uppercase tracking-wide">
              Live Ride OTPs &amp; WhatsApp / SMS Dispatch
            </h2>
            <p className="text-[11px] text-slate-500">
              Super Admin &amp; assigned Department Admins can view the 4-digit Ride OTP and send it to the customer&apos;s WhatsApp &amp; SMS.
            </p>
          </div>
          <button type="button" onClick={loadRideOtps} className="btn-secondary text-[11px]">
            <i className="fa fa-refresh mr-1" /> Refresh OTPs
          </button>
        </div>
        {rideOtps.length === 0 ? (
          <div className="text-xs text-slate-500 py-3">No active or accepted ride bookings right now.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="kanchira-table text-[11px] w-full">
              <thead>
                <tr>
                  <th>Booking ID</th>
                  <th>Customer</th>
                  <th>Captain</th>
                  <th>Route</th>
                  <th>Status</th>
                  <th>Ride OTP</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {rideOtps.map((r) => (
                  <tr key={r.orderId}>
                    <td className="font-mono font-bold text-indigo-700">{r.orderId}</td>
                    <td>
                      <div className="font-semibold">{r.customerName}</div>
                      <div className="text-[10px] text-slate-500">{r.customerPhone || '—'}</div>
                    </td>
                    <td>{r.captainName}</td>
                    <td className="max-w-[220px] truncate" title={`${r.pickupLoc} -> ${r.dropLoc}`}>
                      {r.pickupLoc} → {r.dropLoc}
                    </td>
                    <td>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700">
                        {r.status}
                      </span>
                    </td>
                    <td>
                      <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 font-mono font-extrabold text-emerald-700 text-xs">
                        {r.otp}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        disabled={sendingOtpId === r.orderId}
                        onClick={() => handleSendRideOtp(r.orderId)}
                        className="px-2.5 py-1 rounded-md border-0 bg-green-600 hover:bg-green-700 text-white text-[10.5px] font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <i className="fa fa-whatsapp mr-1" />
                        {sendingOtpId === r.orderId ? 'Sending...' : 'Send OTP (WhatsApp & SMS)'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Category & Search Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap gap-1.5">
          {['ALL', 'BIKE', 'AUTO', 'CAR'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1 rounded-full text-[11px] font-semibold border cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {cat} ({counts[cat] ?? 0})
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 justify-end">
          <input
            type="text"
            className="w-56 border border-slate-300 rounded-lg px-3 py-1.5 text-xs bg-white text-slate-800 outline-none"
            placeholder="Search name, email, vehicle..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white text-slate-800 outline-none"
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
          <table className="w-full text-[11px] text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 text-[11px] uppercase">
                <th className="px-2.5 py-2.5">#</th>
                <th className="px-2.5 py-2.5">Photo &amp; Name</th>
                <th className="px-2.5 py-2.5">Email</th>
                <th className="px-2.5 py-2.5">Category</th>
                <th className="px-2.5 py-2.5">Vehicle / RC / DL</th>
                <th className="px-2.5 py-2.5 whitespace-nowrap">Mobile</th>
                <th className="px-2.5 py-2.5 whitespace-nowrap">Aadhaar</th>
                <th className="px-2.5 py-2.5">Status</th>
                <th className="px-2.5 py-2.5">Actions</th>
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
                    <tr key={cap.id || idx} className="hover:bg-slate-50">
                      <td className="px-2.5 py-2 text-gray-500">{idx + 1}</td>
                      <td className="px-2.5 py-2">
                        <div className="flex items-center gap-2">
                          {p.livePhotoUrl ? (
                            <img
                              src={p.livePhotoUrl}
                              alt={p.fullName || cap.name}
                              onClick={() => setPhotoPreview(p.livePhotoUrl)}
                              className="w-9 h-9 rounded-full object-cover border border-gray-200 cursor-pointer flex-shrink-0"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-gray-200 flex items-center justify-center text-[10px] text-gray-500 flex-shrink-0">
                              N/A
                            </div>
                          )}
                          <div>
                            <div className="font-semibold text-gray-800 whitespace-nowrap">{p.fullName || cap.name}</div>
                            <div className="text-[10px] text-gray-500 whitespace-nowrap">DOB: {p.dateOfBirth || '—'}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-2.5 py-2 font-mono text-[10.5px] text-blue-700 whitespace-nowrap">
                        {p.generatedEmail || cap.email}
                      </td>
                      <td className="px-2.5 py-2 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${CATEGORY_BADGE[cat] || 'bg-gray-100 text-gray-700'}`}>
                          {cat}
                        </span>
                      </td>
                      <td className="px-2.5 py-2 text-[10.5px] space-y-0.5 whitespace-nowrap">
                        <div><strong>Veh:</strong> {p.vehicleNumber || '—'}</div>
                        <div><strong>RC:</strong> {p.rcNumber || '—'}</div>
                        <div><strong>DL:</strong> {p.licenseNumber || '—'}</div>
                      </td>
                      <td className="px-2.5 py-2 font-mono text-[10.5px] whitespace-nowrap">{maskMobile(p.mobileNumber || cap.phone)}</td>
                      <td className="px-2.5 py-2 font-mono text-[10.5px] whitespace-nowrap">{maskAadhaar(p.aadhaarNumber)}</td>
                      <td className="px-2.5 py-2 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${STATUS_BADGE[status] || 'bg-gray-100 text-gray-700'}`}>
                          {status}
                        </span>
                      </td>
                      <td className="px-2.5 py-2 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          {status !== 'APPROVED' && (
                            <button
                              type="button"
                              disabled={updatingId === cap.id}
                              onClick={() => handleStatusChange(cap.id, 'APPROVED')}
                              className="px-2.5 py-1 rounded bg-green-600 hover:bg-green-700 text-white text-[11px] font-semibold border-0 cursor-pointer"
                            >
                              Approve
                            </button>
                          )}
                          {status !== 'REJECTED' && (
                            <button
                              type="button"
                              disabled={updatingId === cap.id}
                              onClick={() => handleStatusChange(cap.id, 'REJECTED')}
                              className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-700 text-white text-[11px] font-semibold border-0 cursor-pointer"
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

