'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Bike, Car, CheckCircle2, Clock, ShieldCheck, Sparkles, Ticket } from 'lucide-react';
import { getAuthHeaders, getCurrentUserId } from '@/lib/currentUser';

const API_BASE = '/api/ride-pass';

async function ridePassFetch(path: string, options?: RequestInit) {
  return fetch(`${API_BASE}${path}`, options);
}

type VehicleTab = 'BIKE' | 'AUTO' | 'CAR';

interface RidePassPlan {
  id: string;
  vehicleType: VehicleTab;
  duration: 'DAILY' | 'WEEKLY' | 'MONTHLY';
  name: string;
  price: number;
  discountPercent: number;
  validityDays: number;
  isActive: boolean;
  description?: string;
}

interface UserRidePassItem {
  id: string;
  userId: string;
  planId: string;
  planName?: string;
  vehicleType: VehicleTab;
  duration: 'DAILY' | 'WEEKLY' | 'MONTHLY';
  pricePaid: number;
  discountPercentSnapshot: number;
  startDate: string;
  expiryDate: string;
  status: 'ACTIVE' | 'EXPIRED';
}

const VEHICLE_TABS: { key: VehicleTab; label: string; icon: React.ComponentType<any>; subtitle: string }[] = [
  { key: 'BIKE', label: 'Bike', icon: Bike, subtitle: 'Fast 2-wheeler city rides' },
  { key: 'AUTO', label: 'Auto', icon: Ticket, subtitle: 'Everyday 3-wheeler commutes' },
  { key: 'CAR', label: 'Car', icon: Car, subtitle: 'AC cab & sedan rides' },
];

