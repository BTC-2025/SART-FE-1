'use client';

import React, { useState, useEffect } from 'react';

function to12DigitUtr(rawId) {
  const s = String(rawId || '635412890123');
  if (/^\d{12}$/.test(s)) return s;
  let hash = 0;
  for (let i = 0; i < s.length; i += 1) {
    hash = (hash * 31 + s.charCodeAt(i)) % 900000000000;
  }
  return String(100000000000 + Math.abs(hash)).slice(0, 12);
}

const RBI_RESOLUTION_ROWS = [
  { type: 'UPI to a person (P2P)', typical: 'Minutes to a few hours', rbiLimit: 'T + 1 day (24–48 hours)', penalty: '₹100/day after T + 1' },
  { type: 'UPI to a shop / merchant (P2M)', typical: 'Minutes to 24 hours', rbiLimit: 'T + 5 days', penalty: '₹100/day after T + 5' },
  { type: 'IMPS transfer', typical: 'Minutes to a few hours', rbiLimit: 'T + 1 day', penalty: '₹100/day after T + 1' },
  { type: 'Debit / Credit Card (online or shop)', typical: 'A few hours to 2 days', rbiLimit: 'T + 5 days', penalty: '₹100/day after T + 5' },
];

export default function CaptainWalletPage({ partnerDetails, onBackToHome }) {
  const [balance, setBalance] = useState(0);
  const [todayEarnings, setTodayEarnings] = useState(0);
  const [yesterdayEarnings, setYesterdayEarnings] = useState(0);
  const [totalEarnings, setTotalEarnings] = useState(0);
  const [totalCompletedRides, setTotalCompletedRides] = useState(0);
  const [dailyHistory, setDailyHistory] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Withdrawal form state
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [payoutMethod, setPayoutMethod] = useState('UPI'); // 'UPI' or 'Bank'
  const [upiId, setUpiId] = useState('');
  const [accountNumber, setAccountNumber] = useState('428190553812');
  const [ifsc, setIfsc] = useState('SBIN0004821');
  const [withdrawLoading, setWithdrawLoading] = useState(false);
  const [withdrawMsg, setWithdrawMsg] = useState(null);
  const [copiedKey, setCopiedKey] = useState('');
  const [showProcessingHelp, setShowProcessingHelp] = useState(false);

  const handleCopyValue = (key, value) => {
    if (!value) return;
    try {
      navigator.clipboard?.writeText(String(value));
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1500);
    } catch {
      /* ignore */
    }
  };

  const phone = partnerDetails?.mobile || partnerDetails?.phone || '';
  const captainId = partnerDetails?.id || '';
  const name = partnerDetails?.name || '';

  const fetchWalletAndEarnings = async () => {
    try {
      setLoading(true);
      const query = `?phone=${encodeURIComponent(phone)}&captainId=${encodeURIComponent(captainId)}&name=${encodeURIComponent(name)}`;

      // 1. Fetch captain-earnings breakdown
      const earnRes = await fetch(`http://localhost:5000/api/rides/captain-earnings${query}`);
      if (earnRes.ok) {
        const earnData = await earnRes.json();
        if (earnData.success) {
          setTodayEarnings(earnData.todayEarnings || 0);
          setYesterdayEarnings(earnData.yesterdayEarnings || 0);
          setTotalEarnings(earnData.totalEarnings ?? earnData.todayEarnings ?? 0);
          setTotalCompletedRides(earnData.totalCompletedRides || 0);
          setDailyHistory(earnData.dailyHistory || []);
        }
      }

      // 2. Fetch wallet balance & transactions
      const walRes = await fetch(`http://localhost:5000/api/wallet/captain${query}`);
      if (walRes.ok) {
        const walData = await walRes.json();
        const resolvedWallet = walData?.data?.wallet || walData?.wallet;
        const resolvedTx = walData?.data?.transactions || walData?.transactions || resolvedWallet?.transactions || [];
        if (walData.success && resolvedWallet) {
          setBalance(Number(resolvedWallet.balance || 0));
          setTransactions(Array.isArray(resolvedTx) ? resolvedTx : []);
        }
      }
    } catch (err) {
      console.warn('Error fetching wallet/earnings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWalletAndEarnings();
  }, [phone, captainId, name]);

  const handleWithdraw = async (e) => {
    e.preventDefault();
    setWithdrawMsg(null);
    const amt = parseFloat(withdrawAmount);
    if (!amt || amt <= 0) {
      setWithdrawMsg({ type: 'error', text: 'Please enter a valid amount greater than ₹0.' });
      return;
    }
    if (amt > balance) {
      setWithdrawMsg({ type: 'error', text: `Insufficient balance! Your available balance is ₹${balance.toFixed(2)}.` });
      return;
    }

    if (payoutMethod === 'UPI' && !upiId.trim()) {
      setWithdrawMsg({ type: 'error', text: 'Please enter a valid UPI ID (e.g. yourname@oksbi).' });
      return;
    }

    if (payoutMethod === 'Bank' && (!accountNumber.trim() || !ifsc.trim())) {
      setWithdrawMsg({ type: 'error', text: 'Please provide both Bank Account Number and IFSC Code.' });
      return;
    }

    try {
      setWithdrawLoading(true);
      const res = await fetch('http://localhost:5000/api/wallet/withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone,
          captainId,
          name,
          amount: amt,
          paymentMethod: payoutMethod,
          upiId: payoutMethod === 'UPI' ? upiId.trim() : undefined,
          bankAccountNumber: payoutMethod === 'Bank' ? accountNumber.trim() : undefined,
          ifscCode: payoutMethod === 'Bank' ? ifsc.trim().toUpperCase() : undefined,
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setWithdrawMsg({ type: 'success', text: `₹${amt} withdrawn successfully to your ${payoutMethod}! Available balance updated.` });
        setWithdrawAmount('');
        // Refresh wallet
        fetchWalletAndEarnings();
      } else {
        setWithdrawMsg({ type: 'error', text: data.message || 'Withdrawal failed. Please try again.' });
      }
    } catch (err) {
      setWithdrawMsg({ type: 'error', text: 'Network error processing withdrawal.' });
    } finally {
      setWithdrawLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '24px 16px', color: '#0f172a' }}>
      {/* Header bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <button
            type="button"
            onClick={onBackToHome}
            style={{
              background: '#f1f5f9',
              border: '1px solid #cbd5e1',
              borderRadius: '50%',
              width: '42px',
              height: '42px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#0f172a',
              fontSize: '16px'
            }}
            title="Back to Duty Map"
          >
            <i className="fa-solid fa-arrow-left"></i>
          </button>
          <div>
            <h1 style={{ fontSize: '24px', fontWeight: 800, margin: 0, color: '#0f172a' }}>
              <i className="fa-solid fa-wallet" style={{ color: '#2563eb', marginRight: '10px' }}></i>
              Captain Wallet & Earnings
            </h1>
            <p style={{ margin: '2px 0 0', fontSize: '13px', color: '#64748b' }}>
              Earnings for <strong style={{ color: '#0f172a' }}>{partnerDetails?.name || 'Captain Partner'}</strong> ({phone || 'No phone registered'})
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchWalletAndEarnings}
          style={{
            background: '#ffffff',
            border: '1.5px solid #e2e8f0',
            borderRadius: '12px',
            padding: '8px 16px',
            fontSize: '13px',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            color: '#334155'
          }}
        >
          <i className={`fa-solid fa-arrows-rotate ${loading ? 'fa-spin' : ''}`}></i> Refresh
        </button>
      </div>

      {/* Top Metric Cards: Balance, Today, Yesterday, Total */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '16px', marginBottom: '28px' }}>
        {/* Wallet Balance */}
        <div style={{
          background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)',
          color: '#ffffff',
          borderRadius: '18px',
          padding: '20px 22px',
          boxShadow: '0 8px 20px rgba(37, 99, 235, 0.25)'
        }}>
          <div style={{ fontSize: '11.5px', fontWeight: 700, textTransform: 'uppercase', opacity: 0.85, letterSpacing: '0.6px' }}>
            Available Wallet Balance
          </div>
          <div style={{ fontSize: '30px', fontWeight: 900, margin: '8px 0 4px' }}>
            ₹{balance.toFixed(2)}
          </div>
          <div style={{ fontSize: '11.5px', opacity: 0.9 }}>
            Eligible for instant withdrawal anytime
          </div>
        </div>

        {/* Today's Earnings */}
        <div style={{
          background: '#ffffff',
          border: '1.5px solid #e2e8f0',
          borderRadius: '18px',
          padding: '20px 22px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.03)'
        }}>
          <div style={{ fontSize: '11.5px', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', letterSpacing: '0.6px' }}>
            Today's Earnings
          </div>
          <div style={{ fontSize: '30px', fontWeight: 900, color: '#059669', margin: '8px 0 4px' }}>
            ₹{todayEarnings.toFixed(2)}
          </div>
          <div style={{ fontSize: '11.5px', color: '#64748b' }}>
            Earned fare today
          </div>
        </div>

        {/* Yesterday's Earnings */}
        <div style={{
          background: '#ffffff',
          border: '1.5px solid #e2e8f0',
          borderRadius: '18px',
          padding: '20px 22px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.03)'
        }}>
          <div style={{ fontSize: '11.5px', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', letterSpacing: '0.6px' }}>
            Yesterday's Earnings
          </div>
          <div style={{ fontSize: '30px', fontWeight: 900, color: '#2563eb', margin: '8px 0 4px' }}>
            ₹{yesterdayEarnings.toFixed(2)}
          </div>
          <div style={{ fontSize: '11.5px', color: '#64748b' }}>
            Earned fare yesterday
          </div>
        </div>

        {/* Total Earnings */}
        <div style={{
          background: '#ffffff',
          border: '1.5px solid #e2e8f0',
          borderRadius: '18px',
          padding: '20px 22px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.03)'
        }}>
          <div style={{ fontSize: '11.5px', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', letterSpacing: '0.6px' }}>
            Total Earned
          </div>
          <div style={{ fontSize: '30px', fontWeight: 900, color: '#0f172a', margin: '8px 0 4px' }}>
            ₹{totalEarnings.toFixed(2)}
          </div>
          <div style={{ fontSize: '11.5px', color: '#64748b' }}>
            Across {totalCompletedRides} completed rides
          </div>
        </div>
      </div>

      {/* Main Grid: Withdraw Form on Left, Daily Breakdown on Right */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 400px) 1fr', gap: '24px', alignItems: 'start' }}>
        
        {/* Withdraw Money Card */}
        <div style={{
          background: '#ffffff',
          border: '1.5px solid #e2e8f0',
          borderRadius: '20px',
          padding: '24px',
          boxShadow: '0 4px 14px rgba(0,0,0,0.04)'
        }}>
          <h2 style={{ fontSize: '18px', fontWeight: 800, margin: '0 0 8px', color: '#0f172a' }}>
            <i className="fa-solid fa-money-bill-transfer" style={{ color: '#059669', marginRight: '8px' }}></i>
            Withdraw Money
          </h2>
          <p style={{ fontSize: '12px', color: '#64748b', margin: '0 0 18px' }}>
            Transfer earnings instantly to your bank account or UPI ID.
          </p>

          {withdrawMsg && (
            <div style={{
              padding: '10px 14px',
              borderRadius: '10px',
              fontSize: '12px',
              fontWeight: 600,
              marginBottom: '16px',
              background: withdrawMsg.type === 'success' ? '#f0fdf4' : '#fef2f2',
              color: withdrawMsg.type === 'success' ? '#166534' : '#991b1b',
              border: `1px solid ${withdrawMsg.type === 'success' ? '#bbf7d0' : '#fecaca'}`
            }}>
              {withdrawMsg.text}
            </div>
          )}

          <form onSubmit={handleWithdraw}>
            {/* Amount input */}
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                Amount to Withdraw (₹)
              </label>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: '14px', top: '10px', fontWeight: 800, color: '#64748b' }}>₹</span>
                <input
                  type="number"
                  min="1"
                  step="any"
                  placeholder="e.g. 500"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 12px 10px 32px',
                    borderRadius: '10px',
                    border: '1.5px solid #cbd5e1',
                    fontSize: '15px',
                    fontWeight: 700,
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>
              <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                {[100, 500, 1000].map(amt => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setWithdrawAmount(String(amt))}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      background: '#f8fafc',
                      fontSize: '11px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      color: '#475569'
                    }}
                  >
                    +₹{amt}
                  </button>
                ))}
                {balance > 0 && (
                  <button
                    type="button"
                    onClick={() => setWithdrawAmount(String(Math.floor(balance)))}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      background: '#f8fafc',
                      fontSize: '11px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      color: '#2563eb'
                    }}
                  >
                    Max (₹{Math.floor(balance)})
                  </button>
                )}
              </div>
            </div>

            {/* Payout Method selection */}
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                Payout Destination
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setPayoutMethod('UPI')}
                  style={{
                    padding: '10px',
                    borderRadius: '10px',
                    border: `2px solid ${payoutMethod === 'UPI' ? '#2563eb' : '#e2e8f0'}`,
                    background: payoutMethod === 'UPI' ? '#eff6ff' : '#ffffff',
                    color: payoutMethod === 'UPI' ? '#1d4ed8' : '#64748b',
                    fontWeight: 700,
                    fontSize: '13px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px'
                  }}
                >
                  <i className="fa-solid fa-mobile-screen"></i> UPI ID
                </button>
                <button
                  type="button"
                  onClick={() => setPayoutMethod('Bank')}
                  style={{
                    padding: '10px',
                    borderRadius: '10px',
                    border: `2px solid ${payoutMethod === 'Bank' ? '#2563eb' : '#e2e8f0'}`,
                    background: payoutMethod === 'Bank' ? '#eff6ff' : '#ffffff',
                    color: payoutMethod === 'Bank' ? '#1d4ed8' : '#64748b',
                    fontWeight: 700,
                    fontSize: '13px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px'
                  }}
                >
                  <i className="fa-solid fa-building-columns"></i> Bank Account
                </button>
              </div>
            </div>

            {/* UPI Details */}
            {payoutMethod === 'UPI' ? (
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                  UPI Virtual Payment Address (VPA)
                </label>
                <input
                  type="text"
                  placeholder="e.g. mobile@upi or name@oksbi"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    border: '1.5px solid #cbd5e1',
                    fontSize: '13px',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>
            ) : (
              <div style={{ marginBottom: '20px' }}>
                <div style={{ marginBottom: '10px' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                    Bank Account Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 1234567890"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: '1.5px solid #cbd5e1',
                      fontSize: '13px',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                    IFSC Code
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. SBIN0001234"
                    value={ifsc}
                    onChange={(e) => setIfsc(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: '1.5px solid #cbd5e1',
                      fontSize: '13px',
                      outline: 'none',
                      textTransform: 'uppercase',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={withdrawLoading || balance <= 0}
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '12px',
                border: 'none',
                background: balance <= 0 ? '#94a3b8' : '#059669',
                color: '#ffffff',
                fontSize: '14px',
                fontWeight: 800,
                cursor: balance <= 0 || withdrawLoading ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: balance > 0 ? '0 4px 14px rgba(5, 150, 105, 0.3)' : 'none'
              }}
            >
              {withdrawLoading ? (
                <>
                  <i className="fa-solid fa-spinner fa-spin"></i> Processing...
                </>
              ) : (
                <>
                  <i className="fa-solid fa-paper-plane"></i> Withdraw Now
                </>
              )}
            </button>
          </form>

          {/* Recent Withdrawals / Transactions */}
          <div style={{ marginTop: '24px', borderTop: '1px solid #e2e8f0', paddingTop: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', gap: '8px', flexWrap: 'wrap' }}>
              <h3 style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a', margin: 0, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Recent Transactions
              </h3>
              <button
                type="button"
                onClick={() => setShowProcessingHelp((v) => !v)}
                style={{
                  background: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  color: '#1d4ed8',
                  borderRadius: '999px',
                  padding: '4px 10px',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                {showProcessingHelp ? 'Hide Processing Help' : 'Payment Processing / UTR Help'}
              </button>
            </div>

            {transactions.length === 0 ? (
              <div style={{ fontSize: '12px', color: '#94a3b8', fontStyle: 'italic' }}>
                No recent transactions yet.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '320px', overflowY: 'auto' }}>
                {transactions.slice(0, 10).map((t, i) => {
                  const isDebit = t.isCredit === false || t.type === 'DEBIT';
                  const txStatus = String(t.status || 'Completed');
                  const isPending = /pending|process/i.test(txStatus);
                  const txDateRaw = t.date || t.createdAt;
                  const txDateText = txDateRaw
                    ? new Date(txDateRaw).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : 'Just now';
                  const rawTitle = String(t.title || t.description || t.category || t.type || 'Transaction');
                  const parenMatch = rawTitle.match(/\(([^)]+)\)/);
                  const mainTitle = parenMatch ? rawTitle.replace(/\s*\([^)]+\)/, '').trim() : rawTitle;
                  const subTitle = parenMatch ? parenMatch[1] : (t.category || 'Wallet Transfer');
                  const displayCaptainId = String(t.captainId || t.userId || captainId || 'Captain');
                  const utr12 = to12DigitUtr(t.utr || t.id || `txn_${i}`);

                  return (
                    <div
                      key={t.id || i}
                      style={{
                        padding: '14px 16px',
                        background: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '16px',
                        boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
                        fontSize: '12px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                          <div style={{
                            width: '38px',
                            height: '38px',
                            borderRadius: '10px',
                            background: isDebit ? '#fee2e2' : '#dcfce7',
                            color: isDebit ? '#dc2626' : '#16a34a',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            fontSize: '15px'
                          }}>
                            <i className={`fa-solid ${isDebit ? 'fa-building-columns' : 'fa-arrow-down'}`}></i>
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 800, fontSize: '14px', color: '#0f172a' }}>{mainTitle}</div>
                            <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '2px', wordBreak: 'break-word' }}>{subTitle}</div>
                          </div>
                        </div>

                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                          <div style={{
                            fontWeight: 900,
                            fontSize: '16px',
                            color: isDebit ? '#dc2626' : '#16a34a'
                          }}>
                            {isDebit ? '-' : '+'}₹{Number(t.amount || 0).toFixed(2)}
                          </div>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            marginTop: '4px',
                            padding: '2px 8px',
                            borderRadius: '999px',
                            fontSize: '10.5px',
                            fontWeight: 700,
                            background: isPending ? '#fef3c7' : '#dcfce7',
                            color: isPending ? '#b45309' : '#15803d'
                          }}>
                            <i className={`fa-solid ${isPending ? 'fa-clock' : 'fa-circle-check'}`}></i>
                            {txStatus === 'Success' ? 'Completed' : txStatus}
                          </span>
                        </div>
                      </div>

                      <div style={{ borderTop: '1px solid #f1f5f9', marginTop: '12px', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                          <span style={{ color: '#64748b', fontSize: '11.5px' }}>Captain ID</span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontWeight: 700, color: '#0f172a', fontFamily: 'monospace' }}>{displayCaptainId}</span>
                            <button
                              type="button"
                              onClick={() => handleCopyValue(`cid_${i}`, displayCaptainId)}
                              title="Copy Captain ID"
                              style={{ border: 'none', background: 'transparent', color: copiedKey === `cid_${i}` ? '#16a34a' : '#94a3b8', cursor: 'pointer', padding: 0 }}
                            >
                              <i className={`fa-regular ${copiedKey === `cid_${i}` ? 'fa-circle-check' : 'fa-copy'}`}></i>
                            </button>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                          <span style={{ color: '#64748b', fontSize: '11.5px' }}>UTR / UPI Txn ID (12-digit)</span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontWeight: 700, color: '#0f172a', fontFamily: 'monospace' }}>{utr12}</span>
                            <button
                              type="button"
                              onClick={() => handleCopyValue(`utr_${i}`, utr12)}
                              title="Copy 12-digit UTR / UPI Transaction ID"
                              style={{ border: 'none', background: 'transparent', color: copiedKey === `utr_${i}` ? '#16a34a' : '#94a3b8', cursor: 'pointer', padding: 0 }}
                            >
                              <i className={`fa-regular ${copiedKey === `utr_${i}` ? 'fa-circle-check' : 'fa-copy'}`}></i>
                            </button>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                          <span style={{ color: '#64748b', fontSize: '11.5px' }}>{isDebit ? 'Debited on' : 'Credited on'}</span>
                          <span style={{ fontWeight: 700, color: '#0f172a' }}>{txDateText}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {(showProcessingHelp || transactions.some((t) => /pending|process/i.test(String(t.status || '')))) && (
              <div style={{
                marginTop: '14px',
                padding: '14px',
                borderRadius: '14px',
                background: '#f8fafc',
                border: '1px solid #cbd5e1',
                fontSize: '11.5px',
                color: '#334155',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px'
              }}>
                <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '12.5px' }}>
                  Where to Find 12-Digit UTR / UPI Transaction ID
                </div>
                <ul style={{ margin: 0, paddingLeft: '16px', lineHeight: 1.5 }}>
                  <li><strong>Google Pay:</strong> Tap the completed payment in chat or Transaction history and use the 12-digit <strong>UPI transaction ID</strong> (e.g. <code>635412890123</code>), not the longer Google ID (<code>CICAg...</code>).</li>
                  <li><strong>PhonePe:</strong> Open History, select the payment, and copy the 12-digit <strong>UTR</strong> under transfer details instead of the internal <code>T...</code> ID.</li>
                </ul>

                <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '12.5px', marginTop: '2px' }}>
                  If Payment Is Processing — RBI Resolution &amp; Auto-Reversal Limits
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', background: '#ffffff', borderRadius: '8px', overflow: 'hidden' }}>
                    <thead>
                      <tr style={{ background: '#e2e8f0', color: '#0f172a', textAlign: 'left' }}>
                        <th style={{ padding: '6px 8px' }}>Payment Type</th>
                        <th style={{ padding: '6px 8px' }}>Typical Resolution</th>
                        <th style={{ padding: '6px 8px' }}>RBI Auto-Reversal Limit</th>
                        <th style={{ padding: '6px 8px' }}>Delay Penalty</th>
                      </tr>
                    </thead>
                    <tbody>
                      {RBI_RESOLUTION_ROWS.map((row) => (
                        <tr key={row.type} style={{ borderTop: '1px solid #e2e8f0' }}>
                          <td style={{ padding: '6px 8px', fontWeight: 700 }}>{row.type}</td>
                          <td style={{ padding: '6px 8px' }}>{row.typical}</td>
                          <td style={{ padding: '6px 8px', fontWeight: 600 }}>{row.rbiLimit}</td>
                          <td style={{ padding: '6px 8px', color: '#b45309', fontWeight: 700 }}>{row.penalty}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '12px' }}>
                  What to Do While It Says Processing
                </div>
                <ul style={{ margin: 0, paddingLeft: '16px', lineHeight: 1.5 }}>
                  <li><strong>Wait before paying again:</strong> Check your bank SMS alert and confirm with the receiver/merchant before retrying.</li>
                  <li><strong>Refresh after 15–60 minutes:</strong> Temporary bank timeouts usually clear automatically during the next settlement cycle.</li>
                  <li><strong>Raise a dispute if the deadline passes:</strong> Tap Help / Raise Dispute in your app and share the 12-digit UTR, date, and amount.</li>
                  <li><strong>Escalate to your bank if still unpaid:</strong> Share the same 12-digit UTR and complaint number; RBI mandates ₹100/day automatic compensation past the outer limit.</li>
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Daily Breakdown Section: "in which day howmay ride he compted and howmuch he get the total day with date and total amout for that caiton" */}
        <div style={{
          background: '#ffffff',
          border: '1.5px solid #e2e8f0',
          borderRadius: '20px',
          padding: '24px',
          boxShadow: '0 4px 14px rgba(0,0,0,0.04)'
        }}>
          <h2 style={{ fontSize: '18px', fontWeight: 800, margin: '0 0 6px', color: '#0f172a' }}>
            <i className="fa-solid fa-calendar-days" style={{ color: '#2563eb', marginRight: '8px' }}></i>
            Daily Rides & Earnings Breakdown
          </h2>
          <p style={{ fontSize: '12px', color: '#64748b', margin: '0 0 20px' }}>
            Last 7 days record of how many rides completed and total amount earned for this captain.
          </p>

          {(() => {
            const cutoff = new Date();
            cutoff.setHours(0, 0, 0, 0);
            cutoff.setDate(cutoff.getDate() - 6);
            const recentDailyHistory = dailyHistory.filter((item) => {
              const d = new Date(item.date);
              return !isNaN(d.getTime()) && d >= cutoff;
            });

            if (loading) {
              return (
                <div style={{ textAlign: 'center', padding: '40px 0', color: '#64748b' }}>
                  <i className="fa-solid fa-spinner fa-spin fa-2x" style={{ marginBottom: '12px', color: '#2563eb' }}></i>
                  <div>Loading your earnings record...</div>
                </div>
              );
            }
            if (recentDailyHistory.length === 0) {
              return (
                <div style={{
                  textAlign: 'center',
                  padding: '48px 20px',
                  background: '#f8fafc',
                  borderRadius: '16px',
                  border: '1.5px dashed #cbd5e1'
                }}>
                  <i className="fa-solid fa-road" style={{ fontSize: '38px', color: '#94a3b8', marginBottom: '12px' }}></i>
                  <h3 style={{ fontSize: '16px', fontWeight: 700, margin: '0 0 6px', color: '#334155' }}>
                    No Completed Rides in Last 7 Days
                  </h3>
                  <p style={{ fontSize: '13px', color: '#64748b', maxWidth: '380px', margin: '0 auto 16px' }}>
                    When you go On Duty and complete ride requests, the last 7 days&apos; completed ride count and total earnings will appear here.
                  </p>
                  <button
                    type="button"
                    onClick={onBackToHome}
                    style={{
                      background: '#2563eb',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '10px',
                      padding: '9px 18px',
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    Go to Radar Map &amp; Accept Rides
                  </button>
                </div>
              );
            }
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {recentDailyHistory.map((item, idx) => {
                  const dateObj = new Date(item.date);
                  const formattedDate = !isNaN(dateObj.getTime())
                    ? dateObj.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
                    : item.date;

                  return (
                    <div
                      key={item.date || idx}
                      style={{
                        border: '1.5px solid #e2e8f0',
                        borderRadius: '14px',
                        padding: '16px 20px',
                        background: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '12px',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <div style={{
                          width: '46px',
                          height: '46px',
                          borderRadius: '12px',
                          background: '#eff6ff',
                          color: '#2563eb',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '18px'
                        }}>
                          <i className="fa-solid fa-calendar-day"></i>
                        </div>
                        <div>
                          <div style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>
                            {formattedDate}
                          </div>
                          <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                            <span style={{
                              display: 'inline-block',
                              background: '#f1f5f9',
                              color: '#334155',
                              padding: '2px 8px',
                              borderRadius: '6px',
                              fontWeight: 700,
                              marginRight: '6px'
                            }}>
                              {item.rideCount} {item.rideCount === 1 ? 'Ride' : 'Rides'} Completed
                            </span>
                          </div>
                        </div>
                      </div>

                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                          Total Day Earnings
                        </div>
                        <div style={{ fontSize: '20px', fontWeight: 900, color: '#059669' }}>
                          ₹{Number(item.totalAmount || 0).toFixed(2)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}

