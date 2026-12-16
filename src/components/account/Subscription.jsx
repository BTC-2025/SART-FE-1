import React, { useState } from 'react';

export default function Subscription({ flashSaved, accountType = '', onPayPlan }) {
  const [selectedPlan, setSelectedPlan] = useState('starter');
  const isPrimary = String(accountType).toLowerCase().includes('primary') || String(accountType).toLowerCase().includes('commercial');
  const goPay = (id, name, price) => {
    setSelectedPlan(id);
    if (onPayPlan) onPayPlan({ id, name, price });
    else if (flashSaved) flashSaved(`${name} selected!`);
  };

  if (isPrimary) {
    return (
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
          <span>🏢</span>
          <span>Authorized Dealers, Showroom Owners &amp; Registered Organizations Only — Add Brand-New Vehicles, Bikes, Cars, Buses &amp; Heavy Trucks • GSTIN Required</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Dealer Starter */}
          <div className="rounded-2xl bg-[#11152b] text-white p-6 flex flex-col justify-between border border-slate-800 shadow-lg">
            <div>
              <h3 className="text-lg font-bold">Dealer Starter</h3>
              <p className="text-xs text-slate-300">Showroom Owners &amp; Authorized Dealers</p>
              <div className="mt-4 flex items-baseline justify-between">
                <div>
                  <span className="text-3xl font-extrabold">₹1,499</span>
                  <span className="text-xs text-slate-300 ml-1">/ month</span>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-cyan-500/20 text-cyan-300 text-[11px] font-semibold">
                  Up to 15 Vehicles
                </span>
              </div>
              <p className="mt-4 text-xs text-slate-200">
                <span className="font-semibold">Verification:</span> GSTIN + Dealer License + Trade Certificate
              </p>
              <div className="mt-4 space-y-1.5 text-xs text-slate-300">
                <p className="font-semibold text-white">Key Features</p>
                <p>• Add brand-new vehicles (Bikes, Cars, Buses, Trucks)</p>
                <p>• New vehicle showroom inventory &amp; catalog</p>
                <p>• B2B GST tax invoices with 18% ITC</p>
                <p>• Multi-staff &amp; sales executive access</p>
                <p>• Standard dealer search badge</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => goPay('dealer', 'Dealer Starter', '₹1,499 / month')}
              className="mt-6 w-full py-2.5 rounded-xl text-xs font-semibold border border-slate-700 bg-white/5 text-slate-200 hover:bg-white/10 transition-all cursor-pointer"
            >
              {selectedPlan === 'dealer' ? 'Current Plan' : 'Subscribe Dealer • Click to Pay'}
            </button>
          </div>

          {/* Business Pro */}
          <div className="rounded-2xl bg-gradient-to-b from-[#3b2894] to-[#261869] text-white p-6 flex flex-col justify-between border-2 border-indigo-400 shadow-xl">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold">Business Pro</h3>
                  <p className="text-xs text-indigo-200">Registered Organizations &amp; Fleet Operators</p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-cyan-400 text-slate-950 text-[10px] font-bold">
                  GST Invoice • ITC
                </span>
              </div>
              <div className="mt-4 flex items-baseline justify-between">
                <div>
                  <span className="text-3xl font-extrabold">₹2,999</span>
                  <span className="text-xs text-indigo-200 ml-1">/ month</span>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-blue-500/30 text-blue-200 text-[11px] font-semibold">
                  Up to 50 Vehicles
                </span>
              </div>
              <p className="mt-4 text-xs text-indigo-100">
                <span className="font-semibold">Verification:</span> GSTIN + Organization Reg + Transport Permit
              </p>
              <div className="mt-4 space-y-1.5 text-xs text-indigo-100">
                <p className="font-semibold text-white">Key Features</p>
                <p>• Add up to 50 new &amp; commercial vehicles (All types)</p>
                <p>• Bulk CSV upload for Bikes, Cars, Buses &amp; Trucks</p>
                <p>• Priority B2B marketplace &amp; fleet dispatch</p>
                <p>• 18% GST ITC invoice &amp; automated billing</p>
                <p>• Dedicated account manager</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => goPay('pro', 'Business Pro', '₹2,999 / month')}
              className="mt-6 w-full py-2.5 rounded-xl bg-white text-indigo-900 text-xs font-bold hover:bg-indigo-50 transition-all cursor-pointer"
            >
              {selectedPlan === 'pro' ? 'Current Plan' : 'Subscribe Pro • Click to Pay'}
            </button>
          </div>

          {/* Enterprise Org */}
          <div className="rounded-2xl bg-[#11152b] text-white p-6 flex flex-col justify-between border border-slate-800 shadow-lg">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold">Enterprise Org</h3>
                  <p className="text-xs text-slate-300">Large Dealerships &amp; Transport Corporations</p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-cyan-400 text-slate-950 text-[10px] font-bold">
                  Enterprise ITC
                </span>
              </div>
              <div className="mt-4 flex items-baseline justify-between">
                <div>
                  <span className="text-3xl font-extrabold">₹5,999</span>
                  <span className="text-xs text-slate-300 ml-1">/ month</span>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-cyan-500/20 text-cyan-300 text-[11px] font-semibold">
                  Unlimited Vehicles
                </span>
              </div>
              <p className="mt-4 text-xs text-slate-200">
                <span className="font-semibold">Verification:</span> Corporate GSTIN + CIN / Incorporation Docs
              </p>
              <div className="mt-4 space-y-1.5 text-xs text-slate-300">
                <p className="font-semibold text-white">Key Features</p>
                <p>• Unlimited brand-new &amp; commercial vehicles (All types)</p>
                <p>• Multi-branch showroom &amp; depot management</p>
                <p>• API inventory sync &amp; custom fleet contracts</p>
                <p>• Full B2B GST ITC compliance &amp; audit logs</p>
                <p>• 24/7 priority enterprise SLA hotline</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => goPay('enterprise', 'Enterprise Org', '₹5,999 / month')}
              className="mt-6 w-full py-2.5 rounded-xl bg-white text-indigo-950 text-xs font-bold hover:bg-indigo-50 transition-all cursor-pointer"
            >
              {selectedPlan === 'enterprise' ? 'Current Plan' : 'Subscribe Enterprise • Click to Pay'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
        <span>🌿</span>
        <span>Individual &amp; Secondary Fleet Owners — No GSTIN Required • 100% Tax-Free Manual Activation</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Free / Starter */}
        <div className="rounded-2xl bg-[#11152b] text-white p-6 flex flex-col justify-between border border-slate-800 shadow-lg">
          <div>
            <h3 className="text-lg font-bold">Free / Starter</h3>
            <p className="text-xs text-slate-300">Individual Owners (Secondary Vehicles)</p>
            <div className="mt-4 flex items-baseline justify-between">
              <div>
                <span className="text-3xl font-extrabold">₹0</span>
                <span className="text-xs text-slate-300 ml-1">/ Free Forever</span>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-cyan-500/20 text-cyan-300 text-[11px] font-semibold">
                Up to 2 Vehicles
              </span>
            </div>
            <p className="mt-4 text-xs text-slate-200">
              <span className="font-semibold">Verification:</span> PAN + RC Book (No GST)
            </p>
            <div className="mt-4 space-y-1.5 text-xs text-slate-300">
              <p className="font-semibold text-white">Key Features</p>
              <p>• Add up to 2 vehicles (Bike / Auto / Car)</p>
              <p>• Basic fleet tracking &amp; live status</p>
              <p>• Standard local search listing</p>
              <p>• 24/7 self-service support</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedPlan('starter');
              flashSaved('Free / Starter plan active');
            }}
            className="mt-6 w-full py-2.5 rounded-xl text-xs font-semibold border border-slate-700 bg-white/5 text-slate-200 hover:bg-white/10 transition-all cursor-pointer"
          >
            {selectedPlan === 'starter' ? 'Current Plan' : 'Switch to Starter'}
          </button>
        </div>

        {/* Secondary Plus */}
        <div className="rounded-2xl bg-gradient-to-b from-[#3b2894] to-[#261869] text-white p-6 flex flex-col justify-between border-2 border-indigo-400 shadow-xl">
          <div>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold">Secondary Plus</h3>
                <p className="text-xs text-indigo-200">Small Fleets &amp; Secondary Vehicles</p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-400 text-slate-950 text-[10px] font-bold">
                No GST Required
              </span>
            </div>
            <div className="mt-4 flex items-baseline justify-between">
              <div>
                <span className="text-3xl font-extrabold">₹499</span>
                <span className="text-xs text-indigo-200 ml-1">/ month</span>
                <p className="text-[11px] text-indigo-200">or ₹1,299 / quarterly (Manual pay)</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-blue-500/30 text-blue-200 text-[11px] font-semibold">
                Up to 5 Vehicles
              </span>
            </div>
            <p className="mt-4 text-xs text-indigo-100">
              <span className="font-semibold">Verification:</span> PAN + Masked Aadhaar / DL + RC
            </p>
            <div className="mt-4 space-y-1.5 text-xs text-indigo-100">
              <p className="font-semibold text-white">Key Features</p>
              <p>• Add up to 5 vehicles (Cars, SUVs, LCVs)</p>
              <p>• Priority vehicle listings &amp; search boost</p>
              <p>• Extra driver assignment (up to 5 drivers)</p>
              <p>• Manual pay (UPI / Netbanking / Card)</p>
              <p>• Priority phone support</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => goPay('plus', 'Secondary Plus', '₹499 / month')}
            className="mt-6 w-full py-2.5 rounded-xl bg-white text-indigo-900 text-xs font-bold hover:bg-indigo-50 transition-all cursor-pointer"
          >
            {selectedPlan === 'plus' ? 'Current Plan' : 'Subscribe Now • Click to Pay'}
          </button>
        </div>

        {/* Secondary Max */}
        <div className="rounded-2xl bg-[#11152b] text-white p-6 flex flex-col justify-between border border-slate-800 shadow-lg">
          <div>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold">Secondary Max</h3>
                <p className="text-xs text-slate-300">Growing Individual Fleets (No GST)</p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-400 text-slate-950 text-[10px] font-bold">
                No GST Required
              </span>
            </div>
            <div className="mt-4 flex items-baseline justify-between">
              <div>
                <span className="text-3xl font-extrabold">₹999</span>
                <span className="text-xs text-slate-300 ml-1">/ month</span>
                <p className="text-[11px] text-slate-300">or ₹2,599 / quarterly (Manual pay)</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-cyan-500/20 text-cyan-300 text-[11px] font-semibold">
                Up to 12 Vehicles
              </span>
            </div>
            <p className="mt-4 text-xs text-slate-200">
              <span className="font-semibold">Verification:</span> PAN + Masked Aadhaar / DL + RC + Permit
            </p>
            <div className="mt-4 space-y-1.5 text-xs text-slate-300">
              <p className="font-semibold text-white">Key Features</p>
              <p>• Add up to 12 vehicles (Cars, SUVs, LCVs, Pickups)</p>
              <p>• Top-ranked search placement &amp; Verified badge</p>
              <p>• Multi-driver assignment (up to 12 drivers)</p>
              <p>• Manual pay (UPI / Netbanking / Card)</p>
              <p>• Dedicated WhatsApp &amp; phone support</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => goPay('max', 'Secondary Max', '₹999 / month')}
            className="mt-6 w-full py-2.5 rounded-xl bg-white text-indigo-950 text-xs font-bold hover:bg-indigo-50 transition-all cursor-pointer"
          >
            {selectedPlan === 'max' ? 'Current Plan' : 'Subscribe Max • Click to Pay'}
          </button>
        </div>
      </div>
    </div>
  );
}
