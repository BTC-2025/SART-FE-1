'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  Car,
  X,
  Info,
} from 'lucide-react';
import { getAuthHeaders, getCurrentUserId } from '@/lib/currentUser';
import FastTagStickerCard, { FastTagOrderView } from '@/components/fastag/FastTagStickerCard';
import Navbar from '@/components/Navbar';
import SubNavbar from '@/components/SubNavbar';
import Footer from '@/components/Footer';

interface FastTagClassInfo {
  code: '04' | '05' | '06' | '07' | '12' | '15' | '16';
  label: string;
  vehicles: string;
  tagColorName: string;
  tagColorHex: string;
  typicalUse: string;
}

interface FastTagPlanInfo {
  id: string;
  planName: string;
  fastagClass: '04' | '05' | '06' | '07' | '12' | '15' | '16';
  passType: string;
  price: number;
  tagFee: number;
  validityLabel: string;
  description: string;
  isActive: boolean;
}

const FASTAG_BANKS = [
  'NHAI / IHMCL FASTag',
  'ICICI Bank FASTag',
  'HDFC Bank FASTag',
  'SBI FASTag',
  'Axis Bank FASTag',
  'Airtel Payments Bank FASTag',
];

const VEHICLE_TYPES = [
  'Car / Jeep / Van',
  'Tata Ace / Mini LCV',
  'LCV / Mini Bus',
  'Bus (2-Axle)',
  'Bus (3-Axle)',
  'Truck (2-Axle)',
  'Truck (3-Axle)',
  'Truck (4-6 Axle) / Tractor-Trailer',
  'Truck (7+ Axle)',
  'Earth-Moving / Heavy Machinery',
];