export default function UserRidePasses() {
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleTab>('BIKE');
  const [plans, setPlans] = useState<RidePassPlan[]>([]);
  const [myPasses, setMyPasses] = useState<UserRidePassItem[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [loadingMyPasses, setLoadingMyPasses] = useState(true);
  const [buyingPlanId, setBuyingPlanId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const userId = getCurrentUserId();

  const buildHeaders = useCallback((): Record<string, string> => {
    return {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
      ...(userId && userId !== 'guest-user' ? { 'x-user-id': userId } : {}),
    };
  }, [userId]);

  const fetchPlans = useCallback(async (vehicle: VehicleTab) => {
    setLoadingPlans(true);
    try {
      const res = await ridePassFetch(`/plans?vehicleType=${vehicle}`);
      const data = await res.json();
      setPlans(res.ok && data.success && Array.isArray(data.plans) ? data.plans : []);
    } catch {
      setPlans([]);
    } finally {
      setLoadingPlans(false);
    }
  }, []);

  const fetchMyPasses = useCallback(async () => {
    if (!userId || userId === 'guest-user') {
      setMyPasses([]);
      setLoadingMyPasses(false);
      return;
    }
    setLoadingMyPasses(true);
    try {
      const res = await ridePassFetch('/my-passes', { headers: buildHeaders() });
      const data = await res.json();
      setMyPasses(res.ok && data.success && Array.isArray(data.passes) ? data.passes : []);
    } catch {
      setMyPasses([]);
    } finally {
      setLoadingMyPasses(false);
    }
  }, [buildHeaders, userId]);

  useEffect(() => {
    fetchPlans(selectedVehicle);
  }, [selectedVehicle, fetchPlans]);

  useEffect(() => {
    fetchMyPasses();
  }, [fetchMyPasses]);

  const handleBuyPass = async (plan: RidePassPlan) => {
    setFeedback(null);
    if (!userId || userId === 'guest-user') {
      setFeedback({ type: 'error', text: 'Please sign in to purchase a Ride Pass.' });
      return;
    }

    setBuyingPlanId(plan.id);
    try {
      const res = await ridePassFetch('/buy', {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify({ planId: plan.id }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({ type: 'error', text: data.message || 'Could not complete Ride Pass purchase.' });
        return;
      }
      setFeedback({
        type: 'success',
        text: `${plan.name} (${plan.vehicleType}) activated! Your ${plan.vehicleType.toLowerCase()} ride fares will automatically reflect this pass.`,
      });
      await fetchMyPasses();
    } catch {
      setFeedback({ type: 'error', text: 'Network error while purchasing Ride Pass.' });
    } finally {
      setBuyingPlanId(null);
    }
  };

  const activePassForSelected = myPasses.find(
    (p) => p.vehicleType === selectedVehicle && p.status === 'ACTIVE' && new Date(p.expiryDate).getTime() > Date.now()
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#2A1373] to-[#52378A] p-6 text-white shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-[11px] font-bold uppercase tracking-wider mb-2">
              <Sparkles className="w-3.5 h-3.5" /> Ride Pass
            </div>
            <h1 className="text-2xl font-extrabold">Save on Bike, Auto &amp; Car Rides</h1>
            <p className="text-xs text-indigo-100 mt-1 max-w-xl">
              Choose a Daily, Weekly, or Monthly pass tailored to your vehicle type. Discounts apply automatically to eligible bookings for that vehicle.
            </p>
          </div>
          {activePassForSelected && (
            <div className="rounded-xl bg-white/15 backdrop-blur-sm border border-white/25 px-4 py-3 text-xs">
              <div className="text-indigo-200 font-semibold">Active {selectedVehicle} Pass</div>
              <div className="text-sm font-extrabold mt-0.5">{activePassForSelected.planName || `${selectedVehicle} ${activePassForSelected.duration}`}</div>
              <div className="text-[11px] text-emerald-200 mt-0.5">
                Valid till {new Date(activePassForSelected.expiryDate).toLocaleDateString()}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Vehicle Tabs: Bike / Auto / Car */}
      <div className="grid grid-cols-3 gap-3">
        {VEHICLE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = selectedVehicle === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSelectedVehicle(tab.key)}
              className={`flex items-center gap-3 p-4 rounded-2xl border text-left transition cursor-pointer ${
                active
                  ? 'border-[#52378A] bg-[#52378A] text-white shadow-md'
                  : 'border-slate-200 bg-white text-slate-800 hover:border-[#52378A]/40'
              }`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${active ? 'bg-white/15' : 'bg-indigo-50 text-[#2A1373]'}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-extrabold">{tab.label}</div>
                <div className={`text-[11px] ${active ? 'text-indigo-100' : 'text-slate-500'}`}>{tab.subtitle}</div>
              </div>
            </button>
          );
        })}
      </div>

      {feedback && (
        <div
          className={`rounded-xl px-4 py-3 text-xs font-semibold border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Available Plans for Selected Vehicle */}
      <div>
        <h2 className="text-base font-extrabold text-slate-900 mb-3">
          {selectedVehicle === 'BIKE' ? 'Bike' : selectedVehicle === 'AUTO' ? 'Auto' : 'Car'} Ride Pass Plans
        </h2>
        {loadingPlans ? (
          <div className="p-8 text-center text-sm text-slate-500 bg-white rounded-2xl border border-slate-200">
            Loading {selectedVehicle.toLowerCase()} plans...
          </div>
        ) : (() => {
          const nowMs = Date.now();
          const availablePlans = plans.filter((plan) => {
            const alreadyActive = myPasses.some((up) => {
              const isActive = up.status === 'ACTIVE' && new Date(up.expiryDate).getTime() > nowMs;
              if (!isActive) return false;
              return (
                up.planId === plan.id ||
                (up.vehicleType === plan.vehicleType &&
                  up.duration === plan.duration &&
                  String(up.planName || '').trim().toLowerCase() === String(plan.name || '').trim().toLowerCase())
              );
            });
            return !alreadyActive;
          });

          if (availablePlans.length === 0) {
            return (
              <div className="p-8 text-center text-sm text-slate-500 bg-white rounded-2xl border border-slate-200">
                {plans.length > 0
                  ? `You already have an active ${selectedVehicle.toLowerCase()} ride pass (shown below under My Active Ride Passes).`
                  : `No active ${selectedVehicle.toLowerCase()} ride passes available right now.`}
              </div>
            );
          }

          return (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {availablePlans.map((plan) => (
              <div
                key={plan.id}
                className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4 hover:border-[#52378A]/50 transition"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-[#2A1373] text-[11px] font-extrabold uppercase">
                      {plan.duration} • {plan.validityDays} {plan.validityDays === 1 ? 'Day' : 'Days'}
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900 mt-3">{plan.name}</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    {plan.description || `Valid on ${plan.vehicleType.toLowerCase()} rides only for ${plan.validityDays} days.`}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] text-slate-400 font-semibold">Pass Price</div>
                    <div className="text-2xl font-black text-[#2A1373]">₹{plan.price}</div>
                  </div>
                  <button
                    type="button"
                    disabled={buyingPlanId === plan.id}
                    onClick={() => handleBuyPass(plan)}
                    className="px-4 py-2.5 rounded-xl bg-[#52378A] text-white text-xs font-bold hover:bg-[#2A1373] transition cursor-pointer disabled:opacity-60"
                  >
                    {buyingPlanId === plan.id ? 'Activating...' : 'Buy Pass'}
                  </button>
                </div>
              </div>
            ))}
          </div>
          );
        })()}
      </div>

      {/* My Active & Past Passes (Strictly Isolated to Logged-in userId) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#52378A]" />
            My Active Ride Passes ({myPasses.filter((p) => p.status === 'ACTIVE').length})
          </h2>
        </div>

        {loadingMyPasses ? (
          <p className="text-xs text-slate-500">Loading your passes...</p>
        ) : myPasses.length === 0 ? (
          <p className="text-xs text-slate-500">You have not purchased any Ride Pass yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {myPasses.map((up) => {
              const isActive = up.status === 'ACTIVE' && new Date(up.expiryDate).getTime() > Date.now();
              return (
                <div
                  key={up.id}
                  className={`rounded-xl border p-4 flex items-center justify-between gap-3 ${
                    isActive ? 'border-emerald-200 bg-emerald-50/40' : 'border-slate-200 bg-slate-50 opacity-75'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#2A1373] text-white text-[10px] font-bold">
                        {up.vehicleType}
                      </span>
                      <span className="text-xs font-extrabold text-slate-900">
                        {up.planName || `${up.vehicleType} ${up.duration}`}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      Valid until {new Date(up.expiryDate).toLocaleString()}
                    </div>
                    <div className="text-[11px] font-semibold text-emerald-700">
                      Paid ₹{up.pricePaid}
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {isActive && <CheckCircle2 className="w-3.5 h-3.5" />}
                    {isActive ? 'ACTIVE' : 'EXPIRED'}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
