'use client';

import React, { useEffect, useMemo, useState } from 'react';

interface SupportMessage {
  sender: 'user' | 'agent' | 'bot';
  text: string;
  timestamp: string;
}

interface SupportTicket {
  _id: string;
  ticketId: string;
  userId: string;
  userName: string;
  phone: string;
  email: string;
  city: string;
  category: string;
  rideId: string | null;
  subject: string;
  description: string;
  status: 'Open' | 'In Progress' | 'Resolved' | 'Closed';
  priority: 'Low' | 'Medium' | 'High';
  messages: SupportMessage[];
  createdAt: string;
  updatedAt: string;
}

const STATUS_FILTERS: Array<'All' | 'Open' | 'In Progress' | 'Resolved' | 'Closed'> = [
  'All',
  'Open',
  'In Progress',
  'Resolved',
  'Closed',
];

const CITIES = [''];
const SUPPORT_EMAIL = 'support@bnxmail.com';
const SUPPORT_PASSWORD = 'Support@123';

export default function SupportDashboard() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [statusFilter, setStatusFilter] = useState<'All' | 'Open' | 'In Progress' | 'Resolved' | 'Closed'>('All');
  const [cityFilter, setCityFilter] = useState('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [loading, setLoading] = useState(true);
  const [agentInfo, setAgentInfo] = useState({
    name: 'Support Agent',
    role: 'Support Specialist',
    email: SUPPORT_EMAIL,
    agentId: 'AGT-101',
    status: 'Online',
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem('sart_support_agent');
      if (raw) {
        const u = JSON.parse(raw);
        if (String(u?.email || '').toLowerCase() === SUPPORT_EMAIL) {
          setAgentInfo({
            name: String(u.name || 'Support Agent'),
            role: String(u.role || 'Support Specialist'),
            email: SUPPORT_EMAIL,
            agentId: String(u.agentId || 'AGT-101'),
            status: 'Online',
          });
          setIsAuthenticated(true);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleSupportLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const emailClean = loginEmail.trim().toLowerCase();
    if (emailClean !== SUPPORT_EMAIL || loginPassword !== SUPPORT_PASSWORD) {
      setLoginError('Invalid support email or password.');
      return;
    }
    const profile = {
      name: 'Support Agent',
      role: 'Support Specialist',
      email: SUPPORT_EMAIL,
      agentId: 'AGT-101',
      status: 'Online',
    };
    try {
      localStorage.setItem('sart_support_agent', JSON.stringify(profile));
    } catch {
      // ignore
    }
    setAgentInfo(profile);
    setLoginEmail('');
    setLoginPassword('');
    setLoginError('');
    setIsAuthenticated(true);
  };

  const loadTickets = async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'All') params.set('status', statusFilter);
      if (cityFilter !== 'All') params.set('city', cityFilter);
      const res = await fetch(`/api/support/tickets?${params.toString()}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        const list: SupportTicket[] = Array.isArray(data.tickets) ? data.tickets : [];
        setTickets(list);
        const firstActive = list.find((t) => t.status !== 'Resolved' && t.status !== 'Closed');
        if (!selectedId && firstActive) {
          setSelectedId(firstActive._id);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) return;
    loadTickets();
    const timer = setInterval(loadTickets, 3000);
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel('sart_support_sync');
      bc.onmessage = () => loadTickets();
    } catch {
      // ignore
    }
    return () => {
      clearInterval(timer);
      if (bc) bc.close();
    };
  }, [isAuthenticated, statusFilter, cityFilter]);

  const notifySync = () => {
    try {
      const bc = new BroadcastChannel('sart_support_sync');
      bc.postMessage({ type: 'sync', ts: Date.now() });
      bc.close();
    } catch {
      // ignore
    }
  };

  const selectedTicket = useMemo(() => {
    const active = tickets.filter((t) => t.status !== 'Resolved' && t.status !== 'Closed');
    return active.find((t) => t._id === selectedId) || active[0] || null;
  }, [tickets, selectedId]);

  const openCount = useMemo(() => tickets.filter((t) => t.status === 'Open').length, [tickets]);

  const handleStatusChange = async (id: string, status: SupportTicket['status']) => {
    await fetch(`/api/support/tickets/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (status === 'Resolved' || status === 'Closed') {
      setSelectedId(null);
    }
    await loadTickets();
    notifySync();
  };

  const handleAgentReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyText.trim()) return;
    const text = replyText.trim();
    setReplyText('');
    await fetch(`/api/support/tickets/${encodeURIComponent(selectedTicket._id)}/reply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    await loadTickets();
    notifySync();
  };

  if (!isAuthenticated) {
    return (
      <div
        style={{
          minHeight: '100vh',
          background: '#0f172a',
          color: '#f8fafc',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '420px',
            background: '#1e293b',
            border: '1px solid #334155',
            borderRadius: '16px',
            padding: '28px',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.35)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
            <span
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                background: '#0f766e',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '18px',
              }}
            >
              S
            </span>
            <div>
              <h1 style={{ margin: 0, fontSize: '19px', fontWeight: 700 }}>SART Support Login</h1>
              <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8' }}>
                Sign in with your support agent credentials
              </p>
            </div>
          </div>

          {loginError && (
            <div
              style={{
                marginBottom: '14px',
                padding: '9px 12px',
                borderRadius: '10px',
                background: '#7f1d1d',
                border: '1px solid #ef4444',
                color: '#fecaca',
                fontSize: '13px',
                fontWeight: 600,
              }}
            >
              {loginError}
            </div>
          )}

          <form onSubmit={handleSupportLogin} autoComplete="off" style={{ display: 'grid', gap: '14px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#cbd5e1', marginBottom: '6px' }}>
                Support Email
              </label>
              <input
                type="email"
                required
                autoComplete="off"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="Enter support email"
                style={{
                  width: '100%',
                  background: '#0f172a',
                  color: '#f8fafc',
                  border: '1px solid #475569',
                  borderRadius: '10px',
                  padding: '10px 12px',
                  fontSize: '14px',
                  outline: 'none',
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#cbd5e1', marginBottom: '6px' }}>
                Password
              </label>
              <input
                type="password"
                required
                autoComplete="new-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter password"
                style={{
                  width: '100%',
                  background: '#0f172a',
                  color: '#f8fafc',
                  border: '1px solid #475569',
                  borderRadius: '10px',
                  padding: '10px 12px',
                  fontSize: '14px',
                  outline: 'none',
                }}
              />
            </div>

            <button
              type="submit"
              style={{
                marginTop: '4px',
                width: '100%',
                padding: '11px',
                borderRadius: '10px',
                border: 'none',
                background: '#0f766e',
                color: '#ffffff',
                fontSize: '14px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Sign In to Support Portal
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#0f172a', color: '#f8fafc', padding: '20px' }}>
      <div style={{ maxWidth: '1320px', margin: '0 auto' }}>
        {/* Agent Top Bar */}
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            background: '#1e293b',
            border: '1px solid #334155',
            borderRadius: '14px',
            padding: '14px 20px',
            marginBottom: '18px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                background: '#0f766e',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
              }}
            >
              S
            </span>
            <div>
              <h1 style={{ margin: 0, fontSize: '19px', fontWeight: 700 }}>
                SART Support Agent Portal
              </h1>
              <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8' }}>
                Live Ticket Queue &amp; Customer Chat Takeover (/support)
              </p>
            </div>
            <span
              style={{
                padding: '4px 10px',
                borderRadius: '9999px',
                background: openCount > 0 ? '#dc2626' : '#059669',
                color: '#ffffff',
                fontSize: '12px',
                fontWeight: 700,
              }}
            >
              {openCount} Open
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              style={{
                background: '#0f172a',
                color: '#f8fafc',
                border: '1px solid #334155',
                borderRadius: '10px',
                padding: '7px 12px',
                fontSize: '13px',
              }}
            >
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  City: {c}
                </option>
              ))}
            </select>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '6px 12px',
                borderRadius: '12px',
                background: '#0f172a',
                border: '1px solid #334155',
              }}
            >
              <span
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '9999px',
                  background: '#0f766e',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '13px',
                  fontWeight: 800,
                  flexShrink: 0,
                }}
              >
                {agentInfo.name.charAt(0).toUpperCase()}
              </span>
              <div style={{ lineHeight: 1.25 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 700, color: '#f8fafc' }}>
                  <span>{agentInfo.name}</span>
                  <span
                    style={{
                      fontSize: '10.5px',
                      fontWeight: 700,
                      padding: '1px 7px',
                      borderRadius: '9999px',
                      background: '#065f46',
                      color: '#6ee7b7',
                    }}
                  >
                    ● {agentInfo.status}
                  </span>
                </div>
                <div style={{ fontSize: '11px', color: '#94a3b8' }}>
                  {agentInfo.agentId} • {agentInfo.role} • {agentInfo.email}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.removeItem('sart_support_agent');
                  } catch {
                    // ignore
                  }
                  setIsAuthenticated(false);
                }}
                style={{
                  marginLeft: '6px',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  border: '1px solid #ef4444',
                  background: '#7f1d1d',
                  color: '#fecaca',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Logout
              </button>
            </div>
          </div>
        </header>

        {/* Status Filter Pills */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              style={{
                padding: '7px 14px',
                borderRadius: '9999px',
                border: '1px solid #334155',
                background: statusFilter === st ? '#0f766e' : '#1e293b',
                color: '#f8fafc',
                fontSize: '12.5px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {st}
            </button>
          ))}
        </div>

        {/* 2-Column Agent Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-5 items-start">
          {/* Left: Live Ticket Queue */}
          <aside
            style={{
              background: '#1e293b',
              border: '1px solid #334155',
              borderRadius: '14px',
              overflow: 'hidden',
            }}
          >
            <div style={{ padding: '14px 16px', borderBottom: '1px solid #334155', fontWeight: 700, fontSize: '14px' }}>
              Ticket Queue ({tickets.length})
            </div>
            {loading ? (
              <div style={{ padding: '24px', color: '#94a3b8', fontSize: '13px' }}>Loading tickets...</div>
            ) : tickets.length === 0 ? (
              <div style={{ padding: '24px', color: '#94a3b8', fontSize: '13px' }}>
                No tickets in this queue yet. Raise a ticket on /home/support or /Help&amp;Support to see it live here.
              </div>
            ) : (
              <div style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                {tickets.map((t) => {
                  const isSel = selectedTicket?._id === t._id;
                  return (
                    <button
                      key={t._id}
                      type="button"
                      onClick={() => setSelectedId(t._id)}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '13px 16px',
                        border: 'none',
                        borderBottom: '1px solid #334155',
                        background: isSel ? '#0f292a' : 'transparent',
                        borderLeft: isSel ? '4px solid #14b8a6' : '4px solid transparent',
                        color: '#f8fafc',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <span style={{ fontSize: '12px', fontWeight: 700, color: '#5eead4' }}>{t.ticketId}</span>
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: '9999px',
                            background: t.status === 'Resolved' ? '#059669' : t.status === 'In Progress' ? '#d97706' : '#2563eb',
                            color: '#ffffff',
                          }}
                        >
                          {t.status}
                        </span>
                      </div>
                      <div style={{ fontSize: '13.5px', fontWeight: 700 }}>{t.subject}</div>
                      <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '3px' }}>
                        {t.userName} • {t.category} • {t.city}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          {/* Right: Ticket Detail & Live Chat Takeover */}
          <main
            style={{
              background: '#1e293b',
              border: '1px solid #334155',
              borderRadius: '14px',
              padding: '20px',
              minHeight: '520px',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {!selectedTicket ? (
              <div style={{ margin: 'auto', color: '#94a3b8', fontSize: '14px', textAlign: 'center' }}>
                No active issue in chat. New Open or In Progress issues will appear here for live chat.
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', paddingBottom: '14px', borderBottom: '1px solid #334155' }}>
                  <div>
                    <div style={{ fontSize: '12px', color: '#5eead4', fontWeight: 700 }}>
                      {selectedTicket.ticketId} • {selectedTicket.category} • Priority: {selectedTicket.priority}
                    </div>
                    <h2 style={{ margin: '4px 0', fontSize: '18px', fontWeight: 700 }}>{selectedTicket.subject}</h2>
                    <div style={{ fontSize: '12.5px', color: '#94a3b8' }}>
                      User: {selectedTicket.userName} ({selectedTicket.phone || 'N/A'} • {selectedTicket.email || 'N/A'}) • City: {selectedTicket.city}
                      {selectedTicket.rideId ? ` • Ride ID: ${selectedTicket.rideId}` : ''}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <select
                      value={selectedTicket.status}
                      onChange={(e) => handleStatusChange(selectedTicket._id, e.target.value as SupportTicket['status'])}
                      style={{
                        background: '#0f172a',
                        color: '#f8fafc',
                        border: '1px solid #475569',
                        borderRadius: '10px',
                        padding: '7px 12px',
                        fontSize: '13px',
                        fontWeight: 600,
                      }}
                    >
                      <option value="Open">Open</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                      <option value="Closed">Closed</option>
                    </select>
                    {selectedTicket.status !== 'Resolved' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(selectedTicket._id, 'Resolved')}
                        style={{
                          padding: '7px 14px',
                          borderRadius: '10px',
                          border: 'none',
                          background: '#059669',
                          color: '#ffffff',
                          fontSize: '12.5px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Mark Resolved
                      </button>
                    )}
                  </div>
                </div>

                {/* Messages Thread */}
                <div style={{ flex: 1, overflowY: 'auto', maxHeight: '380px', padding: '16px 0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {selectedTicket.messages.map((m, idx) => (
                    <div
                      key={idx}
                      style={{
                        alignSelf: m.sender === 'agent' ? 'flex-end' : 'flex-start',
                        maxWidth: '78%',
                        padding: '10px 14px',
                        borderRadius: '12px',
                        background: m.sender === 'agent' ? '#0f766e' : m.sender === 'user' ? '#334155' : '#0f172a',
                        border: m.sender === 'bot' ? '1px solid #334155' : 'none',
                        fontSize: '13.5px',
                      }}
                    >
                      <div style={{ fontSize: '10px', opacity: 0.75, marginBottom: '3px', textTransform: 'uppercase' }}>
                        {m.sender}
                      </div>
                      {m.text}
                    </div>
                  ))}
                </div>

                {selectedTicket.status === 'Resolved' || selectedTicket.status === 'Closed' ? (
                  <div
                    style={{
                      padding: '12px 14px',
                      borderTop: '1px solid #334155',
                      textAlign: 'center',
                      fontSize: '13px',
                      fontWeight: 600,
                      color: '#6ee7b7',
                      background: '#064e3b33',
                      borderRadius: '10px',
                    }}
                  >
                    This issue is {selectedTicket.status}. Chat is closed.
                  </div>
                ) : (
                  <form onSubmit={handleAgentReply} style={{ display: 'flex', gap: '10px', paddingTop: '12px', borderTop: '1px solid #334155' }}>
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Type live agent reply to user..."
                      style={{
                        flex: 1,
                        background: '#0f172a',
                        color: '#f8fafc',
                        border: '1px solid #475569',
                        borderRadius: '10px',
                        padding: '10px 14px',
                        fontSize: '13.5px',
                      }}
                    />
                    <button
                      type="submit"
                      style={{
                        padding: '10px 20px',
                        borderRadius: '10px',
                        border: 'none',
                        background: '#14b8a6',
                        color: '#0f172a',
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      Send Reply
                    </button>
                  </form>
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
