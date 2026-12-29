import React, { useCallback, useEffect, useState } from 'react';
import { Plus, MapPin, Clock, CheckCircle2, Navigation, Eye } from 'lucide-react';

const LIFECYCLE_FLOW = [
  'PENDING',
  'PRE_SHIPPED',
  'LOADING',
  'SHIPPED',
  'IN_TRANSIT',
  'NEAR_DELIVERY',
  'UNLOADING',
  'DELIVERED',
];

export default function SalesPipelineTracker() {
  const [summary, setSummary] = useState({
    totalPipelineDeals: 0,
    pipelineValueINR: 0,
    ordersShippedToday: 0,
    inTransitCount: 0,
    deliveredToday: 0,
    delayedAlerts: 0,
    onTimeDeliveryRatePercent: 100,
  });
  const [records, setRecords] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [serviceFilter, setServiceFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [msg, setMsg] = useState('');
  const [drawerRecord, setDrawerRecord] = useState(null);

  const [form, setForm] = useState({
    dealTitle: '',
    serviceType: 'CARRIER',
    businessName: '',
    businessTier: 'PRIMARY',
    customerName: '',
    quoteValueINR: '',
    originHub: '',
    destinationHub: '',
    vehicleNumber: '',
    captainName: '',
    distanceTotalKm: 120,
  });

  const loadTracker = useCallback(async () => {
    try {
      const qs = new URLSearchParams({
        status: statusFilter,
        serviceType: serviceFilter,
        search,
      }).toString();
      const res = await fetch(`/api/super-admin/sales-pipeline/tracker?${qs}`);
      const data = await res.json();
      if (data?.success) {
        setSummary(data.summary || {});
        setRecords(data.records || []);
      }
    } catch {
      /* ignore */
    }
  }, [statusFilter, serviceFilter, search]);

  useEffect(() => {
    loadTracker();
  }, [loadTracker]);

  const handleCreateDeal = async (e) => {
    e.preventDefault();
    setMsg('');
    if (!form.dealTitle.trim()) {
      setMsg('Deal Title is required.');
      return;
    }
    const res = await fetch('/api/super-admin/sales-pipeline/tracker', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'CREATE_DEAL', ...form }),
    });
    const data = await res.json();
    if (data?.success) {
      setMsg(`Created pipeline record ${data.record.recordId}.`);
      setForm({
        dealTitle: '',
        serviceType: 'CARRIER',
        businessName: '',
        businessTier: 'PRIMARY',
        customerName: '',
        quoteValueINR: '',
        originHub: '',
        destinationHub: '',
        vehicleNumber: '',
        captainName: '',
        distanceTotalKm: 120,
      });
      loadTracker();
    }
  };

  const handleAdvanceStatus = async (rec) => {
    const idx = LIFECYCLE_FLOW.indexOf(rec.orderStatus);
    const nextStatus = LIFECYCLE_FLOW[Math.min(LIFECYCLE_FLOW.length - 1, Math.max(0, idx + 1))];
    const hubName = window.prompt(`Hub / Checkpoint Location for ${nextStatus}:`, rec.shipmentTracking?.currentLocation?.hubName || '');
    if (hubName === null) return;
    await fetch('/api/super-admin/sales-pipeline/tracker', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recordId: rec.recordId,
        status: nextStatus,
        location: { hubName: hubName || rec.shipmentTracking?.currentLocation?.hubName },
        note: `Transitioned to ${nextStatus}`,
      }),
    });
    loadTracker();
  };

  const handleLocationPing = async (rec) => {
    const hubName = window.prompt('Current Hub / Highway Checkpoint:', rec.shipmentTracking?.currentLocation?.hubName || '');
    if (!hubName) return;
    const rem = window.prompt('Remaining Distance (km):', String(rec.shipmentTracking?.distanceRemainingKm ?? 0));
    await fetch('/api/super-admin/sales-pipeline/tracker', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'LOCATION_PING',
        recordId: rec.recordId,
        hubName,
        city: hubName,
        distanceRemainingKm: Number(rem || 0),
        note: `Live ping at ${hubName}`,
      }),
    });
    loadTracker();
  };

  const handleVerifyDelivery = async (rec) => {
    const otp = window.prompt('Enter Delivery OTP for verification:', '4829');
    if (!otp) return;
    await fetch('/api/super-admin/sales-pipeline/tracker', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'VERIFY_DELIVERY',
        recordId: rec.recordId,
        otp,
        receiverName: rec.dealInfo?.customerName,
      }),
    });
    loadTracker();
  };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {/* KPI Summary Strip */}
      <div className="sa2-kpi-grid">
        <div className="sa2-kpi-card">
          <div className="sa2-kpi-label">Active Pipeline Deals</div>
          <div className="sa2-kpi-val">{summary.totalPipelineDeals}</div>
        </div>
        <div className="sa2-kpi-card">
          <div className="sa2-kpi-label">Pipeline Value (₹)</div>
          <div className="sa2-kpi-val" style={{ color: '#2a1373' }}>
            ₹{Number(summary.pipelineValueINR || 0).toLocaleString('en-IN')}
          </div>
        </div>
        <div className="sa2-kpi-card">
          <div className="sa2-kpi-label">Shipped Today / In Transit</div>
          <div className="sa2-kpi-val">{summary.ordersShippedToday} / {summary.inTransitCount}</div>
        </div>
        <div className="sa2-kpi-card">
          <div className="sa2-kpi-label">On-Time Rate / Delayed</div>
          <div className="sa2-kpi-val" style={{ color: '#166534' }}>
            {summary.onTimeDeliveryRatePercent}% · <span style={{ color: '#b91c1c' }}>{summary.delayedAlerts}</span>
          </div>
        </div>
      </div>

      {/* Add B2B Deal / Shipment */}
      <div className="sa2-card">
        <h3 style={{ marginTop: 0, fontSize: 15, fontWeight: 700 }}>Add B2B Deal &amp; Live Shipment</h3>
        <form onSubmit={handleCreateDeal} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))', gap: 10 }}>
          <input className="sa2-input" placeholder="Deal / Order Title *" value={form.dealTitle} onChange={(e) => setForm((p) => ({ ...p, dealTitle: e.target.value }))} />
          <select className="sa2-select" value={form.serviceType} onChange={(e) => setForm((p) => ({ ...p, serviceType: e.target.value }))}>
            <option value="CARRIER">CARRIER (FTL)</option>
            <option value="VEHICLE_BUY">VEHICLE_BUY</option>
            <option value="RENTAL">RENTAL</option>
          </select>
          <input className="sa2-input" placeholder="Business / Partner Name" value={form.businessName} onChange={(e) => setForm((p) => ({ ...p, businessName: e.target.value }))} />
          <input className="sa2-input" placeholder="Customer Name" value={form.customerName} onChange={(e) => setForm((p) => ({ ...p, customerName: e.target.value }))} />
          <input className="sa2-input" type="number" placeholder="Quote Value (₹)" value={form.quoteValueINR} onChange={(e) => setForm((p) => ({ ...p, quoteValueINR: e.target.value }))} />
          <input className="sa2-input" placeholder="Origin Hub (Shipped From)" value={form.originHub} onChange={(e) => setForm((p) => ({ ...p, originHub: e.target.value }))} />
          <input className="sa2-input" placeholder="Destination Hub" value={form.destinationHub} onChange={(e) => setForm((p) => ({ ...p, destinationHub: e.target.value }))} />
          <input className="sa2-input" placeholder="Vehicle # (e.g. TS09UC4821)" value={form.vehicleNumber} onChange={(e) => setForm((p) => ({ ...p, vehicleNumber: e.target.value }))} />
          <button type="submit" className="sa2-btn-primary">
            <Plus size={14} /> Add Deal
          </button>
        </form>
        {msg && <div className="sa2-alert-success" style={{ marginTop: 10 }}>{msg}</div>}
      </div>

      {/* Filters + Shipments Table */}
      <div className="sa2-card">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <select className="sa2-select" style={{ width: 150 }} value={serviceFilter} onChange={(e) => setServiceFilter(e.target.value)}>
              <option value="ALL">All Services</option>
              <option value="CARRIER">CARRIER</option>
              <option value="VEHICLE_BUY">VEHICLE_BUY</option>
              <option value="RENTAL">RENTAL</option>
            </select>
            <select className="sa2-select" style={{ width: 170 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="ALL">All Statuses</option>
              {LIFECYCLE_FLOW.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <input className="sa2-input" style={{ maxWidth: 260 }} placeholder="Search Record ID, Deal, Vehicle..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>

        <div className="sa2-table-wrap">
          <table className="sa2-table">
            <thead>
              <tr>
                <th>Record ID</th>
                <th>Deal &amp; Partner</th>
                <th>Live Location &amp; Route</th>
                <th>Shipped / Delivery Time</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {records.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: '#94a3b8', padding: 20 }}>
                    No sales pipeline deals or live shipments yet. Add one above to track shipped location, ETA &amp; POD.
                  </td>
                </tr>
              ) : (
                records.map((rec) => (
                  <tr key={rec.recordId}>
                    <td style={{ fontFamily: 'monospace', fontWeight: 700 }}>
                      <div>{rec.recordId}</div>
                      <span className="sa2-pill sa2-pill-blue">{rec.serviceType}</span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{rec.dealInfo?.dealTitle}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>
                        {rec.dealInfo?.businessName} · ₹{Number(rec.dealInfo?.quoteValueINR || 0).toLocaleString('en-IN')}
                      </div>
                    </td>
                    <td style={{ fontSize: 11.5 }}>
                      <div>
                        <MapPin size={11} style={{ display: 'inline', marginRight: 4, color: '#4f46e5' }} />
                        <strong>{rec.shipmentTracking?.currentLocation?.hubName}</strong>
                      </div>
                      <div style={{ color: '#64748b' }}>
                        {rec.shipmentTracking?.originLocation?.hubName} → {rec.shipmentTracking?.destinationLocation?.hubName} ({rec.shipmentTracking?.distanceRemainingKm} km left)
                      </div>
                    </td>
                    <td style={{ fontSize: 11 }}>
                      <div>
                        <Clock size={11} style={{ display: 'inline', marginRight: 4 }} />
                        Shipped: {rec.timestamps?.shippedAt ? new Date(rec.timestamps.shippedAt).toLocaleString() : 'Not yet'}
                      </div>
                      <div style={{ color: '#475569' }}>
                        {rec.timestamps?.actualDeliveryAt
                          ? `Delivered: ${new Date(rec.timestamps.actualDeliveryAt).toLocaleString()}`
                          : `ETA: ${rec.timestamps?.estimatedDeliveryAt ? new Date(rec.timestamps.estimatedDeliveryAt).toLocaleString() : '—'}`}
                      </div>
                    </td>
                    <td>
                      <span className={`sa2-pill ${rec.orderStatus === 'DELIVERED' ? 'sa2-pill-green' : 'sa2-pill-purple'}`}>
                        {rec.orderStatus}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                        {rec.orderStatus !== 'DELIVERED' && (
                          <>
                            <button type="button" className="sa2-btn-primary" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => handleAdvanceStatus(rec)}>
                              Advance
                            </button>
                            <button type="button" className="sa2-btn-secondary" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => handleLocationPing(rec)}>
                              <Navigation size={11} /> Ping
                            </button>
                            <button type="button" className="sa2-btn-secondary" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => handleVerifyDelivery(rec)}>
                              <CheckCircle2 size={11} /> POD
                            </button>
                          </>
                        )}
                        <button type="button" className="sa2-btn-secondary" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => setDrawerRecord(rec)}>
                          <Eye size={11} /> Timeline
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Checkpoint Timeline & POD Modal */}
      {drawerRecord && (
        <div className="sa2-card" style={{ borderColor: '#4f46e5' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h4 style={{ margin: 0, fontSize: 14, fontWeight: 800 }}>
              Timeline &amp; POD — {drawerRecord.recordId} ({drawerRecord.dealInfo?.dealTitle})
            </h4>
            <button type="button" className="sa2-btn-secondary" onClick={() => setDrawerRecord(null)}>Close</button>
          </div>
          <div style={{ display: 'grid', gap: 8 }}>
            {(drawerRecord.timelineLogs || []).map((log, idx) => (
              <div key={idx} style={{ padding: '8px 12px', borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: 12 }}>
                <strong>{log.status}</strong> · {log.location} · <span style={{ color: '#64748b' }}>{new Date(log.time).toLocaleString()}</span>
                <div style={{ color: '#334155', marginTop: 2 }}>{log.note}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
