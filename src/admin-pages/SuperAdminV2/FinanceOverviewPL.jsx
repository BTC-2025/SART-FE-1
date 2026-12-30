import React, { useEffect, useState } from 'react';
import {
  TrendingUp,
  Wallet,
  ArrowDownRight,
  Download,
  Lock,
  RefreshCw,
  Building2,
  MapPin,
  BarChart3,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

const fmtINR = (val) => `₹${Number(val || 0).toLocaleString('en-IN')}`;

export default function FinanceOverviewPL() {
  const [range, setRange] = useState('30d');
  const [city, setCity] = useState('all');
  const [vertical, setVertical] = useState('all');
  const [view, setView] = useState('accrual');
  const [activeSubTab, setActiveSubTab] = useState('pnl');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [locking, setLocking] = useState(false);

  const loadFinance = async () => {
    setLoading(true);
    try {
      const url = `http://localhost:5000/api/finance/overview?range=${encodeURIComponent(range)}&city=${encodeURIComponent(city)}&vertical=${encodeURIComponent(vertical)}&view=${encodeURIComponent(view)}`;
      const res = await fetch(url);
      const json = await res.json();
      if (json && json.success) {
        setData(json);
      }
    } catch {
      // keep previous data if offline
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFinance();
  }, [range, city, vertical, view]);

  const handleExportCsv = () => {
    if (!data) return;
    const rows = [
      ['Section', 'Metric / Line Item', 'Bookings', 'GMV (INR)', 'Amount / Net (INR)', 'Margin / %'],
      ['KPI', 'Total GMV', '', data.kpis.totalGmv, data.kpis.totalGmv, ''],
      ['KPI', 'Net Platform Revenue', '', '', data.kpis.netPlatformRevenue, ''],
      ['KPI', 'Total Payouts & Costs', '', '', data.kpis.totalPayoutsAndCosts, ''],
      ['KPI', 'Net Profit / Loss', '', '', data.kpis.netProfit, `${data.kpis.netMarginPercent}%`],
      ['KPI', 'B2B Receivables', '', '', data.kpis.b2bReceivables, ''],
      ...data.verticalRows.map((v) => [
        'Vertical',
        v.vertical,
        v.bookings,
        v.gmv,
        v.netContribution,
        `${v.marginPercent}%`,
      ]),
      ...data.cities.map((c) => [
        'City',
        c.city,
        c.bookings,
        c.gmv,
        c.netRevenue,
        `+${c.growthPercent}%`,
      ]),
    ];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = '\uFEFF' + rows.map((r) => r.map(esc).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SART-Finance-PL-${range}-${view}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleLockPeriod = async () => {
    setLocking(true);
    try {
      const res = await fetch('http://localhost:5000/api/finance/period-lock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ period: 'Dec 2026', lockedBy: 'Super Admin' }),
      });
      const json = await res.json();
      if (json?.success) {
        setData((prev) => (prev ? { ...prev, periodLocks: json.periodLocks } : prev));
      }
    } catch {}
    setLocking(false);
  };

  const kpis = data?.kpis || {
    totalGmv: 0,
    netPlatformRevenue: 0,
    totalPayoutsAndCosts: 0,
    netProfit: 0,
    netMarginPercent: 0,
    b2bReceivables: 0,
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Top Bar Controls */}
      <div
        className="sa2-card"
        style={{
          display: 'flex',
          flexWrap: 'nowrap',
          gap: '6px',
          alignItems: 'center',
          justifyContent: 'space-between',
          overflowX: 'auto',
          padding: '10px 12px',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'nowrap', gap: '5px', alignItems: 'center', flexShrink: 0 }}>
          {[
            { id: 'today', label: 'Today' },
            { id: '7d', label: '7D' },
            { id: '30d', label: '30D' },
            { id: 'quarter', label: 'Quarter' },
            { id: 'fy', label: 'FY 2026–27' },
          ].map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRange(r.id)}
              style={{
                padding: '5px 8px',
                borderRadius: '7px',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                border: range === r.id ? '1px solid #4f46e5' : '1px solid #e2e8f0',
                background: range === r.id ? '#4f46e5' : '#ffffff',
                color: range === r.id ? '#ffffff' : '#334155',
              }}
            >
              {r.label}
            </button>
          ))}

          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            style={{ padding: '5px 7px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '11px', fontWeight: 600, maxWidth: '105px' }}
          >
            <option value="all">All Cities</option>
            <option value="hyderabad">Hyderabad</option>
            <option value="bengaluru">Bengaluru</option>
            <option value="chennai">Chennai</option>
            <option value="katpadi">Katpadi</option>
          </select>

          <select
            value={vertical}
            onChange={(e) => setVertical(e.target.value)}
            style={{ padding: '5px 7px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '11px', fontWeight: 600, maxWidth: '125px' }}
          >
            <option value="all">All Verticals</option>
            <option value="rental">Rentals</option>
            <option value="carrier">Carriers (FTL)</option>
            <option value="ride">On-Demand Rides</option>
            <option value="driver_hire">Driver Hire</option>
            <option value="parking">Smart Parking</option>
            <option value="bus_metro">Buses &amp; Metro</option>
            <option value="vehicle_buy">Vehicles &amp; Spares</option>
            <option value="b2b_bulk">B2B Bulk &amp; Subscriptions</option>
          </select>

          <div style={{ display: 'inline-flex', borderRadius: '7px', border: '1px solid #cbd5e1', overflow: 'hidden', flexShrink: 0 }}>
            {[
              { id: 'accrual', label: 'Accrual' },
              { id: 'cash', label: 'Cash' },
            ].map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setView(v.id)}
                style={{
                  padding: '5px 8px',
                  fontSize: '11px',
                  fontWeight: 700,
                  border: 'none',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  background: view === v.id ? '#0f172a' : '#ffffff',
                  color: view === v.id ? '#ffffff' : '#475569',
                }}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '5px', alignItems: 'center', flexShrink: 0 }}>
          <button
            type="button"
            onClick={loadFinance}
            style={{
              padding: '5px 9px',
              borderRadius: '7px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
            }}
          >
            <RefreshCw size={12} /> {loading ? 'Loading...' : 'Refresh'}
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            style={{
              padding: '5px 9px',
              borderRadius: '7px',
              border: '1px solid #16a34a',
              background: '#f0fdf4',
              color: '#15803d',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
            }}
          >
            <Download size={12} /> Export CSV
          </button>
          <button
            type="button"
            onClick={handleLockPeriod}
            disabled={locking}
            style={{
              padding: '5px 9px',
              borderRadius: '7px',
              border: 'none',
              background: '#2a1373',
              color: '#ffffff',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
            }}
          >
            <Lock size={12} /> {locking ? 'Locking...' : 'Lock Dec 2026'}
          </button>
        </div>
      </div>

      {/* 5 KPI Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: '10px' }}>
        <div className="sa2-card" style={{ borderLeft: '4px solid #2563eb', padding: '12px 14px' }}>
          <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Total GMV</div>
          <div style={{ fontSize: '18px', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>{fmtINR(kpis.totalGmv)}</div>
          <div style={{ fontSize: '10.5px', color: '#2563eb', marginTop: '2px' }}>Gross booking inflows</div>
        </div>

        <div className="sa2-card" style={{ borderLeft: '4px solid #4f46e5', padding: '12px 14px' }}>
          <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Net Platform Revenue</div>
          <div style={{ fontSize: '18px', fontWeight: 800, color: '#4f46e5', marginTop: '4px' }}>{fmtINR(kpis.netPlatformRevenue)}</div>
          <div style={{ fontSize: '10.5px', color: '#64748b', marginTop: '2px' }}>Commissions + Fees + Subs</div>
        </div>

        <div className="sa2-card" style={{ borderLeft: '4px solid #f59e0b', padding: '12px 14px' }}>
          <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Total Payouts &amp; Costs</div>
          <div style={{ fontSize: '18px', fontWeight: 800, color: '#b45309', marginTop: '4px' }}>{fmtINR(kpis.totalPayoutsAndCosts)}</div>
          <div style={{ fontSize: '10.5px', color: '#64748b', marginTop: '2px' }}>OpEx + Discounts + Tax</div>
        </div>

        <div className="sa2-card" style={{ borderLeft: `4px solid ${kpis.netProfit >= 0 ? '#16a34a' : '#dc2626'}`, padding: '12px 14px' }}>
          <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Net Profit / Loss</div>
          <div style={{ fontSize: '18px', fontWeight: 800, color: kpis.netProfit >= 0 ? '#15803d' : '#b91c1c', marginTop: '4px' }}>
            {fmtINR(kpis.netProfit)} <span style={{ fontSize: '11.5px' }}>({kpis.netMarginPercent}%)</span>
          </div>
          <div style={{ fontSize: '10.5px', color: '#15803d', marginTop: '2px' }}>Operating Profit - Tax</div>
        </div>

        <div className="sa2-card" style={{ borderLeft: '4px solid #dc2626', padding: '12px 14px' }}>
          <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>B2B Receivables</div>
          <div style={{ fontSize: '18px', fontWeight: 800, color: '#b91c1c', marginTop: '4px' }}>{fmtINR(kpis.b2bReceivables)}</div>
          <div style={{ fontSize: '10.5px', color: '#64748b', marginTop: '2px' }}>Unpaid NET-15 / NET-30</div>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {[
          { id: 'pnl', label: 'P&L Statement & Cash Flow', icon: Wallet },
          { id: 'verticals', label: 'Verticals & Margin % Ranking', icon: BarChart3 },
          { id: 'cities', label: 'City GMV & Leaderboard', icon: MapPin },
          { id: 'aging', label: 'B2B Aging, Budgets & Audit', icon: Building2 },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeSubTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveSubTab(t.id)}
              style={{
                padding: '8px 14px',
                borderRadius: '10px',
                fontSize: '12.5px',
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

      {/* TAB 1: Full P&L Statement + Cash Flow */}
      {activeSubTab === 'pnl' && data && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '16px' }}>
          <div className="sa2-card">
            <h3 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>
              Full Super Admin P&amp;L Breakdown ({view === 'cash' ? 'Cash Basis' : 'Accrual Basis'})
            </h3>
            <div className="sa2-table-wrap">
              <table className="sa2-table">
                <thead>
                  <tr>
                    <th>Category / Line Item</th>
                    <th style={{ textAlign: 'right' }}>Amount (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td><strong>Gross Inflows (Total GMV)</strong></td><td style={{ textAlign: 'right', fontWeight: 800 }}>{fmtINR(data.pnlBreakdown.grossInflowsGmv)}</td></tr>
                  <tr><td>Platform Commissions</td><td style={{ textAlign: 'right' }}>{fmtINR(data.pnlBreakdown.platformRevenue.commissions)}</td></tr>
                  <tr><td>Convenience / Booking Fees</td><td style={{ textAlign: 'right' }}>{fmtINR(data.pnlBreakdown.platformRevenue.convenienceFees)}</td></tr>
                  <tr><td>Business &amp; B2B Subscriptions</td><td style={{ textAlign: 'right' }}>{fmtINR(data.pnlBreakdown.platformRevenue.subscriptions)}</td></tr>
                  <tr><td>Ride / Bus / Metro Bulk Pass Sales</td><td style={{ textAlign: 'right' }}>{fmtINR(data.pnlBreakdown.platformRevenue.bulkPasses)}</td></tr>
                  <tr><td>Ad &amp; Featured Listing Fees + Late Fees</td><td style={{ textAlign: 'right' }}>{fmtINR(data.pnlBreakdown.platformRevenue.adsAndListings + data.pnlBreakdown.platformRevenue.cancellationFees)}</td></tr>
                  <tr><td>Promo Discounts &amp; Refunds</td><td style={{ textAlign: 'right', color: '#dc2626' }}>-{fmtINR(data.pnlBreakdown.deductionsAndExpenses.discountsAndPromos)}</td></tr>
                  <tr style={{ background: '#eef2ff' }}><td><strong>Net Platform Revenue</strong></td><td style={{ textAlign: 'right', fontWeight: 800, color: '#4338ca' }}>{fmtINR(data.pnlBreakdown.summary.netPlatformRevenue)}</td></tr>
                  <tr><td>Payment Gateway Fees</td><td style={{ textAlign: 'right', color: '#b45309' }}>-{fmtINR(data.pnlBreakdown.deductionsAndExpenses.gatewayFees)}</td></tr>
                  <tr><td>Cloud / AWS &amp; SMS / WhatsApp Costs</td><td style={{ textAlign: 'right', color: '#b45309' }}>-{fmtINR(data.pnlBreakdown.deductionsAndExpenses.cloudAndMessaging)}</td></tr>
                  <tr><td>Marketing + Staff Salaries + Carrier Insurance</td><td style={{ textAlign: 'right', color: '#b45309' }}>-{fmtINR(data.pnlBreakdown.deductionsAndExpenses.marketing + data.pnlBreakdown.deductionsAndExpenses.staffSalaries + data.pnlBreakdown.directPayouts.carrierInsurance)}</td></tr>
                  <tr style={{ background: '#f8fafc' }}><td><strong>Operating Profit</strong></td><td style={{ textAlign: 'right', fontWeight: 800 }}>{fmtINR(data.pnlBreakdown.summary.operatingProfit)}</td></tr>
                  <tr><td>Output GST - Input Tax Credit (Net Tax)</td><td style={{ textAlign: 'right', color: '#dc2626' }}>-{fmtINR(data.pnlBreakdown.taxAndCompliance.netTaxLiability)}</td></tr>
                  <tr style={{ background: '#dcfce7' }}><td><strong>Final Net Profit / Loss</strong></td><td style={{ textAlign: 'right', fontWeight: 900, color: '#15803d' }}>{fmtINR(data.pnlBreakdown.summary.netProfit)}</td></tr>
                </tbody>
              </table>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="sa2-card">
              <h3 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>
                Cash Flow &amp; Liquidity Position
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div style={{ padding: '12px', borderRadius: '10px', background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#166534' }}>Cash in Hand / Bank</div>
                  <div style={{ fontSize: '18px', fontWeight: 800, color: '#15803d' }}>{fmtINR(data.cashFlow.cashInBank)}</div>
                </div>
                <div style={{ padding: '12px', borderRadius: '10px', background: '#fef2f2', border: '1px solid #fecaca' }}>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#991b1b' }}>Pending B2B Receivables</div>
                  <div style={{ fontSize: '18px', fontWeight: 800, color: '#b91c1c' }}>{fmtINR(data.cashFlow.pendingB2BReceivables)}</div>
                </div>
                <div style={{ padding: '12px', borderRadius: '10px', background: '#fffbeb', border: '1px solid #fde68a' }}>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#92400e' }}>Pending Payout Liabilities</div>
                  <div style={{ fontSize: '18px', fontWeight: 800, color: '#b45309' }}>{fmtINR(data.cashFlow.pendingPayoutLiabilities)}</div>
                </div>
                <div style={{ padding: '12px', borderRadius: '10px', background: '#eff6ff', border: '1px solid #bfdbfe' }}>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#1e40af' }}>Net Free Cash</div>
                  <div style={{ fontSize: '18px', fontWeight: 800, color: '#1d4ed8' }}>{fmtINR(data.cashFlow.netFreeCash)}</div>
                </div>
              </div>
            </div>

            <div className="sa2-card">
              <h3 style={{ margin: '0 0 10px', fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>
                Direct Payouts &amp; Tax Compliance
              </h3>
              <div style={{ fontSize: '12.5px', color: '#334155', display: 'grid', gap: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Captain Earnings</span><strong>{fmtINR(data.pnlBreakdown.directPayouts.captainEarnings)}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Business Partner Earnings</span><strong>{fmtINR(data.pnlBreakdown.directPayouts.businessPartnerEarnings)}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Third-Party / FASTag / Govt Transit</span><strong>{fmtINR(data.pnlBreakdown.directPayouts.thirdPartySettlements)}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #e2e8f0', paddingTop: '8px' }}>
                  <span>TDS Deducted on Payouts (1%)</span><strong>{fmtINR(data.pnlBreakdown.taxAndCompliance.tdsDeducted)}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Verticals & Margin Ranking */}
      {activeSubTab === 'verticals' && data && (
        <div className="sa2-card">
          <h3 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>
            Revenue by Vertical &amp; Margin % Ranking
          </h3>
          <div className="sa2-table-wrap">
            <table className="sa2-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Vertical</th>
                  <th>Bookings</th>
                  <th>GMV (₹)</th>
                  <th>Commission / Rev (₹)</th>
                  <th>Refunds / Discounts (₹)</th>
                  <th>Net Contribution (₹)</th>
                  <th>Margin %</th>
                </tr>
              </thead>
              <tbody>
                {data.verticalRows.map((v, i) => (
                  <tr key={v.key}>
                    <td>#{i + 1}</td>
                    <td><strong>{v.vertical}</strong></td>
                    <td>{v.bookings.toLocaleString('en-IN')}</td>
                    <td>{fmtINR(v.gmv)}</td>
                    <td style={{ color: '#4338ca', fontWeight: 700 }}>{fmtINR(v.commissionRev)}</td>
                    <td style={{ color: '#dc2626' }}>-{fmtINR(v.refundsDiscounts)}</td>
                    <td style={{ color: '#15803d', fontWeight: 800 }}>{fmtINR(v.netContribution)}</td>
                    <td>
                      <span style={{ background: '#dcfce7', color: '#15803d', padding: '2px 8px', borderRadius: '999px', fontSize: '11px', fontWeight: 700 }}>
                        {v.marginPercent}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: City GMV & Business Leaderboard */}
      {activeSubTab === 'cities' && data && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '16px' }}>
          <div className="sa2-card">
            <h3 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>City GMV Comparison</h3>
            <div className="sa2-table-wrap">
              <table className="sa2-table">
                <thead>
                  <tr>
                    <th>City</th>
                    <th>Businesses</th>
                    <th>Bookings</th>
                    <th>GMV (₹)</th>
                    <th>Net Rev (₹)</th>
                    <th>Growth</th>
                  </tr>
                </thead>
                <tbody>
                  {data.cities.map((c) => (
                    <tr key={c.city}>
                      <td><strong>{c.city}</strong></td>
                      <td>{c.activeBusinesses}</td>
                      <td>{c.bookings}</td>
                      <td>{fmtINR(c.gmv)}</td>
                      <td style={{ color: '#4338ca', fontWeight: 700 }}>{fmtINR(c.netRevenue)}</td>
                      <td style={{ color: '#15803d', fontWeight: 700 }}>+{c.growthPercent}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="sa2-card">
            <h3 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>Business &amp; Branch Profitability Leaderboard</h3>
            <div className="sa2-table-wrap">
              <table className="sa2-table">
                <thead>
                  <tr>
                    <th>Partner Company</th>
                    <th>City</th>
                    <th>Bookings</th>
                    <th>GMV (₹)</th>
                    <th>Commission (₹)</th>
                    <th>Refund %</th>
                  </tr>
                </thead>
                <tbody>
                  {data.businessLeaderboard.map((b) => (
                    <tr key={b.name}>
                      <td><strong>{b.name}</strong></td>
                      <td>{b.city}</td>
                      <td>{b.bookings}</td>
                      <td>{fmtINR(b.gmv)}</td>
                      <td style={{ color: '#15803d', fontWeight: 700 }}>{fmtINR(b.commissionGenerated)}</td>
                      <td>{b.refundRatePercent}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: B2B Aging, Department Budgets & Audit */}
      {activeSubTab === 'aging' && data && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '16px' }}>
          <div className="sa2-card">
            <h3 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>B2B Credit Aging Report</h3>
            <div className="sa2-table-wrap">
              <table className="sa2-table">
                <thead>
                  <tr>
                    <th>Aging Bucket</th>
                    <th>Accounts</th>
                    <th>Outstanding (₹)</th>
                    <th>Risk</th>
                  </tr>
                </thead>
                <tbody>
                  {data.creditAging.map((a) => (
                    <tr key={a.bucket}>
                      <td><strong>{a.bucket}</strong></td>
                      <td>{a.accounts}</td>
                      <td>{fmtINR(a.amount)}</td>
                      <td>
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: '999px',
                            fontSize: '11px',
                            fontWeight: 700,
                            background: a.risk === 'LOW' ? '#dcfce7' : a.risk === 'MEDIUM' ? '#fef3c7' : '#fee2e2',
                            color: a.risk === 'LOW' ? '#15803d' : a.risk === 'MEDIUM' ? '#b45309' : '#b91c1c',
                          }}
                        >
                          {a.risk}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h3 style={{ margin: '18px 0 10px', fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>
              Reconciliation &amp; Period Locks
            </h3>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '10px', fontSize: '12px' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: '#f0fdf4', color: '#15803d', padding: '6px 10px', borderRadius: '8px', fontWeight: 700 }}>
                <CheckCircle2 size={14} /> Matched: {data.reconciliation.matchedPaymentsCount} ({fmtINR(data.reconciliation.matchedAmount)})
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: '#fef2f2', color: '#b91c1c', padding: '6px 10px', borderRadius: '8px', fontWeight: 700 }}>
                <AlertTriangle size={14} /> Mismatched: {data.reconciliation.unreconciledCount} ({fmtINR(data.reconciliation.unreconciledAmount)})
              </span>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {(data.periodLocks || []).map((l) => (
                <span key={l.period} style={{ background: '#f1f5f9', color: '#0f172a', padding: '4px 10px', borderRadius: '999px', fontSize: '11.5px', fontWeight: 700 }}>
                  🔒 {l.period} — {l.status}
                </span>
              ))}
            </div>
          </div>

          <div className="sa2-card">
            <h3 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>Department Budgets vs. Actual Spend</h3>
            <div className="sa2-table-wrap">
              <table className="sa2-table">
                <thead>
                  <tr>
                    <th>Department</th>
                    <th>Budget (₹)</th>
                    <th>Actual (₹)</th>
                    <th>Variance (₹)</th>
                    <th>Used %</th>
                  </tr>
                </thead>
                <tbody>
                  {data.departmentBudgets.map((d) => (
                    <tr key={d.department}>
                      <td><strong>{d.department}</strong></td>
                      <td>{fmtINR(d.budget)}</td>
                      <td>{fmtINR(d.actual)}</td>
                      <td style={{ color: d.variance >= 0 ? '#15803d' : '#dc2626', fontWeight: 700 }}>{fmtINR(d.variance)}</td>
                      <td>{d.utilizationPercent}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
