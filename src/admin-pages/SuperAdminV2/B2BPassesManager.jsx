import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Upload, CheckCircle2, Pause, Play, Trash2, FileText } from 'lucide-react';

export default function B2BPassesManager({ user }) {
  const [summary, setSummary] = useState({
    totalCorporateAccounts: 0,
    activeBulkOrders: 0,
    totalPassesIssued: 0,
    totalActivePasses: 0,
    totalRevenueINR: 0,
    pendingApprovals: 0,
  });
  const [batches, setBatches] = useState([]);
  const [rules, setRules] = useState([]);
  const [passTypeFilter, setPassTypeFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [msg, setMsg] = useState('');
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [csvText, setCsvText] = useState('');

  const [form, setForm] = useState({
    companyName: '',
    businessTier: 'PRIMARY',
    gstNumber: '',
    passType: 'METRO_PASS',
    vehicleScope: 'HYD_METRO',
    cycle: 'MONTHLY',
    employeeCount: 100,
    unitPriceINR: 1400,
    discountPercent: 10,
    billingMode: 'MANUAL_INVOICE',
  });

  const [ruleForm, setRuleForm] = useState({
    passType: 'RIDE_PASS',
    vehicleScope: 'BIKE',
    cycle: 'MONTHLY',
    basePriceINR: 200,
    tier50Discount: 5,
    tier200Discount: 8,
    tier500Discount: 12,
  });

  const loadData = useCallback(async () => {
    try {
      const qs = new URLSearchParams({
        passType: passTypeFilter,
        search,
      }).toString();
      const res = await fetch(`/api/super-admin/b2b-passes?${qs}`);
      const data = await res.json();
      if (data?.success) {
        setSummary(data.summary || {});
        setBatches(data.bulkOrders || []);
        setRules(data.rules || []);
      }
    } catch {
      /* ignore */
    }
  }, [passTypeFilter, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateBatch = async (e) => {
    e.preventDefault();
    setMsg('');
    if (!form.companyName.trim()) {
      setMsg('Company Name is required.');
      return;
    }
    const res = await fetch('/api/super-admin/b2b-passes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'CREATE_BATCH', ...form }),
    });
    const data = await res.json();
    if (data?.success) {
      setMsg(`Created B2B batch ${data.batch.batchId} for ${data.batch.companyName}.`);
      setForm((p) => ({ ...p, companyName: '', gstNumber: '' }));
      loadData();
    }
  };

  const handleApprove = async (batchId) => {
    const utrNumber = window.prompt('Enter UTR / NEFT Reference Number:', `UTR${Date.now().toString().slice(-10)}`);
    if (!utrNumber) return;
    const res = await fetch('/api/super-admin/b2b-passes', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'APPROVE_BATCH',
        batchId,
        utrNumber,
        approvedBy: user?.email || 'balajiravi@bnxmail.com',
      }),
    });
    const data = await res.json();
    if (data?.success) {
      setMsg(`Approved ${batchId} (${data.passesGenerated} passes activated).`);
      loadData();
    }
  };

  const handleStatusToggle = async (batchId, nextStatus) => {
    await fetch('/api/super-admin/b2b-passes', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'UPDATE_STATUS', batchId, status: nextStatus }),
    });
    loadData();
  };

  const handleDelete = async (batchId) => {
    await fetch(`/api/super-admin/b2b-passes?batchId=${encodeURIComponent(batchId)}`, {
      method: 'DELETE',
    });
    loadData();
  };

  const handleAssignEmployees = async (e) => {
    e.preventDefault();
    if (!selectedBatch || !csvText.trim()) return;
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const employees = lines.map((line) => {
      const [empCode = '', name = '', phone = '', email = ''] = line.split(',').map((s) => s.trim());
      return { empCode, name, phone, email };
    });
    const res = await fetch('/api/super-admin/b2b-passes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'ASSIGN_EMPLOYEES',
        batchId: selectedBatch.batchId,
        employees,
      }),
    });
    const data = await res.json();
    if (data?.success) {
      setMsg(`Assigned ${data.assignedCount} employees to ${selectedBatch.batchId}. Sample Pass: ${data.samplePass?.passId}`);
      setCsvText('');
      setSelectedBatch(null);
      loadData();
    }
  };

  const handleSaveRule = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/super-admin/b2b-passes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'SAVE_RULES',
        passType: ruleForm.passType,
        vehicleScope: ruleForm.vehicleScope,
        cycle: ruleForm.cycle,
        basePriceINR: Number(ruleForm.basePriceINR),
        corporateTiers: [
          { minEmployees: 50, maxEmployees: 199, discountPercent: Number(ruleForm.tier50Discount) },
          { minEmployees: 200, maxEmployees: 499, discountPercent: Number(ruleForm.tier200Discount) },
          { minEmployees: 500, maxEmployees: 10000, discountPercent: Number(ruleForm.tier500Discount) },
        ],
      }),
    });
    const data = await res.json();
    if (data?.success) {
      setMsg(`Saved corporate discount tiers for ${ruleForm.passType} (${ruleForm.vehicleScope}).`);
      loadData();
    }
  };

  const handleDownloadInvoice = (b) => {
    const invoice = {
      invoiceNumber: `INV-${b.batchId}`,
      companyName: b.companyName,
      businessTier: b.businessTier,
      gstNumber: b.gstNumber || 'N/A (Non-GST)',
      passType: b.passType,
      vehicleScope: b.vehicleScope,
      employeeCount: b.employeeCount,
      unitPriceINR: b.unitPriceINR,
      discountPercent: b.discountPercent,
      totalAmountINR: b.totalAmountINR,
      billingMode: b.billingMode,
      paymentStatus: b.paymentStatus,
      utrNumber: b.utrNumber || 'PENDING',
    };
    const blob = new Blob([JSON.stringify(invoice, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${invoice.invoiceNumber}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {/* KPI Cards */}
      <div className="sa2-kpi-grid">
        <div className="sa2-kpi-card">
          <div className="sa2-kpi-label">Corporate Accounts</div>
          <div className="sa2-kpi-val">{summary.totalCorporateAccounts}</div>
        </div>
        <div className="sa2-kpi-card">
          <div className="sa2-kpi-label">Active Bulk Orders</div>
          <div className="sa2-kpi-val">{summary.activeBulkOrders}</div>
        </div>
        <div className="sa2-kpi-card">
          <div className="sa2-kpi-label">Passes Issued / Active</div>
          <div className="sa2-kpi-val">{summary.totalPassesIssued} / {summary.totalActivePasses}</div>
        </div>
        <div className="sa2-kpi-card">
          <div className="sa2-kpi-label">B2B Revenue (INR)</div>
          <div className="sa2-kpi-val" style={{ color: '#166534' }}>
            ₹{Number(summary.totalRevenueINR || 0).toLocaleString('en-IN')}
          </div>
        </div>
        <div className="sa2-kpi-card">
          <div className="sa2-kpi-label">Pending Approvals</div>
          <div className="sa2-kpi-val" style={{ color: '#b45309' }}>{summary.pendingApprovals}</div>
        </div>
      </div>

      {/* Create B2B Bulk Pass Batch */}
      <div className="sa2-card">
        <h3 style={{ marginTop: 0, fontSize: 15, fontWeight: 700 }}>Create B2B Bulk Employee Pass Batch</h3>
        <form onSubmit={handleCreateBatch} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
          <input
            className="sa2-input"
            placeholder="Company Name *"
            value={form.companyName}
            onChange={(e) => setForm((p) => ({ ...p, companyName: e.target.value }))}
          />
          <select
            className="sa2-select"
            value={form.businessTier}
            onChange={(e) => setForm((p) => ({ ...p, businessTier: e.target.value }))}
          >
            <option value="PRIMARY">PRIMARY (GST)</option>
            <option value="SECONDARY">SECONDARY (Non-GST)</option>
          </select>
          {form.businessTier === 'PRIMARY' && (
            <input
              className="sa2-input"
              placeholder="GST Number"
              value={form.gstNumber}
              onChange={(e) => setForm((p) => ({ ...p, gstNumber: e.target.value }))}
            />
          )}
          <select
            className="sa2-select"
            value={form.passType}
            onChange={(e) => setForm((p) => ({ ...p, passType: e.target.value }))}
          >
            <option value="METRO_PASS">Metro Pass</option>
            <option value="LOCAL_BUS_PASS">Local Bus Pass</option>
            <option value="RIDE_PASS">Ride Pass</option>
          </select>
          <select
            className="sa2-select"
            value={form.vehicleScope}
            onChange={(e) => setForm((p) => ({ ...p, vehicleScope: e.target.value }))}
          >
            <option value="HYD_METRO">HYD_METRO</option>
            <option value="TSRTC_CITY">TSRTC_CITY</option>
            <option value="BIKE">BIKE</option>
            <option value="AUTO">AUTO</option>
            <option value="CAR">CAR</option>
          </select>
          <select
            className="sa2-select"
            value={form.cycle}
            onChange={(e) => setForm((p) => ({ ...p, cycle: e.target.value }))}
          >
            <option value="DAY">Daily</option>
            <option value="WEEKLY">Weekly</option>
            <option value="MONTHLY">Monthly</option>
          </select>
          <input
            className="sa2-input"
            type="number"
            placeholder="Employees"
            value={form.employeeCount}
            onChange={(e) => setForm((p) => ({ ...p, employeeCount: Number(e.target.value) }))}
          />
          <input
            className="sa2-input"
            type="number"
            placeholder="Unit Price (₹)"
            value={form.unitPriceINR}
            onChange={(e) => setForm((p) => ({ ...p, unitPriceINR: Number(e.target.value) }))}
          />
          <input
            className="sa2-input"
            type="number"
            placeholder="Discount %"
            value={form.discountPercent}
            onChange={(e) => setForm((p) => ({ ...p, discountPercent: Number(e.target.value) }))}
          />
          <select
            className="sa2-select"
            value={form.billingMode}
            onChange={(e) => setForm((p) => ({ ...p, billingMode: e.target.value }))}
          >
            <option value="MANUAL_INVOICE">Manual Invoice</option>
            <option value="MANUAL_BANK_TRANSFER">Manual Bank Transfer</option>
          </select>
          <button type="submit" className="sa2-btn-primary">
            <Plus size={14} /> Create Batch
          </button>
        </form>
        {msg && <div className="sa2-alert-success" style={{ marginTop: 10 }}>{msg}</div>}
      </div>

      {/* Batches List & Filters */}
      <div className="sa2-card">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {['ALL', 'METRO_PASS', 'LOCAL_BUS_PASS', 'RIDE_PASS'].map((pt) => (
              <button
                key={pt}
                type="button"
                className={passTypeFilter === pt ? 'sa2-btn-primary' : 'sa2-btn-secondary'}
                onClick={() => setPassTypeFilter(pt)}
              >
                {pt.replace(/_/g, ' ')}
              </button>
            ))}
          </div>
          <input
            className="sa2-input"
            style={{ maxWidth: 240 }}
            placeholder="Search Batch ID or Company..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="sa2-table-wrap">
          <table className="sa2-table">
            <thead>
              <tr>
                <th>Batch ID</th>
                <th>Company</th>
                <th>Pass / Scope</th>
                <th>Employees</th>
                <th>Total (INR)</th>
                <th>Payment / Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {batches.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: '#94a3b8', padding: 20 }}>
                    No B2B bulk employee pass batches yet. Create a batch above.
                  </td>
                </tr>
              ) : (
                batches.map((b) => (
                  <tr key={b.batchId}>
                    <td style={{ fontWeight: 700, fontFamily: 'monospace' }}>{b.batchId}</td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{b.companyName}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>
                        {b.businessTier} {b.gstNumber ? `· ${b.gstNumber}` : '· Non-GST'}
                      </div>
                    </td>
                    <td>
                      <div>{b.passType}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{b.vehicleScope} · {b.cycle}</div>
                    </td>
                    <td>
                      {b.employeeCount}
                      {Array.isArray(b.employees) && b.employees.length > 0 && (
                        <div style={{ fontSize: 10.5, color: '#166534' }}>{b.employees.length} assigned</div>
                      )}
                    </td>
                    <td style={{ fontWeight: 700 }}>
                      ₹{Number(b.totalAmountINR || 0).toLocaleString('en-IN')}
                      <div style={{ fontSize: 10.5, color: '#64748b' }}>{b.discountPercent}% off</div>
                    </td>
                    <td>
                      <span className={`sa2-pill ${b.status === 'ACTIVE' ? 'sa2-pill-green' : b.status === 'PAUSED' ? 'sa2-pill-red' : 'sa2-pill-amber'}`}>
                        {b.status}
                      </span>
                      <div style={{ fontSize: 10.5, color: '#64748b', marginTop: 2 }}>{b.paymentStatus}</div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {b.status === 'PENDING_APPROVAL' && (
                          <button type="button" className="sa2-btn-primary" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => handleApprove(b.batchId)}>
                            <CheckCircle2 size={12} /> Approve
                          </button>
                        )}
                        {b.status === 'ACTIVE' ? (
                          <button type="button" className="sa2-btn-secondary" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => handleStatusToggle(b.batchId, 'PAUSED')}>
                            <Pause size={12} /> Pause
                          </button>
                        ) : b.status === 'PAUSED' ? (
                          <button type="button" className="sa2-btn-secondary" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => handleStatusToggle(b.batchId, 'ACTIVE')}>
                            <Play size={12} /> Resume
                          </button>
                        ) : null}
                        <button type="button" className="sa2-btn-secondary" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => setSelectedBatch(b)}>
                          <Upload size={12} /> CSV
                        </button>
                        <button type="button" className="sa2-btn-secondary" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => handleDownloadInvoice(b)}>
                          <FileText size={12} /> Invoice
                        </button>
                        <button type="button" className="sa2-btn-danger" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => handleDelete(b.batchId)}>
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {selectedBatch && (
          <form onSubmit={handleAssignEmployees} style={{ marginTop: 14, padding: 12, borderRadius: 10, background: '#f8fafc', border: '1px solid #cbd5e1' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <strong style={{ fontSize: 13 }}>Bulk Upload Employees CSV for {selectedBatch.batchId} ({selectedBatch.companyName})</strong>
              <button type="button" className="sa2-btn-secondary" onClick={() => setSelectedBatch(null)}>Close</button>
            </div>
            <textarea
              className="sa2-textarea"
              rows={4}
              placeholder="empCode, name, phone, email (one employee per line)&#10;TM10421, Ravi Teja, +919848012345, ravi.t@company.com"
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
            />
            <button type="submit" className="sa2-btn-primary" style={{ marginTop: 8 }}>
              <Upload size={13} /> Assign Employees &amp; Generate Passes
            </button>
          </form>
        )}
      </div>

      {/* Corporate Discount Tiers */}
      <div className="sa2-card">
        <h3 style={{ marginTop: 0, fontSize: 15, fontWeight: 700 }}>Corporate Discount Tiers</h3>
        <form onSubmit={handleSaveRule} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10, alignItems: 'end' }}>
          <div>
            <label className="sa2-label">Pass Type</label>
            <select className="sa2-select" value={ruleForm.passType} onChange={(e) => setRuleForm((p) => ({ ...p, passType: e.target.value }))}>
              <option value="RIDE_PASS">Ride Pass</option>
              <option value="LOCAL_BUS_PASS">Local Bus Pass</option>
              <option value="METRO_PASS">Metro Pass</option>
            </select>
          </div>
          <div>
            <label className="sa2-label">Scope</label>
            <select className="sa2-select" value={ruleForm.vehicleScope} onChange={(e) => setRuleForm((p) => ({ ...p, vehicleScope: e.target.value }))}>
              <option value="BIKE">BIKE</option>
              <option value="AUTO">AUTO</option>
              <option value="CAR">CAR</option>
              <option value="HYD_METRO">HYD_METRO</option>
              <option value="TSRTC_CITY">TSRTC_CITY</option>
            </select>
          </div>
          <div>
            <label className="sa2-label">Base Price (₹)</label>
            <input type="number" className="sa2-input" value={ruleForm.basePriceINR} onChange={(e) => setRuleForm((p) => ({ ...p, basePriceINR: e.target.value }))} />
          </div>
          <div>
            <label className="sa2-label">50–199 Emp (%)</label>
            <input type="number" className="sa2-input" value={ruleForm.tier50Discount} onChange={(e) => setRuleForm((p) => ({ ...p, tier50Discount: e.target.value }))} />
          </div>
          <div>
            <label className="sa2-label">200–499 Emp (%)</label>
            <input type="number" className="sa2-input" value={ruleForm.tier200Discount} onChange={(e) => setRuleForm((p) => ({ ...p, tier200Discount: e.target.value }))} />
          </div>
          <div>
            <label className="sa2-label">500+ Emp (%)</label>
            <input type="number" className="sa2-input" value={ruleForm.tier500Discount} onChange={(e) => setRuleForm((p) => ({ ...p, tier500Discount: e.target.value }))} />
          </div>
          <button type="submit" className="sa2-btn-primary">Save Tiers</button>
        </form>
        {rules.length > 0 && (
          <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {rules.map((r) => (
              <span key={r.id} className="sa2-pill sa2-pill-purple">
                {r.passType} ({r.vehicleScope}) · ₹{r.basePriceINR}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
