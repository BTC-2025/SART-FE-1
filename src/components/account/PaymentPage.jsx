import React, { useState } from 'react';

export default function PaymentPage({ plan, onBack, flashSaved }) {
  const [method, setMethod] = useState('upi');
  const [upiId, setUpiId] = useState('');
  const [paid, setPaid] = useState(false);

  const planName = plan?.name || 'Business Pro';
  const planPrice = plan?.price || '₹2,999 / month';

  const handlePay = (e) => {
    e.preventDefault();
    setPaid(true);
    if (flashSaved) flashSaved(`Payment successful for ${planName}!`);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
        >
          ← Back to Subscription Plans
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Selected Plan</p>
            <h2 className="text-xl font-bold text-slate-900 mt-0.5">{planName}</h2>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-500">Total Payable</p>
            <p className="text-lg font-extrabold text-indigo-700">{planPrice}</p>
          </div>
        </div>

        {paid ? (
          <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
            <p className="text-base font-bold text-emerald-800">Payment Confirmed!</p>
            <p className="text-xs text-emerald-700">Your {planName} subscription is now active.</p>
          </div>
        ) : (
          <form onSubmit={handlePay} className="space-y-4">
            <div>
              <p className="text-xs font-bold text-slate-700 mb-2">Choose Payment Method</p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'upi', label: 'UPI / QR' },
                  { id: 'card', label: 'Credit / Debit Card' },
                  { id: 'netbanking', label: 'Netbanking' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMethod(m.id)}
                    className={`py-2.5 px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                      method === m.id
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {method === 'upi' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">UPI ID</label>
                <input
                  type="text"
                  required
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="yourname@upi"
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
            )}

            {method === 'card' && (
              <div className="space-y-3">
                <input type="text" required placeholder="Card Number" className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm" />
                <div className="grid grid-cols-2 gap-3">
                  <input type="text" required placeholder="MM / YY" className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm" />
                  <input type="password" required placeholder="CVV" className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm" />
                </div>
              </div>
            )}

            {method === 'netbanking' && (
              <select className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm">
                <option>HDFC Bank</option>
                <option>ICICI Bank</option>
                <option>State Bank of India</option>
                <option>Axis Bank</option>
              </select>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold cursor-pointer"
            >
              Pay {planPrice}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
