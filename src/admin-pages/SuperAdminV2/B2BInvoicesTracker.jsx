import React, { useEffect, useState, useMemo } from 'react';
import { RefreshCw, IndianRupee, CheckCircle2, AlertTriangle } from 'lucide-react';

export default function B2BInvoicesTracker() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [cycleFilter, setCycleFilter] = useState('ALL');
  const [settleClient, setSettleClient] = useState(null);
  const [utrNumber, setUtrNumber] = useState('');
  const [settleAmount, setSettleAmount] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadClients = async () => {
    setLoading(true);
    try {
      const [localRes, beRes] = await Promise.allSettled([
        fetch('/api/b2b/clients', { headers: { 'x-admin-role': 'SUPER_ADMIN' } }).then((r) => r.json()),
        fetch('http://localhost:5000/api/b2b/clients', { headers: { 'x-admin-role': 'SUPER_ADMIN' } }).then((r) => r.json()),
      ]);
      const localList = localRes.status === 'fulfilled' && Array.isArray(localRes.value?.clients) ? localRes.value.clients : [];
      const beList = beRes.status === 'fulfilled' && Array.isArray(beRes.value?.clients) ? beRes.value.clients : [];
      const byKey = new Map();
      [...beList, ...localList].forEach((c) => {
        const k = String(c.email || c.id || c._id || '').toLowerCase();
        if (k) byKey.set(k, { ...(byKey.get(k) || {}), ...c });
      });
      setClients(Array.from(byKey.values()));
    } catch {
      setClients([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClients();
  }, []);

  const filtered = useMemo(() => {
    return clients.filter((c) => {
      if (cycleFilter !== 'ALL' && String(c.billingCycle || 'PREPAID').toUpperCase() !== cycleFilter) {
        return false;
      }
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return `${c.businessName} ${c.ownerName} ${c.email} ${c.pan} ${c.gstin || ''} ${c.billingCycle}`
        .toLowerCase()
        .includes(q);
    });
  }, [clients, search, cycleFilter]);

  const summary = useMemo(() => {
    let totalLimit = 0;
    let totalUsed = 0;
    let netTermsCount = 0;
    let highUtilCount = 0;
    clients.forEach((c) => {
      const lim = Number(c.creditLimit || 0);
      const used = Number(c.creditUsed || 0);
      totalLimit += lim;
      totalUsed += used;
      if (c.billingCycle === 'NET-15' || c.billingCycle === 'NET-30') netTermsCount += 1;
      if (lim > 0 && used / lim >= 0.8) highUtilCount += 1;
    });
    return {
      totalClients: clients.length,
      totalLimit,
      totalUsed,
      availableCredit: Math.max(0, totalLimit - totalUsed),
      netTermsCount,
      highUtilCount,
    };
  }, [clients]);

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!settleClient || !utrNumber.trim()) return;
    try {
      await Promise.allSettled([
        fetch('/api/b2b/clients', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: settleClient.id || settleClient._id,
            action: 'MANUAL_PAYMENT',
            utrNumber: utrNumber.trim(),
            amount: Number(settleAmount) || 0,
          }),
        }),
        fetch(
          `http://localhost:5000/api/b2b/clients/${encodeURIComponent(settleClient.id || settleClient._id)}/manual-payment`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              utrNumber: utrNumber.trim(),
              amount: Number(settleAmount) || 0,
            }),
          }
        ),
      ]);
      setFeedback(`Recorded UTR "${utrNumber.trim()}" for ${settleClient.businessName} and restored credit.`);
      setSettleClient(null);
      setUtrNumber('');
      setSettleAmount('');
      loadClients();
      setTimeout(() => setFeedback(''), 5000);
    } catch {
      // ignore
    }
  };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
          gap: 10,
        }}
      >
        <div className="sa2-kpi-card" style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '12px 14px' }}>
          <span className="sa2-kpi-label" style={{ fontSize: 10.5 }}>B2B Accounts</span>
          <strong className="sa2-kpi-val" style={{ fontSize: 20 }}>{summary.totalClients}</strong>
        </div>
        <div className="sa2-kpi-card" style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '12px 14px' }}>
          <span className="sa2-kpi-label" style={{ fontSize: 10.5 }}>Total Credit Limit</span>
          <strong className="sa2-kpi-val" style={{ fontSize: 20 }}>₹{summary.totalLimit.toLocaleString('en-IN')}</strong>
        </div>
        <div className="sa2-kpi-card" style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '12px 14px' }}>
          <span className="sa2-kpi-label" style={{ fontSize: 10.5 }}>Outstanding / Used</span>
          <strong className="sa2-kpi-val" style={{ fontSize: 20, color: '#d97706' }}>
            ₹{summary.totalUsed.toLocaleString('en-IN')}
          </strong>
        </div>
        <div className="sa2-kpi-card" style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '12px 14px' }}>
          <span className="sa2-kpi-label" style={{ fontSize: 10.5 }}>Available Credit</span>
          <strong className="sa2-kpi-val" style={{ fontSize: 20, color: '#16a34a' }}>
            ₹{summary.availableCredit.toLocaleString('en-IN')}
          </strong>
        </div>
        <div className="sa2-kpi-card" style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '12px 14px' }}>
          <span className="sa2-kpi-label" style={{ fontSize: 10.5 }}>Net-15 / Net-30</span>
          <strong className="sa2-kpi-val" style={{ fontSize: 20 }}>{summary.netTermsCount}</strong>
        </div>
        <div className="sa2-kpi-card" style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '12px 14px' }}>
          <span className="sa2-kpi-label" style={{ fontSize: 10.5 }}>High Utilization (≥80%)</span>
          <strong className="sa2-kpi-val" style={{ fontSize: 20, color: summary.highUtilCount > 0 ? '#dc2626' : '#0f172a' }}>
            {summary.highUtilCount}
          </strong>
        </div>
      </div>

      {feedback && (
        <div className="sa2-alert-success">
          <CheckCircle2 size={14} style={{ display: 'inline', marginRight: 6 }} />
          {feedback}
        </div>
      )}

      <div className="sa2-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>
            B2B Invoices &amp; Credit Tracking ({filtered.length})
          </h3>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <select
              className="sa2-select"
              value={cycleFilter}
              onChange={(e) => setCycleFilter(e.target.value)}
            >
              <option value="ALL">All Cycles</option>
              <option value="NET-30">NET-30</option>
              <option value="NET-15">NET-15</option>
              <option value="PREPAID">PREPAID</option>
            </select>
            <input
              className="sa2-input"
              style={{ width: 220 }}
              placeholder="Search business, PAN, GSTIN..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button type="button" className="sa2-btn-secondary" onClick={loadClients}>
              <RefreshCw size={13} /> {loading ? 'Loading...' : 'Refresh'}
            </button>
          </div>
        </div>

        <div className="sa2-table-wrap">
          <table className="sa2-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Business / Owner</th>
                <th>Tier &amp; GSTIN</th>
                <th>Billing Cycle</th>
                <th>Credit Used / Limit</th>
                <th>Available</th>
                <th>Rate Card</th>
                <th>Last UTR / Payment</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} style={{ textAlign: 'center', color: '#64748b', padding: 24 }}>
                    No B2B credit accounts found. Add a client in B2B Corporate Clients or B2B Connections.
                  </td>
                </tr>
              ) : (
                filtered.map((c, idx) => {
                  const limit = Number(c.creditLimit || 0);
                  const used = Number(c.creditUsed || 0);
                  const avail = Math.max(0, limit - used);
                  const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
                  const lastPay = Array.isArray(c.paymentHistory) && c.paymentHistory.length > 0 ? c.paymentHistory[0] : null;
                  return (
                    <tr key={c.id || c._id || idx}>
                      <td>{idx + 1}</td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{c.businessName}</div>
                        <div style={{ fontSize: 11.5, color: '#64748b' }}>
                          {c.ownerName} · {c.email}
                        </div>
                      </td>
                      <td>
                        <span className="sa2-pill sa2-pill-purple">{c.accountType}</span>
                        <div style={{ fontSize: 11, fontFamily: 'monospace', color: '#475569', marginTop: 2 }}>
                          {c.gstin || c.pan || '—'}
                        </div>
                      </td>
                      <td>
                        <span className="sa2-pill sa2-pill-blue">{c.billingCycle || 'PREPAID'}</span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>
                          ₹{used.toLocaleString('en-IN')} / ₹{limit.toLocaleString('en-IN')}
                        </div>
                        <div style={{ width: 110, height: 6, background: '#e2e8f0', borderRadius: 999, marginTop: 4, overflow: 'hidden' }}>
                          <div
                            style={{
                              width: `${pct}%`,
                              height: '100%',
                              background: pct >= 80 ? '#dc2626' : '#4f46e5',
                            }}
                          />
                        </div>
                      </td>
                      <td style={{ fontWeight: 600, color: '#16a34a' }}>₹{avail.toLocaleString('en-IN')}</td>
                      <td>{c.rateCardName || `-${c.discountPercent || 0}%`}</td>
                      <td style={{ fontSize: 11.5 }}>
                        {lastPay ? (
                          <div>
                            <strong>{lastPay.utrNumber}</strong>
                            <div style={{ color: '#64748b' }}>
                              ₹{Number(lastPay.amount || 0).toLocaleString('en-IN')}
                            </div>
                          </div>
                        ) : (
                          <span style={{ color: '#94a3b8' }}>No UTR yet</span>
                        )}
                      </td>
                      <td>
                        <span
                          className={`sa2-pill ${
                            c.status === 'APPROVED'
                              ? 'sa2-pill-green'
                              : c.status === 'SUSPENDED' || c.status === 'REJECTED'
                                ? 'sa2-pill-red'
                                : 'sa2-pill-amber'
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="sa2-btn-primary"
                          style={{ padding: '5px 10px', fontSize: 11.5 }}
                          onClick={() => {
                            setSettleClient(c);
                            setSettleAmount(String(used));
                            setUtrNumber('');
                          }}
                        >
                          <IndianRupee size={12} /> Settle UTR
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {settleClient && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: 16,
          }}
          onClick={() => setSettleClient(null)}
        >
          <div
            className="sa2-card"
            style={{ maxWidth: 420, width: '100%', padding: 20 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ marginTop: 0, fontSize: 15, fontWeight: 700 }}>
              Record Manual UTR Settlement — {settleClient.businessName}
            </h3>
            <form onSubmit={handleRecordPayment} style={{ display: 'grid', gap: 12 }}>
              <div>
                <label className="sa2-label">UTR / Bank Reference *</label>
                <input
                  className="sa2-input"
                  required
                  value={utrNumber}
                  onChange={(e) => setUtrNumber(e.target.value)}
                  placeholder="e.g. UTR436492018374"
                />
              </div>
              <div>
                <label className="sa2-label">Amount Settled (₹)</label>
                <input
                  className="sa2-input"
                  type="number"
                  required
                  value={settleAmount}
                  onChange={(e) => setSettleAmount(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="sa2-btn-secondary" onClick={() => setSettleClient(null)}>
                  Cancel
                </button>
                <button type="submit" className="sa2-btn-primary">
                  Confirm &amp; Restore Credit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
