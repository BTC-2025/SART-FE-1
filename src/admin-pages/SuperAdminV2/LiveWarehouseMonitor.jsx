import React, { useEffect, useState } from 'react';
import {
  Warehouse,
  RefreshCw,
  LogIn,
  LogOut,
  AlertTriangle,
  Package,
  ArrowLeftRight,
  ClipboardList,
  CheckCircle2,
} from 'lucide-react';
import { toast } from 'react-toastify';

const BAY_COLORS = {
  FREE: { bg: '#f0fdf4', border: '#86efac', badgeBg: '#dcfce7', badgeText: '#15803d', label: 'FREE' },
  LOADING: { bg: '#eff6ff', border: '#93c5fd', badgeBg: '#dbeafe', badgeText: '#1d4ed8', label: 'LOADING' },
  UNLOADING: { bg: '#fff7ed', border: '#fdba74', badgeBg: '#ffedd5', badgeText: '#c2410c', label: 'UNLOADING' },
  DELAYED: { bg: '#fef2f2', border: '#fca5a5', badgeBg: '#fee2e2', badgeText: '#b91c1c', label: 'DELAYED / OVERSTAY' },
};

const fmtTime = (iso) => {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '—';
  }
};

export default function LiveWarehouseMonitor() {
  const [city, setCity] = useState('all');
  const [status, setStatus] = useState('all');
  const [activeTab, setActiveTab] = useState('bays');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showEntryModal, setShowEntryModal] = useState(false);
  const [entryForm, setEntryForm] = useState({
    bayId: 'HYD-B2',
    vehicleNumber: '',
    shipmentId: '',
    mode: 'LOADING',
    entrySource: 'QR_SCAN',
    cargoSummary: '',
  });

  const loadMonitor = async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `http://localhost:5000/api/warehouse/monitor/live?city=${encodeURIComponent(city)}&status=${encodeURIComponent(status)}`
      );
      const json = await res.json();
      if (json?.success) setData(json);
    } catch {
      // keep previous state
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMonitor();
  }, [city, status]);

  const handleGateEntry = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('http://localhost:5000/api/warehouse/gate/entry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entryForm),
      });
      const json = await res.json();
      if (json?.success) {
        toast.success(`Gate Entry recorded on ${entryForm.bayId}`);
        setShowEntryModal(false);
        setEntryForm({ bayId: 'HYD-B2', vehicleNumber: '', shipmentId: '', mode: 'LOADING', entrySource: 'QR_SCAN', cargoSummary: '' });
        loadMonitor();
      } else {
        toast.error(json?.message || 'Gate entry failed');
      }
    } catch {
      toast.error('Gate entry failed');
    }
  };

  const handleGateDeparture = async (bayId, source = 'MANUAL') => {
    try {
      const res = await fetch('http://localhost:5000/api/warehouse/gate/departure', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bayId, departureSource: source }),
      });
      const json = await res.json();
      if (json?.success) {
        toast.success(`Bay ${bayId} departed (${json.dwellMinutes} min dwell). Bay is now FREE.`);
        loadMonitor();
      }
    } catch {
      toast.error('Departure update failed');
    }
  };

  const handleResolveOverstay = async (bayId) => {
    try {
      const res = await fetch(`http://localhost:5000/api/warehouse/gate/${encodeURIComponent(bayId)}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'Confirmed exit via Super Admin Live Monitor' }),
      });
      const json = await res.json();
      if (json?.success) {
        toast.success(`Confirmed exit for ${bayId}`);
        loadMonitor();
      }
    } catch {
      toast.error('Resolve failed');
    }
  };

  const kpis = data?.kpis || {
    totalActiveWarehouses: 0,
    totalWarehouses: 0,
    overallCapacityPercent: 0,
    vehiclesAtDock: 0,
    lowStockAlerts: 0,
    pendingDispatchesToday: 0,
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Top Filters & Actions in One Row */}
      <div
        className="sa2-card"
        style={{ display: 'flex', flexWrap: 'nowrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px', overflowX: 'auto', padding: '10px 12px' }}
      >
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexShrink: 0 }}>
          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', fontWeight: 600 }}
          >
            <option value="all">All Cities</option>
            <option value="hyderabad">Hyderabad</option>
            <option value="bengaluru">Bengaluru</option>
            <option value="chennai">Chennai</option>
            <option value="katpadi">Katpadi</option>
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', fontWeight: 600 }}
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="congested">Congested</option>
            <option value="maintenance">Maintenance</option>
          </select>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexShrink: 0 }}>
          <button
            type="button"
            onClick={() => setShowEntryModal(true)}
            style={{
              padding: '6px 12px',
              borderRadius: '8px',
              border: 'none',
              background: '#2a1373',
              color: '#ffffff',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              whiteSpace: 'nowrap',
            }}
          >
            <LogIn size={13} /> + Gate Entry
          </button>
          <button
            type="button"
            onClick={loadMonitor}
            style={{
              padding: '6px 12px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              whiteSpace: 'nowrap',
            }}
          >
            <RefreshCw size={13} /> {loading ? 'Loading...' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* 5 Live KPI Cards in One Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: '10px' }}>
        <div className="sa2-card" style={{ borderLeft: '4px solid #16a34a', padding: '12px 14px' }}>
          <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Active Warehouses</div>
          <div style={{ fontSize: '19px', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>
            {kpis.totalActiveWarehouses} / {kpis.totalWarehouses}
          </div>
          <div style={{ fontSize: '10.5px', color: '#15803d' }}>Online regional hubs</div>
        </div>

        <div className="sa2-card" style={{ borderLeft: '4px solid #4f46e5', padding: '12px 14px' }}>
          <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Capacity Used</div>
          <div style={{ fontSize: '19px', fontWeight: 800, color: '#4f46e5', marginTop: '4px' }}>{kpis.overallCapacityPercent}% Full</div>
          <div style={{ fontSize: '10.5px', color: '#64748b' }}>Live pallet utilization</div>
        </div>

        <div className="sa2-card" style={{ borderLeft: '4px solid #2563eb', padding: '12px 14px' }}>
          <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Vehicles at Dock</div>
          <div style={{ fontSize: '19px', fontWeight: 800, color: '#1d4ed8', marginTop: '4px' }}>{kpis.vehiclesAtDock}</div>
          <div style={{ fontSize: '10.5px', color: '#64748b' }}>Loading / Unloading bays</div>
        </div>

        <div className="sa2-card" style={{ borderLeft: '4px solid #dc2626', padding: '12px 14px' }}>
          <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Low-Stock Alerts</div>
          <div style={{ fontSize: '19px', fontWeight: 800, color: '#b91c1c', marginTop: '4px' }}>{kpis.lowStockAlerts}</div>
          <div style={{ fontSize: '10.5px', color: '#b91c1c' }}>Below reorder threshold</div>
        </div>

        <div className="sa2-card" style={{ borderLeft: '4px solid #f59e0b', padding: '12px 14px' }}>
          <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Pending Dispatches</div>
          <div style={{ fontSize: '19px', fontWeight: 800, color: '#b45309', marginTop: '4px' }}>{kpis.pendingDispatchesToday}</div>
          <div style={{ fontSize: '10.5px', color: '#64748b' }}>Staged PRE_SHIPPED today</div>
        </div>
      </div>

      {/* 4 Sub-Tabs */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {[
          { id: 'bays', label: 'Live Bays & Gate', icon: Warehouse },
          { id: 'inventory', label: 'Inventory & Racks', icon: Package },
          { id: 'transfers', label: 'Transfers & Routing', icon: ArrowLeftRight },
          { id: 'audit', label: 'KPIs & Audit Log', icon: ClipboardList },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              style={{
                padding: '7px 14px',
                borderRadius: '10px',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                border: active ? '1px solid #2a1373' : '1px solid #e2e8f0',
                background: active ? '#2a1373' : '#ffffff',
                color: active ? '#ffffff' : '#334155',
              }}
            >
              <Icon size={14} /> {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Live Bays & Gate */}
      {activeTab === 'bays' && data && (
        <>
          <div className="sa2-card">
            <h3 style={{ margin: '0 0 12px', fontSize: '14.5px', fontWeight: 800 }}>Live Dock &amp; Bay Activity Grid</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '10px' }}>
              {data.bays.map((b) => {
                const style = BAY_COLORS[b.status] || BAY_COLORS.FREE;
                return (
                  <div
                    key={b.bayId}
                    style={{
                      background: style.bg,
                      border: `1.5px solid ${style.border}`,
                      borderRadius: '12px',
                      padding: '12px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: '13px', color: '#0f172a' }}>{b.hubId} · {b.bayName}</strong>
                      <span style={{ background: style.badgeBg, color: style.badgeText, padding: '2px 8px', borderRadius: '999px', fontSize: '10px', fontWeight: 800 }}>
                        {style.label}
                      </span>
                    </div>
                    {b.status === 'FREE' ? (
                      <div style={{ fontSize: '12px', color: '#15803d', fontWeight: 600 }}>Ready for incoming FTL carrier</div>
                    ) : (
                      <>
                        <div style={{ fontSize: '12px', fontWeight: 700, color: '#0f172a' }}>
                          {b.vehicleNumber} · {b.shipmentId}
                        </div>
                        <div style={{ fontSize: '11px', color: '#475569' }}>
                          Entry: {fmtTime(b.entryTime)} ({b.entrySource || 'QR'}) · Dwell: {b.dwellMinutes || 0} min
                        </div>
                        <div style={{ fontSize: '11px', color: style.badgeText, fontWeight: 700 }}>{b.eta}</div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="sa2-card">
            <h3 style={{ margin: '0 0 12px', fontSize: '14.5px', fontWeight: 800 }}>Live Shipment, Gate Entry &amp; Departure Table</h3>
            <div className="sa2-table-wrap">
              <table className="sa2-table" style={{ fontSize: '11.5px' }}>
                <thead>
                  <tr>
                    <th>Warehouse &amp; Bay</th>
                    <th>Order / Shipment</th>
                    <th>Lifecycle</th>
                    <th>Vehicle &amp; Captain</th>
                    <th>Cargo</th>
                    <th>Entry / Departure &amp; Dwell</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.bays.filter((b) => b.status !== 'FREE').map((b) => (
                    <tr key={b.bayId}>
                      <td><strong>{b.hubId} · {b.bayName}</strong><div style={{ fontSize: '10px', color: '#64748b' }}>{b.city}</div></td>
                      <td style={{ fontFamily: 'monospace', fontWeight: 700 }}>{b.shipmentId}</td>
                      <td>
                        <span style={{ padding: '2px 8px', borderRadius: '999px', fontSize: '10px', fontWeight: 700, background: b.status === 'DELAYED' ? '#fee2e2' : '#eff6ff', color: b.status === 'DELAYED' ? '#b91c1c' : '#1d4ed8' }}>
                          {b.lifecycleStatus || b.status}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{b.vehicleNumber} ({b.vehicleType})</div>
                        <div style={{ fontSize: '10.5px', color: '#64748b' }}>{b.driverName} · {b.driverPhone}</div>
                      </td>
                      <td>{b.cargoSummary}</td>
                      <td>
                        <div>Entry: <strong>{fmtTime(b.entryTime)}</strong> ({b.entrySource || 'QR'})</div>
                        <div style={{ color: b.status === 'DELAYED' ? '#b91c1c' : '#475569', fontWeight: b.status === 'DELAYED' ? 700 : 400 }}>
                          Exit: {b.departureTime ? `${fmtTime(b.departureTime)} (${b.departureSource})` : b.status === 'DELAYED' ? 'Missing (>2 hrs)' : 'Inside Bay'} · Dwell: {b.dwellMinutes || 0} min
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '5px', flexWrap: 'nowrap' }}>
                          {b.status === 'DELAYED' ? (
                            <button
                              type="button"
                              onClick={() => handleResolveOverstay(b.bayId)}
                              style={{ padding: '4px 8px', borderRadius: '6px', border: 'none', background: '#dc2626', color: '#ffffff', fontSize: '10.5px', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}
                            >
                              Confirm Exit
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleGateDeparture(b.bayId, 'QR_SCAN')}
                              style={{ padding: '4px 8px', borderRadius: '6px', border: 'none', background: '#16a34a', color: '#ffffff', fontSize: '10.5px', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                            >
                              <LogOut size={11} /> Mark Departed
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* TAB 2: Inventory & Racks */}
      {activeTab === 'inventory' && data && (
        <div className="sa2-card">
          <h3 style={{ margin: '0 0 12px', fontSize: '14.5px', fontWeight: 800 }}>Zone / Rack / Bin Inventory &amp; Reorder Alerts</h3>
          <div className="sa2-table-wrap">
            <table className="sa2-table" style={{ fontSize: '11.5px' }}>
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Item Name</th>
                  <th>Hub</th>
                  <th>Zone / Rack / Bin</th>
                  <th>Stock / Min</th>
                  <th>Batch / Expiry</th>
                  <th>Idle Days</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.inventory.map((item) => (
                  <tr key={item.sku}>
                    <td style={{ fontFamily: 'monospace', fontWeight: 700 }}>{item.sku}</td>
                    <td><strong>{item.name}</strong></td>
                    <td>{item.hubId} ({item.city})</td>
                    <td>{item.zoneBin}</td>
                    <td style={{ fontWeight: 700, color: item.lowStock ? '#dc2626' : '#0f172a' }}>{item.stock} / {item.minThreshold}</td>
                    <td>{item.batchExpiry}</td>
                    <td style={{ color: item.idleDays >= 60 ? '#b45309' : '#475569' }}>{item.idleDays}d {item.idleDays >= 60 ? '(Slow-Moving)' : ''}</td>
                    <td>
                      {item.lowStock ? (
                        <span style={{ background: '#fee2e2', color: '#b91c1c', padding: '2px 8px', borderRadius: '999px', fontSize: '10px', fontWeight: 700 }}>LOW STOCK</span>
                      ) : (
                        <span style={{ background: '#dcfce7', color: '#15803d', padding: '2px 8px', borderRadius: '999px', fontSize: '10px', fontWeight: 700 }}>HEALTHY</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Transfers & Routing */}
      {activeTab === 'transfers' && data && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '14px' }}>
          <div className="sa2-card">
            <h3 style={{ margin: '0 0 12px', fontSize: '14.5px', fontWeight: 800 }}>City Hub Congestion Heatmap</h3>
            <div className="sa2-table-wrap">
              <table className="sa2-table" style={{ fontSize: '11.5px' }}>
                <thead>
                  <tr>
                    <th>Hub</th>
                    <th>City</th>
                    <th>Capacity</th>
                    <th>Staff</th>
                    <th>Temp</th>
                    <th>Routing Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.hubs.map((h) => (
                    <tr key={h.hubId}>
                      <td><strong>{h.hubId}</strong></td>
                      <td>{h.city}</td>
                      <td style={{ fontWeight: 800, color: h.capacityUsedPercent >= 90 ? '#b91c1c' : h.capacityUsedPercent >= 70 ? '#b45309' : '#15803d' }}>
                        {h.capacityUsedPercent}%
                      </td>
                      <td>{h.activeStaff}</td>
                      <td>{h.tempCelsius}</td>
                      <td>
                        {h.capacityUsedPercent >= 90 ? (
                          <span style={{ background: '#fee2e2', color: '#b91c1c', padding: '2px 8px', borderRadius: '999px', fontSize: '10px', fontWeight: 700 }}>AUTO-REROUTE (&gt;90%)</span>
                        ) : (
                          <span style={{ background: '#dcfce7', color: '#15803d', padding: '2px 8px', borderRadius: '999px', fontSize: '10px', fontWeight: 700 }}>OPEN</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="sa2-card">
            <h3 style={{ margin: '0 0 12px', fontSize: '14.5px', fontWeight: 800 }}>Inter-Branch Stock Transfers</h3>
            <div className="sa2-table-wrap">
              <table className="sa2-table" style={{ fontSize: '11.5px' }}>
                <thead>
                  <tr>
                    <th>Transfer ID</th>
                    <th>Route</th>
                    <th>Items</th>
                    <th>Vehicle</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.transfers.map((t) => (
                    <tr key={t.trfId}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 700 }}>{t.trfId}</td>
                      <td>{t.fromHub} → {t.toHub}</td>
                      <td>{t.items}</td>
                      <td>{t.vehicle}</td>
                      <td><span style={{ background: t.status === 'COMPLETED' ? '#dcfce7' : '#eff6ff', color: t.status === 'COMPLETED' ? '#15803d' : '#1d4ed8', padding: '2px 8px', borderRadius: '999px', fontSize: '10px', fontWeight: 700 }}>{t.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: KPIs & Audit Log */}
      {activeTab === 'audit' && data && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '14px' }}>
          <div className="sa2-card">
            <h3 style={{ margin: '0 0 12px', fontSize: '14.5px', fontWeight: 800 }}>Turnaround Time (TAT) &amp; Missed-Exit Rate</h3>
            <div className="sa2-table-wrap">
              <table className="sa2-table" style={{ fontSize: '11.5px' }}>
                <thead>
                  <tr>
                    <th>Hub</th>
                    <th>Avg TAT (mins)</th>
                    <th>Missed-Exit Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {data.hubs.map((h) => (
                    <tr key={h.hubId}>
                      <td><strong>{h.hubId} ({h.city})</strong></td>
                      <td>{h.avgTatMinutes} min</td>
                      <td>{h.missedExitRate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="sa2-card">
            <h3 style={{ margin: '0 0 12px', fontSize: '14.5px', fontWeight: 800 }}>Gate &amp; Super Admin Audit Log</h3>
            <div className="sa2-table-wrap">
              <table className="sa2-table" style={{ fontSize: '11.5px' }}>
                <thead>
                  <tr>
                    <th>Action</th>
                    <th>Target</th>
                    <th>Actor</th>
                    <th>Reason</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {data.auditLogs.map((l) => (
                    <tr key={l.id}>
                      <td><strong>{l.action}</strong></td>
                      <td>{l.target}</td>
                      <td>{l.actor}</td>
                      <td>{l.reason}</td>
                      <td>{fmtTime(l.timestamp)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Gate Entry Modal */}
      {showEntryModal && (
        <div
          onClick={() => setShowEntryModal(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleGateEntry}
            style={{ background: '#ffffff', borderRadius: '14px', padding: '20px', width: '100%', maxWidth: '420px', display: 'flex', flexDirection: 'column', gap: '10px' }}
          >
            <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800 }}>Record Warehouse Gate Entry</h3>
            <select
              value={entryForm.bayId}
              onChange={(e) => setEntryForm({ ...entryForm, bayId: e.target.value })}
              style={{ padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}
            >
              {(data?.bays || []).map((b) => (
                <option key={b.bayId} value={b.bayId}>{b.hubId} · {b.bayName} ({b.status})</option>
              ))}
            </select>
            <input
              required
              placeholder="Vehicle Number (e.g. TS09UC4821)"
              value={entryForm.vehicleNumber}
              onChange={(e) => setEntryForm({ ...entryForm, vehicleNumber: e.target.value })}
              style={{ padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}
            />
            <input
              placeholder="Shipment / Order ID (optional)"
              value={entryForm.shipmentId}
              onChange={(e) => setEntryForm({ ...entryForm, shipmentId: e.target.value })}
              style={{ padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <select
                value={entryForm.mode}
                onChange={(e) => setEntryForm({ ...entryForm, mode: e.target.value })}
                style={{ padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}
              >
                <option value="LOADING">LOADING</option>
                <option value="UNLOADING">UNLOADING</option>
              </select>
              <select
                value={entryForm.entrySource}
                onChange={(e) => setEntryForm({ ...entryForm, entrySource: e.target.value })}
                style={{ padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}
              >
                <option value="QR_SCAN">QR_SCAN</option>
                <option value="MANUAL">MANUAL</option>
                <option value="AUTO_GEOFENCE">AUTO_GEOFENCE</option>
              </select>
            </div>
            <input
              placeholder="Cargo Summary (e.g. 40 Cartons Spare Parts)"
              value={entryForm.cargoSummary}
              onChange={(e) => setEntryForm({ ...entryForm, cargoSummary: e.target.value })}
              style={{ padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
              <button type="button" onClick={() => setShowEntryModal(false)} style={{ padding: '7px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '7px 14px', borderRadius: '8px', border: 'none', background: '#2a1373', color: '#ffffff', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}>Check In Vehicle</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
