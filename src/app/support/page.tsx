'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

const QUICK_REPLIES = [
  'Hi! Thanks for contacting SART Support. We are looking into your request now.',
  'Could you please share your Booking / Order ID so we can check this immediately?',
  'Your issue has been resolved. Please let us know if you need anything else!',
];

const STATUSES = ['New', 'Open', 'In Progress', 'Waiting for Reply', 'Resolved'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];
const CATEGORIES = ['All', 'Ride', 'Carriers', 'Rentals', 'Driver', 'Parking', 'Orders', 'Payments', 'General'];

export default function SupportWorkspacePage() {
  const [token, setToken] = useState('');
  const [agent, setAgent] = useState<any>(null);
  const [loginForm, setLoginForm] = useState({ email: 'support@sart.com', password: '' });
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [tickets, setTickets] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [requesterTab, setRequesterTab] = useState<'all' | 'customer' | 'business'>('all');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [search, setSearch] = useState('');

  const [replyText, setReplyText] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [sending, setSending] = useState(false);

  const [complaintModalOpen, setComplaintModalOpen] = useState(false);
  const [trackerOpen, setTrackerOpen] = useState(false);
  const [complaints, setComplaints] = useState<any[]>([]);
  const [complaintForm, setComplaintForm] = useState({
    category: 'System Error',
    severity: 'Medium',
    title: '',
    description: '',
    linkTicket: true,
  });

  useEffect(() => {
    const savedToken = localStorage.getItem('support_agent_token') || '';
    const savedUser = localStorage.getItem('support_agent_user');
    if (savedToken) {
      setToken(savedToken);
      if (savedUser) {
        try { setAgent(JSON.parse(savedUser)); } catch {}
      }
    }
  }, []);

  const authHeaders = useMemo(
    () => ({
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }),
    [token]
  );

  const loadTickets = useCallback(async () => {
    if (!token) return;
    try {
      const params = new URLSearchParams();
      if (requesterTab !== 'all') params.set('requesterType', requesterTab);
      if (statusFilter !== 'All') params.set('status', statusFilter);
      if (categoryFilter !== 'All') params.set('serviceCategory', categoryFilter);
      if (search.trim()) params.set('search', search.trim());

      const res = await fetch(`${BACKEND_URL}/api/support-agent/tickets?${params.toString()}`, {
        headers: authHeaders,
      });
      const data = await res.json();
      if (data.success) {
        setTickets(data.tickets || []);
        if (!selectedId && data.tickets?.length > 0) {
          setSelectedId(data.tickets[0]._id);
        }
      }
    } catch {}
  }, [token, requesterTab, statusFilter, categoryFilter, search, authHeaders, selectedId]);

  const loadComplaints = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(`${BACKEND_URL}/api/support-agent/complaints`, {
        headers: authHeaders,
      });
      const data = await res.json();
      if (data.success) setComplaints(data.complaints || []);
    } catch {}
  }, [token, authHeaders]);

  useEffect(() => {
    loadTickets();
    loadComplaints();
  }, [loadTickets, loadComplaints]);

  // Real-time Socket.IO updates
  useEffect(() => {
    if (!token) return;
    const socket = io(BACKEND_URL, { transports: ['websocket', 'polling'] });

    socket.on('support:ticket_created', (ticket: any) => {
      setTickets((prev) => [ticket, ...prev.filter((t) => t._id !== ticket._id)]);
    });

    socket.on('support:message', (payload: any) => {
      setTickets((prev) =>
        prev.map((t) =>
          t._id === payload.ticketId
            ? { ...t, status: payload.status || t.status, messages: [...(t.messages || []), payload.message] }
            : t
        )
      );
    });

    socket.on('support:ticket_updated', (updated: any) => {
      setTickets((prev) => prev.map((t) => (t._id === updated._id ? updated : t)));
    });

    socket.on('support:complaint_created', (complaint: any) => {
      setComplaints((prev) => [complaint, ...prev.filter((c) => c._id !== complaint._id)]);
    });

    return () => {
      socket.disconnect();
    };
  }, [token]);

  const selectedTicket = tickets.find((t) => t._id === selectedId) || null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/support-agent/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setLoginError(data.message || 'Login failed');
        return;
      }
      localStorage.setItem('support_agent_token', data.token);
      localStorage.setItem('support_agent_user', JSON.stringify(data.user));
      setToken(data.token);
      setAgent(data.user);
    } catch {
      setLoginError('Unable to reach backend server.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('support_agent_token');
    localStorage.removeItem('support_agent_user');
    setToken('');
    setAgent(null);
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyText.trim()) return;
    setSending(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/support-agent/tickets/${selectedTicket._id}/reply`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ text: replyText.trim(), isInternalNote }),
      });
      const data = await res.json();
      if (data.success && data.ticket) {
        setTickets((prev) => prev.map((t) => (t._id === data.ticket._id ? data.ticket : t)));
        setReplyText('');
      }
    } finally {
      setSending(false);
    }
  };

  const handleUpdateTicket = async (patch: { status?: string; priority?: string }) => {
    if (!selectedTicket) return;
    const res = await fetch(`${BACKEND_URL}/api/support-agent/tickets/${selectedTicket._id}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (data.success && data.ticket) {
      setTickets((prev) => prev.map((t) => (t._id === data.ticket._id ? data.ticket : t)));
    }
  };

  const handleRaiseComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaintForm.title.trim() || !complaintForm.description.trim()) return;
    const res = await fetch(`${BACKEND_URL}/api/support-agent/complaints`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        category: complaintForm.category,
        severity: complaintForm.severity,
        title: complaintForm.title.trim(),
        description: complaintForm.description.trim(),
        ticketId: complaintForm.linkTicket && selectedTicket ? selectedTicket._id : '',
        ticketNumber: complaintForm.linkTicket && selectedTicket ? selectedTicket.ticketNumber : '',
      }),
    });
    const data = await res.json();
    if (data.success) {
      if (data.complaint) {
        setComplaints((prev) => [data.complaint, ...prev.filter((c) => c._id !== data.complaint._id)]);
      } else {
        loadComplaints();
      }
      setComplaintModalOpen(false);
      setComplaintForm({ category: 'System Error', severity: 'Medium', title: '', description: '', linkTicket: true });
      setTrackerOpen(true);
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 p-4">
        <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-8">
          <h1 className="text-xl font-bold text-slate-900 text-center">SART Support Agent Portal</h1>
          <p className="text-xs text-slate-500 text-center mt-1 mb-6">
            Sign in with your Support Agent account
          </p>
          <form onSubmit={handleLogin} className="space-y-3">
            <input
              type="email"
              required
              value={loginForm.email}
              onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
              placeholder="support@sart.com"
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
            <input
              type="password"
              required
              value={loginForm.password}
              onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
              placeholder="Password (Support@2026)"
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
            {loginError && <p className="text-xs text-red-600">{loginError}</p>}
            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-2.5 rounded-lg bg-[#640101] text-white text-sm font-semibold cursor-pointer"
            >
              {loggingIn ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-slate-100">
      {/* Top Bar */}
      <header className="bg-[#640101] text-white px-5 py-3 flex items-center justify-between shadow">
        <div>
          <h1 className="font-bold text-base">SART Support Desk</h1>
          <p className="text-xs text-yellow-200">{agent?.name || 'Support Agent'} • Real-Time Workspace</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTrackerOpen(true)}
            className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-medium cursor-pointer"
          >
            Complaints Tracker ({complaints.length})
          </button>
          <button
            type="button"
            onClick={() => setComplaintModalOpen(true)}
            className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-semibold cursor-pointer"
          >
            + Raise Complaint
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="px-3 py-1.5 rounded-lg bg-black/25 hover:bg-black/40 text-xs cursor-pointer"
          >
            Logout
          </button>
        </div>
      </header>

      {/* 3-Column Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        {/* Left Panel: Ticket Queue */}
        <aside className="lg:col-span-3 bg-white border-r border-slate-200 flex flex-col overflow-hidden">
          <div className="p-3 border-b border-slate-200 space-y-2">
            <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-lg text-xs font-medium">
              {(['all', 'customer', 'business'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setRequesterTab(t)}
                  className={`py-1.5 rounded-md capitalize cursor-pointer ${
                    requesterTab === t ? 'bg-white shadow text-[#640101]' : 'text-slate-600'
                  }`}
                >
                  {t === 'customer' ? 'Users' : t}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ticket #, name, ref..."
              className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="border border-slate-300 rounded-lg px-2 py-1 text-xs bg-white"
              >
                <option value="All">All Statuses</option>
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="border border-slate-300 rounded-lg px-2 py-1 text-xs bg-white"
              >
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {tickets.length === 0 ? (
              <p className="p-6 text-center text-xs text-slate-400">No tickets found.</p>
            ) : (
              tickets.map((t) => (
                <button
                  key={t._id}
                  type="button"
                  onClick={() => setSelectedId(t._id)}
                  className={`w-full text-left p-3 hover:bg-slate-50 cursor-pointer ${
                    selectedId === t._id ? 'bg-amber-50 border-l-4 border-[#640101]' : ''
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">{t.ticketNumber}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-100 text-slate-700">
                      {t.status}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-900 mt-1 truncate">{t.subject}</p>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
                    <span>{t.requesterName}</span>
                    <span className="capitalize">{t.requesterType}</span>
                  </div>
                </button>
              ))
            )}
          </div>
        </aside>

        {/* Center Panel: Live Chat Thread */}
        <main className="lg:col-span-6 flex flex-col bg-slate-50 overflow-hidden">
          {!selectedTicket ? (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-400">
              Select a ticket from the queue
            </div>
          ) : (
            <>
              <div className="bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-sm text-slate-900">
                    {selectedTicket.ticketNumber} — {selectedTicket.subject}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {selectedTicket.serviceCategory} • {selectedTicket.requesterType.toUpperCase()}
                  </p>
                </div>
                {selectedTicket.status !== 'Resolved' && (
                  <button
                    type="button"
                    onClick={() => handleUpdateTicket({ status: 'Resolved' })}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Mark Solved
                  </button>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {(selectedTicket.messages || []).map((m: any, idx: number) => {
                  const isAgent = m.senderRole === 'support_agent' || m.senderRole === 'admin';
                  return (
                    <div
                      key={m._id || idx}
                      className={`max-w-[80%] rounded-xl p-3 text-xs shadow-sm ${
                        m.isInternalNote
                          ? 'ml-auto bg-amber-100 border border-amber-300 text-amber-950'
                          : isAgent
                          ? 'ml-auto bg-[#640101] text-white'
                          : 'bg-white border border-slate-200 text-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 mb-1 opacity-80 text-[10px]">
                        <span className="font-semibold">
                          {m.senderName} {m.isInternalNote ? '(Internal Note)' : ''}
                        </span>
                        <span>{m.createdAt ? new Date(m.createdAt).toLocaleTimeString() : ''}</span>
                      </div>
                      <p className="whitespace-pre-wrap">{m.text}</p>
                    </div>
                  );
                })}
              </div>

              {/* Quick Replies + Composer */}
              <div className="bg-white border-t border-slate-200 p-3 space-y-2">
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {QUICK_REPLIES.map((qr, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setReplyText(qr)}
                      className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-[11px] text-slate-700 whitespace-nowrap cursor-pointer"
                    >
                      {qr.slice(0, 38)}...
                    </button>
                  ))}
                </div>
                <form onSubmit={handleSendReply} className="space-y-2">
                  <textarea
                    rows={2}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={isInternalNote ? 'Write an internal note (hidden from user)...' : 'Write a reply...'}
                    className={`w-full border rounded-lg p-2 text-xs ${
                      isInternalNote ? 'border-amber-400 bg-amber-50' : 'border-slate-300'
                    }`}
                  />
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isInternalNote}
                        onChange={(e) => setIsInternalNote(e.target.checked)}
                      />
                      <span>Internal Note</span>
                    </label>
                    <button
                      type="submit"
                      disabled={sending}
                      className="px-4 py-1.5 rounded-lg bg-[#640101] text-white text-xs font-semibold cursor-pointer"
                    >
                      {sending ? 'Sending...' : isInternalNote ? 'Save Note' : 'Send Reply'}
                    </button>
                  </div>
                </form>
              </div>
            </>
          )}
        </main>

        {/* Right Panel: Requester Profile & Controls */}
        <aside className="lg:col-span-3 bg-white border-l border-slate-200 p-4 overflow-y-auto space-y-4">
          {!selectedTicket ? (
            <p className="text-xs text-slate-400">No ticket selected.</p>
          ) : (
            <>
              <div>
                <h3 className="text-xs font-bold uppercase text-slate-400 mb-2">Requester Profile</h3>
                <div className="bg-slate-50 rounded-lg p-3 text-xs space-y-1">
                  <p className="font-semibold text-slate-900">{selectedTicket.requesterName}</p>
                  <p className="text-slate-600">{selectedTicket.requesterEmail || 'No email'}</p>
                  <p className="text-slate-600">{selectedTicket.requesterPhone || 'No phone'}</p>
                  <p className="text-slate-500 capitalize">Type: {selectedTicket.requesterType}</p>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase text-slate-400 mb-2">Reference Details</h3>
                <div className="bg-slate-50 rounded-lg p-3 text-xs space-y-1">
                  <p>Category: <span className="font-medium">{selectedTicket.serviceCategory}</span></p>
                  <p>Ref ID: <span className="font-medium">{selectedTicket.referenceId || '—'}</span></p>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                  <select
                    value={selectedTicket.status}
                    onChange={(e) => handleUpdateTicket({ status: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                  >
                    {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
                  <select
                    value={selectedTicket.priority}
                    onChange={(e) => handleUpdateTicket({ priority: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                  >
                    {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setComplaintModalOpen(true)}
                className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-semibold cursor-pointer"
              >
                Escalate / Raise Complaint
              </button>
            </>
          )}
        </aside>
      </div>

      {/* Raise Complaint Modal */}
      {complaintModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-base font-bold text-slate-900 mb-4">Raise Formal Complaint</h2>
            <form onSubmit={handleRaiseComplaint} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={complaintForm.category}
                  onChange={(e) => setComplaintForm({ ...complaintForm, category: e.target.value })}
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                >
                  <option>System Error</option>
                  <option>Vendor/Driver Issue</option>
                  <option>Payment Bug</option>
                  <option>User Complaint</option>
                  <option>Other</option>
                </select>
                <select
                  value={complaintForm.severity}
                  onChange={(e) => setComplaintForm({ ...complaintForm, severity: e.target.value })}
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                >
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                  <option>Critical</option>
                </select>
              </div>
              <input
                type="text"
                required
                value={complaintForm.title}
                onChange={(e) => setComplaintForm({ ...complaintForm, title: e.target.value })}
                placeholder="Complaint title"
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
              />
              <textarea
                rows={3}
                required
                value={complaintForm.description}
                onChange={(e) => setComplaintForm({ ...complaintForm, description: e.target.value })}
                placeholder="Describe the issue for Admin / Tech team..."
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
              />
              {selectedTicket && (
                <label className="flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={complaintForm.linkTicket}
                    onChange={(e) => setComplaintForm({ ...complaintForm, linkTicket: e.target.checked })}
                  />
                  <span>Link to {selectedTicket.ticketNumber}</span>
                </label>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setComplaintModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-[#640101] text-white text-xs font-semibold cursor-pointer"
                >
                  Submit Complaint
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Complaints Tracker Drawer */}
      {trackerOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex justify-end">
          <div className="bg-white w-full max-w-md h-full p-5 overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">Complaints Tracker</h2>
              <button
                type="button"
                onClick={() => setTrackerOpen(false)}
                className="text-xs px-2.5 py-1 rounded border border-slate-300 cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="space-y-3">
              {complaints.length === 0 ? (
                <p className="text-xs text-slate-400">No complaints raised yet.</p>
              ) : (
                complaints.map((c) => (
                  <div key={c._id} className="border border-slate-200 rounded-lg p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800">{c.complaintNumber}</span>
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px]">
                        {c.status}
                      </span>
                    </div>
                    <p className="font-semibold text-slate-900">{c.title}</p>
                    <p className="text-slate-600">{c.description}</p>
                    <p className="text-[11px] text-slate-400">
                      {c.category} • {c.severity} {c.ticketNumber ? `• ${c.ticketNumber}` : ''}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
