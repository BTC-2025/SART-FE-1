import React, { useCallback, useEffect, useState } from 'react';
import { Building2, CheckCircle2, Ban, Trash2, RefreshCw, ShieldCheck } from 'lucide-react';

export default function MultiBranchControls() {
  const [summary, setSummary] = useState({
    totalTenants: 0,
    totalBranches: 0,
    activeBranches: 0,
    pendingBranches: 0,
  });
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadBranches = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/business/branches');
      const data = await res.json();
      if (data?.success) {
        setSummary(data.summary || {});
        setTenants(data.tenants || []);
      }
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBranches();
  }, [loadBranches]);

  const handleStatusChange = async (branchId, status) => {
    await fetch('/api/business/branches', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ branchId, status }),
    });
    loadBranches();
  };

  const handleDelete = async (branchId) => {
    await fetch(`/api/business/branches?branchId=${encodeURIComponent(branchId)}`, {
      method: 'DELETE',
    });
    loadBranches();
  };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="sa2-kpi-grid">
        <div className="sa2-kpi-card">
          <div className="sa2-kpi-label">Business Tenants</div>
          <div className="sa2-kpi-val">{summary.totalTenants}</div>
        </div>
        <div className="sa2-kpi-card">
          <div className="sa2-kpi-label">Total Branches</div>
          <div className="sa2-kpi-val">{summary.totalBranches}</div>
        </div>
        <div className="sa2-kpi-card">
          <div className="sa2-kpi-label">Active Branches</div>
          <div className="sa2-kpi-val" style={{ color: '#166534' }}>{summary.activeBranches}</div>
        </div>
        <div className="sa2-kpi-card">
          <div className="sa2-kpi-label">Pending Approval</div>
          <div className="sa2-kpi-val" style={{ color: '#b45309' }}>{summary.pendingBranches}</div>
        </div>
      </div>

      <div className="sa2-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>
              <ShieldCheck size={16} style={{ display: 'inline', marginRight: 6, color: '#2a1373' }} />
              Tenant Isolation &amp; Multi-Branch Tree
            </h3>
            <p style={{ margin: '3px 0 0', fontSize: 12, color: '#64748b' }}>
              Every branch is strictly isolated by <code>parentBusinessId + branchId</code> across Company A vs. Company B.
            </p>
          </div>
          <button type="button" className="sa2-btn-secondary" onClick={loadBranches}>
            <RefreshCw size={13} /> {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        {tenants.length === 0 ? (
          <div style={{ padding: 28, textAlign: 'center', color: '#94a3b8', border: '1px dashed #cbd5e1', borderRadius: 10, fontSize: 13 }}>
            No business branches created yet. Branches added in Business Portal (Manage Branches) appear here grouped by owner.
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 14 }}>
            {tenants.map((tenant) => (
              <div key={tenant.parentBusinessId} style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 14, background: '#f8fafc' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Building2 size={16} color="#2a1373" />
                    <strong style={{ fontSize: 14 }}>{tenant.ownerName || tenant.businessUserId}</strong>
                    <span className="sa2-pill sa2-pill-purple">{tenant.accountTier}</span>
                    <span style={{ fontSize: 11, color: '#64748b', fontFamily: 'monospace' }}>
                      Tenant: {tenant.parentBusinessId}
                    </span>
                  </div>
                  <span className="sa2-pill sa2-pill-green">Tenant Isolated</span>
                </div>

                <div className="sa2-table-wrap" style={{ background: '#ffffff' }}>
                  <table className="sa2-table">
                    <thead>
                      <tr>
                        <th>Branch ID</th>
                        <th>Branch Name</th>
                        <th>City / Area</th>
                        <th>Modules</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tenant.branches.map((b) => (
                        <tr key={b.branchId}>
                          <td style={{ fontFamily: 'monospace', fontWeight: 700 }}>{b.branchId}</td>
                          <td>
                            <div style={{ fontWeight: 700 }}>{b.branchName}</div>
                            <div style={{ fontSize: 11, color: '#64748b' }}>{b.branchEmail || b.branchPhone || '—'}</div>
                          </td>
                          <td>
                            <div>{b.location?.city || '—'}</div>
                            <div style={{ fontSize: 11, color: '#64748b' }}>{b.location?.area} {b.location?.pincode}</div>
                          </td>
                          <td style={{ fontSize: 11 }}>{(b.enabledModules || []).join(', ')}</td>
                          <td>
                            <span className={`sa2-pill ${b.status === 'ACTIVE' ? 'sa2-pill-green' : b.status === 'SUSPENDED' ? 'sa2-pill-red' : 'sa2-pill-amber'}`}>
                              {b.status}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 6 }}>
                              {b.status !== 'ACTIVE' && (
                                <button type="button" className="sa2-btn-primary" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => handleStatusChange(b.branchId, 'ACTIVE')}>
                                  <CheckCircle2 size={12} /> Approve
                                </button>
                              )}
                              {b.status !== 'SUSPENDED' && (
                                <button type="button" className="sa2-btn-secondary" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => handleStatusChange(b.branchId, 'SUSPENDED')}>
                                  <Ban size={12} /> Suspend
                                </button>
                              )}
                              <button type="button" className="sa2-btn-danger" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => handleDelete(b.branchId)}>
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