export default function FastTagPage() {
  const [classes, setClasses] = useState<FastTagClassInfo[]>([]);
  const [plans, setPlans] = useState<FastTagPlanInfo[]>([]);
  const [dataSource, setDataSource] = useState<'MANUAL' | 'GOV_API'>('MANUAL');
  const [myTags, setMyTags] = useState<FastTagOrderView[]>([]);

  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [userName, setUserName] = useState('');
  const [mobile, setMobile] = useState('');
  const [vehicleType, setVehicleType] = useState(VEHICLE_TYPES[0]);
  const [vehicleBrand, setVehicleBrand] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [rcNumber, setRcNumber] = useState('');
  const [plateNumber, setPlateNumber] = useState('');
  const [bank, setBank] = useState(FASTAG_BANKS[0]);

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Card' | 'NetBanking' | 'Wallet'>('UPI');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [userId, setUserId] = useState('guest-user');

  useEffect(() => {
    setUserId(getCurrentUserId());
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const stored = localStorage.getItem('sart_user_session');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed?.name) setUserName(String(parsed.name));
        if (parsed?.phone || parsed?.mobile) setMobile(String(parsed.phone || parsed.mobile));
      }
    } catch {
      /* ignore */
    }
  }, []);

  const loadData = useCallback(async () => {
    try {
      const [planRes, orderRes] = await Promise.all([
        fetch('/api/fastag/plans', { cache: 'no-store' }),
        fetch(`/api/fastag/orders${userId && userId !== 'guest-user' ? `?userId=${encodeURIComponent(userId)}` : ''}`, {
          headers: {
            ...getAuthHeaders(),
            ...(userId && userId !== 'guest-user' ? { 'x-user-id': userId } : {}),
          },
          cache: 'no-store',
        }),
      ]);
      const [planData, orderData] = await Promise.all([planRes.json(), orderRes.json()]);
      if (planData.success) {
        setClasses(Array.isArray(planData.classes) ? planData.classes : []);
        const activePlans = (Array.isArray(planData.plans) ? planData.plans : []).filter(
          (p: FastTagPlanInfo) => p.isActive
        );
        setPlans(activePlans);
        setDataSource(planData.dataSource || 'MANUAL');
        if (activePlans.length > 0 && !selectedPlanId) {
          setSelectedPlanId(activePlans[0].id);
        }
      }
      if (orderData.success) {
        setMyTags(Array.isArray(orderData.orders) ? orderData.orders : []);
      }
    } catch {
      /* ignore */
    }
  }, [userId, selectedPlanId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectedPlan = plans.find((p) => p.id === selectedPlanId) || plans[0] || null;
  const totalPayable = selectedPlan ? selectedPlan.price + selectedPlan.tagFee : 500;

  const handleOpenPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setMessage('');
    if (!userId || userId === 'guest-user') {
      setErrorMsg('Please log in first to apply for or recharge a FASTag.');
      return;
    }
    if (!userName.trim() || !/^[6-9]\d{9}$/.test(mobile.trim())) {
      setErrorMsg('Please enter your Name and valid 10-digit Mobile Number.');
      return;
    }
    if (!vehicleBrand.trim() || !vehicleModel.trim() || !rcNumber.trim() || !plateNumber.trim()) {
      setErrorMsg('Please enter Vehicle Brand, Model, RC Number, and Number Plate.');
      return;
    }
    setShowPaymentModal(true);
  };

  const handleConfirmPayment = async () => {
    if (!selectedPlan) return;
    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/fastag/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
          'x-user-id': userId,
        },
        body: JSON.stringify({
          userId,
          userName,
          mobile,
          planId: selectedPlan.id,
          planName: selectedPlan.planName,
          fastagClass: selectedPlan.fastagClass,
          vehicleType,
          vehicleBrand,
          vehicleModel,
          rcNumber,
          plateNumber,
          bank,
          amountPaid: totalPayable,
          paymentMethod,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.order) {
        setMyTags((prev) => [data.order, ...prev]);
        setShowPaymentModal(false);
        setMessage(`FASTag Issued! Tag ID: ${data.order.fastagId} • Visible here & in My Passes.`);
      } else {
        setErrorMsg(data.message || 'Payment failed.');
      }
    } catch {
      setErrorMsg('Network error during FASTag payment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="web-app-layout">
      <Navbar />
      <SubNavbar />
      <div className="web-main-content bg-slate-50 text-slate-900">
        <header className="bg-[#2A1373] text-white shadow-md">
        <div className="max-w-5xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/home"
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white"
              title="Back to Home"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight">
                TollGate &amp; Fast Track (FASTag)
              </h1>
              <p className="text-xs text-indigo-200">
                NHAI / MoRTH FASTag Issuance, Annual Pass &amp; Recharge • {dataSource}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-bold flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              NETC Verified
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 mt-6 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Vehicle & User Details Form */}
          <form
            onSubmit={handleOpenPayment}
            className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4"
          >
            <div className="text-sm font-extrabold text-[#2A1373] flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#FF5201]" />
              Apply / Buy FASTag Pass &amp; Tag
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Select FASTag Plan / Class (Admin Configured)
              </label>
              <select
                value={selectedPlanId}
                onChange={(e) => setSelectedPlanId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-slate-50"
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    [Class {p.fastagClass}] {p.planName} — ₹{p.price + p.tagFee}
                  </option>
                ))}
              </select>
              {selectedPlan && (
                <p className="text-[11px] text-slate-500 mt-1">
                  {selectedPlan.validityLabel} • {selectedPlan.description}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Full Name *</label>
                <input
                  type="text"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  placeholder="Enter owner name"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Mobile Number *</label>
                <input
                  type="tel"
                  maxLength={10}
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                  placeholder="10-digit mobile"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Vehicle Type *</label>
                <select
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-slate-50"
                >
                  {VEHICLE_TYPES.map((vt) => (
                    <option key={vt} value={vt}>
                      {vt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Issuing Bank *</label>
                <select
                  value={bank}
                  onChange={(e) => setBank(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-slate-50"
                >
                  {FASTAG_BANKS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Vehicle Brand *</label>
                <input
                  type="text"
                  value={vehicleBrand}
                  onChange={(e) => setVehicleBrand(e.target.value)}
                  placeholder="e.g. Tata, Maruti, Ashok Leyland"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Vehicle Model *</label>
                <input
                  type="text"
                  value={vehicleModel}
                  onChange={(e) => setVehicleModel(e.target.value)}
                  placeholder="e.g. Nexon, Swift, 1618"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">RC Number *</label>
                <input
                  type="text"
                  value={rcNumber}
                  onChange={(e) => setRcNumber(e.target.value.toUpperCase())}
                  placeholder="e.g. RC-TN10-2025-9912"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm uppercase font-semibold"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Number Plate *</label>
                <div className="relative">
                  <Car className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={plateNumber}
                    onChange={(e) => setPlateNumber(e.target.value.toUpperCase())}
                    placeholder="TN10AB1234"
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm uppercase font-bold"
                    required
                  />
                </div>
              </div>
            </div>

            {errorMsg && (
              <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                {errorMsg}
              </div>
            )}
            {message && (
              <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{message}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#FF5201] hover:bg-[#e24900] text-white text-sm font-extrabold cursor-pointer transition shadow-sm"
            >
              Proceed to Payment • ₹{totalPayable}
            </button>
          </form>

          {/* Right: User's Issued FASTags (Isolated to this userId) */}
          <div className="lg:col-span-6 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-slate-900">
                  My Issued FASTags ({myTags.length})
                </h2>
                <span className="text-[11px] text-slate-500 font-semibold">
                  User ID: {userId === 'guest-user' ? 'Guest' : userId}
                </span>
              </div>

              {myTags.length === 0 ? (
                <div className="text-xs text-slate-500 py-10 text-center border border-dashed border-slate-200 rounded-xl">
                  No FASTags issued yet under your account. Complete the form &amp; payment to generate your unique QR + Barcode FASTag.
                </div>
              ) : (
                <div className="space-y-4">
                  {myTags.map((tag) => (
                    <FastTagStickerCard key={tag.id} order={tag} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 2026 FASTag Vehicle Classes & Tag Colours Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3 overflow-x-auto">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[#2A1373]">
            <Info className="w-4 h-4 text-[#FF5201]" />
            2026 FASTag Vehicle Classes, Tag Colours &amp; NHAI Rules
          </div>
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3">FASTag Class</th>
                <th className="py-2 pr-3">Vehicle Types Covered</th>
                <th className="py-2 pr-3">Tag Colour</th>
                <th className="py-2 pr-3">Typical Use</th>
              </tr>
            </thead>
            <tbody>
              {classes.map((c) => (
                <tr key={c.code} className="border-b border-slate-100">
                  <td className="py-2 pr-3 font-extrabold text-slate-900">{c.label}</td>
                  <td className="py-2 pr-3">{c.vehicles}</td>
                  <td className="py-2 pr-3">
                    <span
                      className="px-2 py-0.5 rounded-full text-white font-bold text-[11px]"
                      style={{ backgroundColor: c.tagColorHex }}
                    >
                      {c.tagColorName}
                    </span>
                  </td>
                  <td className="py-2 pr-3 text-slate-600">{c.typicalUse}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 text-[11px] text-slate-600">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <strong className="text-slate-900 block mb-0.5">No Valid FASTag (2026 Rule)</strong>
              Cash = 2× normal toll. UPI / approved digital payment = 1.25× normal toll.
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <strong className="text-slate-900 block mb-0.5">₹3,000 Annual Pass (Class 4)</strong>
              Private Cars, Jeeps &amp; Vans only (200 toll crossings or 1 year). Commercial vehicles pay per trip.
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <strong className="text-slate-900 block mb-0.5">Documents &amp; Fleet KYC</strong>
              RC mandatory; PAN/Aadhaar/DL KYC + axle &amp; windshield photo for Trucks/Buses (Full-KYC limit ₹1,00,000).
            </div>
          </div>
        </div>
      </main>

      {/* Train-style Payment Modal */}
      {showPaymentModal && selectedPlan && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setShowPaymentModal(false)}
              className="absolute right-3 top-3 w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div>
              <div className="text-base font-extrabold text-[#2A1373]">
                FASTag Payment Checkout
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {plateNumber} • {vehicleBrand} {vehicleModel} (Class {selectedPlan.fastagClass})
              </div>
            </div>

            <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600">{selectedPlan.planName}</span>
                <span className="font-bold">₹{selectedPlan.price}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">RFID Tag Issuance Fee</span>
                <span className="font-bold">₹{selectedPlan.tagFee}</span>
              </div>
              <div className="border-t border-slate-200 pt-1.5 flex justify-between text-sm font-extrabold text-[#2A1373]">
                <span>Total Payable</span>
                <span>₹{totalPayable}</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-bold text-slate-700">Payment Method</div>
              <div className="grid grid-cols-4 gap-2">
                {(['UPI', 'Card', 'NetBanking', 'Wallet'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPaymentMethod(m)}
                    className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                      paymentMethod === m
                        ? 'bg-[#2A1373] text-white border-[#2A1373]'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleConfirmPayment}
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Issuing FASTag...' : `Pay ₹${totalPayable} & Generate FASTag`}
            </button>
          </div>
        </div>
      )}

        <div className="mt-10">
          <Footer />
        </div>
      </div>
    </div>
  );
}
