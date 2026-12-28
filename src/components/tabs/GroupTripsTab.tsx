'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Users,
  Plus,
  Copy,
  Check,
  Receipt,
  ArrowRight,
  CheckCircle2,
  UserPlus,
  Link2,
  Bell,
  Volume2,
  ExternalLink,
} from 'lucide-react';
import type { Booking } from '../../data/mockBookings';
import type { GroupExpense, GroupMember, GroupSettlementSummary } from '@/lib/billSplit';
import { mapVehicleToRideRoute, playTripAlertSound } from '@/lib/tripAlerts';

interface GroupTripRecord {
  tripCode: string;
  title: string;
  startDate: string;
  endDate: string;
  members: GroupMember[];
  expenses: GroupExpense[];
  status: 'PLANNING' | 'ACTIVE' | 'SETTLED' | 'COMPLETED';
  createdAt: string;
}

interface TripWithSummary {
  trip: GroupTripRecord;
  summary: GroupSettlementSummary;
}

interface GroupTripsTabProps {
  userId: string;
  userName: string;
  userBookings: Booking[];
}

const CATEGORIES: GroupExpense['category'][] = [
  'TRAIN',
  'BUS',
  'FLIGHT',
  'HOTEL',
  'CAB',
  'FOOD',
  'FUEL',
  'OTHER',
];

export default function GroupTripsTab({
  userId,
  userName,
  userBookings,
}: GroupTripsTabProps) {
  const [trips, setTrips] = useState<TripWithSummary[]>([]);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Create Trip form
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().split('T')[0];
  });
  const [initialFriendsText, setInitialFriendsText] = useState('');

  // Join Trip
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Add Member
  const [addMemberName, setAddMemberName] = useState('');

  // Add Expense
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [expTitle, setExpTitle] = useState('');
  const [expCategory, setExpCategory] = useState<GroupExpense['category']>('OTHER');
  const [expAmount, setExpAmount] = useState('');
  const [expPaidBy, setExpPaidBy] = useState(userId);
  const [expSplitType, setExpSplitType] = useState<'EQUAL' | 'EXACT' | 'PERCENTAGE'>('EQUAL');
  const [expParticipants, setExpParticipants] = useState<string[]>([]);
  const [expCustomValues, setExpCustomValues] = useState<Record<string, string>>({});
  const [linkedBookingId, setLinkedBookingId] = useState('');

  // Multi-Leg Group Route Planner + Future Date/Time & Sound Alerts
  const router = useRouter();
  const [showRoutePlanner, setShowRoutePlanner] = useState(false);
  const [vanOption, setVanOption] = useState<'8-Seater Car' | '12-Seater Van'>('8-Seater Car');
  const [alertsEnabled, setAlertsEnabled] = useState(true);
  const [activeAlertBanner, setActiveAlertBanner] = useState<string | null>(null);
  const firedAlertsRef = useRef<Set<string>>(new Set());
  const [routeLegs, setRouteLegs] = useState<
    {
      id: string;
      from: string;
      to: string;
      vehicle: string;
      category: GroupExpense['category'];
      amount: string;
      date: string;
      depTime: string;
      arrTime: string;
      alertBeforeDepMins: number;
      alertBeforeArrMins: number;
    }[]
  >([
    {
      id: 'leg1',
      from: '',
      to: '',
      vehicle: 'Car',
      category: 'CAB',
      amount: '',
      date: new Date().toISOString().split('T')[0],
      depTime: '09:00',
      arrTime: '12:00',
      alertBeforeDepMins: 15,
      alertBeforeArrMins: 10,
    },
  ]);
  const [routePaidBy, setRoutePaidBy] = useState(userId);
  const [savingRoute, setSavingRoute] = useState(false);

  // Check scheduled departure & destination sound alerts every 15s
  useEffect(() => {
    if (!alertsEnabled) return;
    const checkAlerts = () => {
      const now = Date.now();
      for (const leg of routeLegs) {
        if (!leg.date || (!leg.from && !leg.to)) continue;
        if (leg.depTime) {
          const depMs = new Date(`${leg.date}T${leg.depTime}:00`).getTime();
          const depTriggerMs = depMs - (leg.alertBeforeDepMins || 15) * 60000;
          const depKey = `dep-${leg.id}-${leg.date}-${leg.depTime}`;
          if (!Number.isNaN(depMs) && now >= depTriggerMs && now <= depMs && !firedAlertsRef.current.has(depKey)) {
            firedAlertsRef.current.add(depKey);
            playTripAlertSound('departure');
            setActiveAlertBanner(
              `Departure Alert: ${leg.vehicle} from ${leg.from || 'Origin'} to ${leg.to || 'Destination'} starts in ${leg.alertBeforeDepMins} min (${leg.depTime})!`
            );
          }
        }
        if (leg.arrTime) {
          const arrMs = new Date(`${leg.date}T${leg.arrTime}:00`).getTime();
          const arrTriggerMs = arrMs - (leg.alertBeforeArrMins || 10) * 60000;
          const arrKey = `arr-${leg.id}-${leg.date}-${leg.arrTime}`;
          if (!Number.isNaN(arrMs) && now >= arrTriggerMs && now <= arrMs && !firedAlertsRef.current.has(arrKey)) {
            firedAlertsRef.current.add(arrKey);
            playTripAlertSound('destination');
            setActiveAlertBanner(
              `Destination Alert: Reaching ${leg.to || 'Destination'} in ${leg.alertBeforeArrMins} min (${leg.arrTime})!`
            );
          }
        }
      }
    };
    checkAlerts();
    const timer = setInterval(checkAlerts, 15000);
    return () => clearInterval(timer);
  }, [alertsEnabled, routeLegs]);

  const fetchTrips = useCallback(async () => {
    try {
      const res = await fetch(`/api/groups?userId=${encodeURIComponent(userId)}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success && Array.isArray(data.trips)) {
        setTrips(data.trips);
        if (!selectedCode && data.trips.length > 0) {
          setSelectedCode(data.trips[0].trip.tripCode);
        }
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [userId, selectedCode]);

  useEffect(() => {
    fetchTrips();
  }, [fetchTrips]);

  // Auto-join group trip when opened via ?group=GRP-XXXX invite link
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sp = new URLSearchParams(window.location.search);
    const inviteCode = (sp.get('group') || '').trim().toUpperCase();
    if (!inviteCode) return;
    (async () => {
      try {
        const res = await fetch(`/api/groups/${encodeURIComponent(inviteCode)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'JOIN', userId, userName }),
        });
        const data = await res.json();
        if (res.ok && data.success && data.trip) {
          setSelectedCode(data.trip.tripCode);
          setMsg({
            type: 'ok',
            text: `Joined ${data.trip.title} (${data.trip.tripCode}) via invite link!`,
          });
          await fetchTrips();
        }
      } catch {}
    })();
  }, [userId, userName, fetchTrips]);

  const activeEntry = trips.find((t) => t.trip.tripCode === selectedCode) || trips[0] || null;
  const activeTrip = activeEntry?.trip || null;
  const activeSummary = activeEntry?.summary || null;

  useEffect(() => {
    if (activeTrip) {
      setExpParticipants(activeTrip.members.map((m) => m.userId));
      setExpPaidBy((prev) =>
        activeTrip.members.some((m) => m.userId === prev)
          ? prev
          : activeTrip.members[0]?.userId || userId
      );
    }
  }, [activeTrip?.tripCode, activeTrip?.members.length, userId]);

  const handleCreateTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const extraMembers = initialFriendsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((name) => ({ name }));

    const res = await fetch('/api/groups', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: newTitle,
        startDate,
        endDate,
        userId,
        userName,
        extraMembers,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      setMsg({ type: 'err', text: data.error || 'Failed to create group trip.' });
      return;
    }
    setNewTitle('');
    setInitialFriendsText('');
    setShowCreate(false);
    setSelectedCode(data.trip.tripCode);
    setMsg({ type: 'ok', text: `Created group trip ${data.trip.tripCode}!` });
    await fetchTrips();
  };

  const handleJoinTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = joinCodeInput.trim().toUpperCase();
    if (!code) return;
    setMsg(null);
    const res = await fetch(`/api/groups/${encodeURIComponent(code)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'JOIN', userId, userName }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      setMsg({ type: 'err', text: data.error || 'Group trip code not found.' });
      return;
    }
    setJoinCodeInput('');
    setSelectedCode(data.trip.tripCode);
    setMsg({ type: 'ok', text: `Joined ${data.trip.title} (${data.trip.tripCode})!` });
    await fetchTrips();
  };

  const handleAddMember = async () => {
    if (!activeTrip || !addMemberName.trim()) return;
    const res = await fetch(`/api/groups/${encodeURIComponent(activeTrip.tripCode)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'ADD_MEMBER', name: addMemberName.trim() }),
    });
    const data = await res.json();
    if (data.success) {
      setAddMemberName('');
      await fetchTrips();
    }
  };

  const handleRemoveMember = async (memberUserId: string) => {
    if (!activeTrip) return;
    const res = await fetch(`/api/groups/${encodeURIComponent(activeTrip.tripCode)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'REMOVE_MEMBER', memberUserId }),
    });
    const data = await res.json();
    if (data.success) {
      await fetchTrips();
    } else {
      setMsg({ type: 'err', text: data.error || 'Could not remove member.' });
    }
  };

  const handleCopyInvite = async (code: string) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3005';
    const inviteUrl = `${origin}/group-trip?group=${code}`;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedCode(code);
      setMsg({ type: 'ok', text: `Invite link copied: ${inviteUrl}` });
      setTimeout(() => setCopiedCode(null), 2500);
    } catch {}
  };

  const handleLinkBooking = (bId: string) => {
    setLinkedBookingId(bId);
    const b = userBookings.find((x) => (x.id || x.bookingId || x.pnr) === bId);
    if (!b) return;
    setExpTitle(`${b.number || ''} ${b.title}`.trim());
    const amt = Number(b.transactionAmount || (b as unknown as Record<string, unknown>).fare || 0);
    if (amt > 0) setExpAmount(String(amt));
    const t = String(b.type || '').toUpperCase();
    if (CATEGORIES.includes(t as GroupExpense['category'])) {
      setExpCategory(t as GroupExpense['category']);
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrip) return;
    setMsg(null);
    const totalAmount = Number(expAmount);
    const participantsPayload =
      expSplitType === 'EQUAL'
        ? expParticipants
        : expParticipants.map((uid) => ({
            userId: uid,
            value: Number(expCustomValues[uid] || 0),
          }));

    const res = await fetch(`/api/groups/${encodeURIComponent(activeTrip.tripCode)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'ADD_EXPENSE',
        userId,
        title: expTitle,
        category: expCategory,
        linkedBookingId: linkedBookingId || null,
        totalAmount,
        paidByUserId: expPaidBy,
        splitType: expSplitType,
        participants: participantsPayload,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      setMsg({ type: 'err', text: data.error || 'Could not add expense.' });
      return;
    }
    setExpTitle('');
    setExpAmount('');
    setLinkedBookingId('');
    setShowAddExpense(false);
    setMsg({ type: 'ok', text: 'Expense added and split calculated!' });
    await fetchTrips();
  };

  const handleSettleAction = async (
    action: 'MARK_PAID' | 'CONFIRM_RECEIVED',
    fromUserId: string,
    toUserId: string
  ) => {
    if (!activeTrip) return;
    const res = await fetch(`/api/groups/${encodeURIComponent(activeTrip.tripCode)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, fromUserId, toUserId, userId }),
    });
    const data = await res.json();
    if (data.success) {
      setMsg({
        type: 'ok',
        text:
          action === 'MARK_PAID'
            ? 'Marked as paid! Waiting for creditor confirmation.'
            : 'Payment confirmed & settled!',
      });
      await fetchTrips();
    }
  };

  const getMemberName = (uid: string) =>
    activeTrip?.members.find((m) => m.userId === uid)?.name || uid;

  const handleVanOptionChange = (nextVan: '8-Seater Car' | '12-Seater Van') => {
    setVanOption(nextVan);
    setRouteLegs((prev) =>
      prev.map((l, i) =>
        i === prev.length - 1 ? { ...l, vehicle: nextVan, category: 'CAB' } : l
      )
    );
  };

  const handleAddRouteLeg = () => {
    setRouteLegs((prev) => [
      ...prev,
      {
        id: `leg-${Date.now()}-${prev.length + 1}`,
        from: prev[prev.length - 1]?.to || '',
        to: '',
        vehicle: 'Car',
        category: 'CAB',
        amount: '',
        date: prev[prev.length - 1]?.date || startDate,
        depTime: '10:00',
        arrTime: '14:00',
        alertBeforeDepMins: 15,
        alertBeforeArrMins: 10,
      },
    ]);
  };

  const handleBookLegOnRidePage = (leg: (typeof routeLegs)[number]) => {
    const mode = mapVehicleToRideRoute(leg.vehicle || 'Car');
    const qs = new URLSearchParams();
    if (leg.from.trim()) qs.set('source', leg.from.trim());
    if (leg.to.trim()) qs.set('destination', leg.to.trim());
    if (leg.date) qs.set('date', leg.date);
    if (activeTrip?.tripCode) qs.set('group', activeTrip.tripCode);
    router.push(`/home/ride/${mode}?${qs.toString()}`);
  };

  const handleRemoveRouteLeg = (legId: string) => {
    setRouteLegs((prev) => (prev.length > 1 ? prev.filter((l) => l.id !== legId) : prev));
  };

  const handleBookAllRouteLegs = async () => {
    if (!activeTrip) return;
    setSavingRoute(true);
    setMsg(null);
    try {
      const memberIds = activeTrip.members.map((m) => m.userId);
      const payer = activeTrip.members.some((m) => m.userId === routePaidBy)
        ? routePaidBy
        : activeTrip.members[0]?.userId || userId;
      for (const leg of routeLegs) {
        const amt = Number(leg.amount || 0);
        if (amt <= 0) continue;
        await fetch(`/api/groups/${encodeURIComponent(activeTrip.tripCode)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'ADD_EXPENSE',
            userId,
            title: `${leg.from} → ${leg.to} (${leg.vehicle})`,
            category: leg.category,
            totalAmount: amt,
            paidByUserId: payer,
            splitType: 'EQUAL',
            participants: memberIds,
          }),
        });
      }
      setShowRoutePlanner(false);
      setMsg({
        type: 'ok',
        text: 'All 4 trip legs added and split equally per person!',
      });
      await fetchTrips();
    } catch {
      setMsg({ type: 'err', text: 'Failed to save multi-leg trip expenses.' });
    } finally {
      setSavingRoute(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Trip Selector Bar */}
      {trips.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
          <div className="flex flex-wrap items-center gap-2">
            {trips.map(({ trip }) => (
              <div
                key={trip.tripCode}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                  activeTrip?.tripCode === trip.tripCode
                    ? 'bg-white border-[#2A1373] text-[#2A1373] shadow-xs'
                    : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedCode(trip.tripCode)}
                  className="cursor-pointer"
                >
                  {trip.title} ({trip.tripCode})
                </button>
                <button
                  type="button"
                  title={`Remove ${trip.tripCode}`}
                  onClick={async (e) => {
                    e.stopPropagation();
                    const res = await fetch(`/api/groups/${encodeURIComponent(trip.tripCode)}`, {
                      method: 'DELETE',
                    });
                    const data = await res.json();
                    if (data.success) {
                      setTrips((prev) => {
                        const remaining = prev.filter((item) => item.trip.tripCode !== trip.tripCode);
                        if (activeTrip?.tripCode === trip.tripCode) {
                          setSelectedCode(remaining[0]?.trip.tripCode || null);
                        }
                        return remaining;
                      });
                    }
                  }}
                  className="ml-0.5 w-4 h-4 rounded-full inline-flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {msg && (
        <div
          className={`px-3.5 py-2.5 rounded-xl text-xs font-bold border ${
            msg.type === 'ok'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-700 border-rose-200'
          }`}
        >
          {msg.text}
        </div>
      )}

      {/* Create Group Trip Form */}
      {showCreate && (
        <form
          onSubmit={handleCreateTrip}
          className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3"
        >
          <div className="text-sm font-extrabold text-[#2A1373]">Create New Group Trip</div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Trip Title (e.g. Chennai to Vellore Weekend)"
              className="md:col-span-2 px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold"
            />
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold"
            />
            <input
              type="date"
              required
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              value={initialFriendsText}
              onChange={(e) => setInitialFriendsText(e.target.value)}
              placeholder="Add friends' names separated by comma (e.g. Arun, Karthik)"
              className="flex-1 min-w-[220px] px-3 py-2 rounded-lg border border-slate-200 text-xs"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#2A1373] text-white text-xs font-bold cursor-pointer"
            >
              Save &amp; Generate Code
            </button>
          </div>
        </form>
      )}

      {/* Active Group Trip Dashboard */}
      {loading ? (
        <div className="p-8 text-center text-xs text-slate-500">Loading group trips...</div>
      ) : !activeTrip || !activeSummary ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-xl p-10 text-center space-y-2">
          <Users className="w-8 h-8 mx-auto text-[#2A1373]" />
          <div className="text-sm font-bold text-slate-800">
            No Group Trips Yet
          </div>
          <p className="text-xs text-slate-500">
            Create a group trip for 2+ travelers or join with an invite code (e.g. GRP-8492) to plan together and split bills automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* 1. Trip Header + Members Bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-3 flex-nowrap overflow-x-auto">
              <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
                <h3 className="text-base font-extrabold text-slate-900">{activeTrip.title}</h3>
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-[#2A1373] text-[11px] font-extrabold">
                  {activeTrip.tripCode}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-bold">
                  {activeTrip.status}
                </span>
                <span className="text-xs text-slate-500">
                  {activeTrip.startDate} → {activeTrip.endDate} • Total Spent:{' '}
                  <strong className="text-slate-900">₹{activeSummary.totalSpent.toLocaleString('en-IN')}</strong>
                </span>
              </div>

              <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopyInvite(activeTrip.tripCode)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedCode === activeTrip.tripCode ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Copied Invite!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>+ Invite ({activeTrip.tripCode})</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddExpense((v) => !v)}
                  className="px-3.5 py-1.5 rounded-lg bg-[#2A1373] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Receipt className="w-3.5 h-3.5" />
                  <span>+ Add Expense / Booking</span>
                </button>
              </div>
            </div>

            {/* Members Bar */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
              {activeTrip.members.map((m) => (
                <span
                  key={m.userId}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-xs font-semibold text-slate-800"
                >
                  <span className="w-5 h-5 rounded-full bg-[#2A1373] text-white text-[10px] font-bold flex items-center justify-center">
                    {m.name.charAt(0).toUpperCase()}
                  </span>
                  <span>{m.name}</span>
                  {m.role === 'HOST' ? (
                    <span className="text-[9px] font-extrabold text-[#FF5201]">HOST</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(m.userId)}
                      title={`Remove ${m.name}`}
                      aria-label={`Remove ${m.name}`}
                      className="w-4 h-4 rounded-full hover:bg-rose-100 text-slate-400 hover:text-rose-600 flex items-center justify-center text-[11px] font-bold cursor-pointer"
                    >
                      ×
                    </button>
                  )}
                </span>
              ))}
              <div className="inline-flex items-center gap-1 ml-auto">
                <input
                  type="text"
                  value={addMemberName}
                  onChange={(e) => setAddMemberName(e.target.value)}
                  placeholder="Add member name..."
                  className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs w-36"
                />
                <button
                  type="button"
                  onClick={handleAddMember}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <UserPlus className="w-3 h-3" /> Add
                </button>
              </div>
            </div>
          </div>

          {/* Multi-Leg Group Route Builder */}
          {showRoutePlanner && (
            <div className="bg-white border border-indigo-200 rounded-xl p-4 space-y-3 shadow-sm">
              {activeAlertBanner && (
                <div className="flex items-center justify-between gap-2 bg-amber-50 border border-amber-300 text-amber-900 rounded-lg px-3 py-2 text-xs font-bold">
                  <span className="flex items-center gap-1.5">
                    <Bell className="w-4 h-4 text-[#FF5201] animate-bounce" />
                    {activeAlertBanner}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveAlertBanner(null)}
                    className="text-amber-700 hover:text-amber-950 font-bold cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-extrabold text-[#2A1373]">
                    Multi-Leg Group Trip Route &amp; Future Schedule Alerts
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Pick any vehicle, book future dates directly on the ride page, and set departure &amp; destination sound alerts.
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['8-Seater Car', '12-Seater Van'] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleVanOptionChange(opt)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                        vanOption === opt
                          ? 'bg-[#2A1373] text-white border-[#2A1373]'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      playTripAlertSound('departure');
                      setTimeout(() => playTripAlertSound('destination'), 650);
                      setActiveAlertBanner('Sound alert test: Departure & Before-Destination chime played!');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Test Sound</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAlertsEnabled((v) => !v)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border inline-flex items-center gap-1 cursor-pointer ${
                      alertsEnabled
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-100 text-slate-500 border-slate-200'
                    }`}
                  >
                    <Bell className="w-3.5 h-3.5" />
                    <span>{alertsEnabled ? 'Alerts On' : 'Alerts Off'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleAddRouteLeg}
                    className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                  >
                    + Add Leg
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                {routeLegs.map((leg, idx) => (
                  <div
                    key={leg.id}
                    className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs space-y-2"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                      <div className="md:col-span-1 font-extrabold text-[#2A1373] flex items-center justify-between">
                        <span>#{idx + 1}</span>
                        {routeLegs.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveRouteLeg(leg.id)}
                            className="text-slate-400 hover:text-rose-600 font-bold cursor-pointer"
                            title="Remove leg"
                          >
                            ×
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={leg.from}
                        placeholder="From..."
                        onChange={(e) =>
                          setRouteLegs((prev) =>
                            prev.map((l) => (l.id === leg.id ? { ...l, from: e.target.value } : l))
                          )
                        }
                        className="md:col-span-3 px-2.5 py-1.5 rounded border border-slate-200 bg-white font-semibold"
                      />
                      <input
                        type="text"
                        value={leg.to}
                        placeholder="To..."
                        onChange={(e) =>
                          setRouteLegs((prev) =>
                            prev.map((l) => (l.id === leg.id ? { ...l, to: e.target.value } : l))
                          )
                        }
                        className="md:col-span-3 px-2.5 py-1.5 rounded border border-slate-200 bg-white font-semibold"
                      />
                      <select
                        value={leg.vehicle}
                        onChange={(e) =>
                          setRouteLegs((prev) =>
                            prev.map((l) => (l.id === leg.id ? { ...l, vehicle: e.target.value } : l))
                          )
                        }
                        className="md:col-span-2 px-2 py-1.5 rounded border border-slate-200 bg-white font-bold text-[#2A1373]"
                      >
                        <option value="Car">Car</option>
                        <option value="8-Seater Car">8-Seater Car</option>
                        <option value="12-Seater Van">12-Seater Van</option>
                        <option value="Bike">Bike</option>
                        <option value="Auto">Auto</option>
                        <option value="Bus">Bus</option>
                        <option value="Train">Train</option>
                        <option value="Flight">Flight</option>
                        <option value="Ship">Ship</option>
                        <option value="Metro">Metro</option>
                        <option value="Helicopter">Helicopter</option>
                      </select>
                      <input
                        type="number"
                        min="0"
                        value={leg.amount}
                        onChange={(e) =>
                          setRouteLegs((prev) =>
                            prev.map((l) => (l.id === leg.id ? { ...l, amount: e.target.value } : l))
                          )
                        }
                        placeholder="₹ Amount"
                        className="md:col-span-2 px-2.5 py-1.5 rounded border border-slate-200 bg-white font-extrabold text-right"
                      />
                      <button
                        type="button"
                        onClick={() => handleBookLegOnRidePage(leg)}
                        title={`Book ${leg.vehicle || 'Car'} for ${leg.from || 'From'} → ${leg.to || 'To'}`}
                        className="md:col-span-1 px-2 py-1.5 rounded bg-[#2A1373] hover:bg-[#1e0d54] text-white font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <span>Book</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>

                    {/* Future Date, Departure Alert & Before-Reaching-Destination Sound Alert */}
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-2 pt-1 border-t border-slate-200/70 text-[11px]">
                      <div>
                        <span className="block text-slate-500 font-semibold mb-0.5">Travel Date</span>
                        <input
                          type="date"
                          value={leg.date}
                          onChange={(e) =>
                            setRouteLegs((prev) =>
                              prev.map((l) => (l.id === leg.id ? { ...l, date: e.target.value } : l))
                            )
                          }
                          className="w-full px-2 py-1 rounded border border-slate-200 bg-white font-semibold"
                        />
                      </div>
                      <div>
                        <span className="block text-slate-500 font-semibold mb-0.5">Start Time</span>
                        <input
                          type="time"
                          value={leg.depTime}
                          onChange={(e) =>
                            setRouteLegs((prev) =>
                              prev.map((l) => (l.id === leg.id ? { ...l, depTime: e.target.value } : l))
                            )
                          }
                          className="w-full px-2 py-1 rounded border border-slate-200 bg-white font-semibold"
                        />
                      </div>
                      <div>
                        <span className="block text-slate-500 font-semibold mb-0.5">Alert Before Start</span>
                        <select
                          value={leg.alertBeforeDepMins}
                          onChange={(e) =>
                            setRouteLegs((prev) =>
                              prev.map((l) =>
                                l.id === leg.id ? { ...l, alertBeforeDepMins: Number(e.target.value) } : l
                              )
                            )
                          }
                          className="w-full px-2 py-1 rounded border border-slate-200 bg-white font-semibold"
                        >
                          <option value={5}>5 min before</option>
                          <option value={10}>10 min before</option>
                          <option value={15}>15 min before</option>
                          <option value={30}>30 min before</option>
                          <option value={60}>1 hour before</option>
                        </select>
                      </div>
                      <div>
                        <span className="block text-slate-500 font-semibold mb-0.5">Reach Time</span>
                        <input
                          type="time"
                          value={leg.arrTime}
                          onChange={(e) =>
                            setRouteLegs((prev) =>
                              prev.map((l) => (l.id === leg.id ? { ...l, arrTime: e.target.value } : l))
                            )
                          }
                          className="w-full px-2 py-1 rounded border border-slate-200 bg-white font-semibold"
                        />
                      </div>
                      <div>
                        <span className="block text-slate-500 font-semibold mb-0.5">Destination Sound Alert</span>
                        <select
                          value={leg.alertBeforeArrMins}
                          onChange={(e) =>
                            setRouteLegs((prev) =>
                              prev.map((l) =>
                                l.id === leg.id ? { ...l, alertBeforeArrMins: Number(e.target.value) } : l
                              )
                            )
                          }
                          className="w-full px-2 py-1 rounded border border-slate-200 bg-white font-semibold"
                        >
                          <option value={5}>5 min before reach</option>
                          <option value={10}>10 min before reach</option>
                          <option value={15}>15 min before reach</option>
                          <option value={30}>30 min before reach</option>
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-bold text-slate-600">Paid By:</span>
                  <select
                    value={routePaidBy}
                    onChange={(e) => setRoutePaidBy(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold"
                  >
                    {activeTrip.members.map((m) => (
                      <option key={m.userId} value={m.userId}>{m.name}</option>
                    ))}
                  </select>
                  <span className="text-slate-500">
                    Total: <strong className="text-slate-900">₹{routeLegs.reduce((a, b) => a + Number(b.amount || 0), 0).toLocaleString('en-IN')}</strong>
                    {' '}({activeTrip.members.length > 0 ? `₹${Math.round(routeLegs.reduce((a, b) => a + Number(b.amount || 0), 0) / activeTrip.members.length).toLocaleString('en-IN')} / person` : ''})
                  </span>
                </div>
                <button
                  type="button"
                  disabled={savingRoute}
                  onClick={handleBookAllRouteLegs}
                  className="px-4 py-2 rounded-lg bg-[#FF5201] hover:bg-[#e04800] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {savingRoute ? 'Adding & Splitting...' : 'Book All Legs & Split Among Group'}
                </button>
              </div>
            </div>
          )}

          {/* Add Expense / Link Booking Form */}
          {showAddExpense && (
            <form
              onSubmit={handleAddExpense}
              className="bg-white border border-indigo-200 rounded-xl p-4 space-y-3 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-extrabold text-[#2A1373]">
                  Add Shared Booking or Expense
                </div>
                {userBookings.length > 0 && (
                  <div className="flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5 text-slate-500" />
                    <select
                      value={linkedBookingId}
                      onChange={(e) => handleLinkBooking(e.target.value)}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs bg-white"
                    >
                      <option value="">Link an existing SART booking (optional)...</option>
                      {userBookings.map((b, idx) => {
                        const id = String(b.id || b.bookingId || b.pnr || idx);
                        return (
                          <option key={id} value={id}>
                            {b.number} • {b.title} ({b.sourceDate})
                          </option>
                        );
                      })}
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                <input
                  type="text"
                  required
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  placeholder="Title (e.g. Vande Bharat 20608 / Dinner)"
                  className="md:col-span-2 px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold"
                />
                <select
                  value={expCategory}
                  onChange={(e) => setExpCategory(e.target.value as GroupExpense['category'])}
                  className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <input
                  type="number"
                  required
                  min="1"
                  step="0.01"
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  placeholder="Total Amount (₹)"
                  className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Paid By</label>
                  <select
                    value={expPaidBy}
                    onChange={(e) => setExpPaidBy(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
                  >
                    {activeTrip.members.map((m) => (
                      <option key={m.userId} value={m.userId}>{m.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Split Method</label>
                  <div className="flex gap-2">
                    {(['EQUAL', 'EXACT', 'PERCENTAGE'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setExpSplitType(st)}
                        className={`flex-1 py-2 rounded-lg text-xs font-bold border cursor-pointer ${
                          expSplitType === st
                            ? 'bg-[#2A1373] text-white border-[#2A1373]'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        {st === 'EQUAL' ? 'Equal' : st === 'EXACT' ? 'Exact (₹)' : 'Percent (%)'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Participants */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-slate-600">Participants</div>
                <div className="flex flex-wrap gap-2">
                  {activeTrip.members.map((m) => {
                    const checked = expParticipants.includes(m.userId);
                    return (
                      <div key={m.userId} className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            setExpParticipants((prev) =>
                              e.target.checked
                                ? [...prev, m.userId]
                                : prev.filter((id) => id !== m.userId)
                            );
                          }}
                        />
                        <span className="font-semibold">{m.name}</span>
                        {checked && expSplitType !== 'EQUAL' && (
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder={expSplitType === 'PERCENTAGE' ? '%' : '₹'}
                            value={expCustomValues[m.userId] || ''}
                            onChange={(e) =>
                              setExpCustomValues((prev) => ({ ...prev, [m.userId]: e.target.value }))
                            }
                            className="w-16 px-1.5 py-0.5 rounded border border-slate-300 text-xs bg-white"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddExpense(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-[#FF5201] text-white text-xs font-bold cursor-pointer"
                >
                  Save &amp; Split Bill
                </button>
              </div>
            </form>
          )}

          {/* 2. Two-Column Expenses & Settlement Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Expenses List */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Bookings ({activeTrip.expenses.length})
              </div>
              {activeTrip.expenses.length === 0 ? (
                <div className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-200 rounded-lg">
                  No expenses yet. Click <strong>+ Add Expense / Booking</strong> to start splitting bills.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {activeTrip.expenses.map((exp) => (
                    <div key={exp.expenseId} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-[#2A1373] text-[10px] font-extrabold">
                            {exp.category}
                          </span>
                          <span className="text-xs font-bold text-slate-900 truncate">{exp.title}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Paid by <strong>{getMemberName(exp.paidByUserId)}</strong> • {exp.splitType} split across{' '}
                          {exp.splits.length} {exp.splits.length === 1 ? 'person' : 'people'}
                        </div>
                      </div>
                      <div className="text-sm font-extrabold text-slate-900 shrink-0">
                        ₹{exp.totalAmount.toLocaleString('en-IN')}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Settlement Summary Card */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-bold uppercase text-[#2A1373]">
                    Per-Person Trip Price ({activeTrip.members.length} travelers)
                  </div>
                  <div className="text-base font-extrabold text-[#2A1373]">
                    ₹{activeTrip.members.length > 0
                      ? Math.round(activeSummary.totalSpent / activeTrip.members.length).toLocaleString('en-IN')
                      : 0}{' '}
                    <span className="text-xs font-semibold text-slate-600">/ person</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-slate-500 font-semibold">Total Trip</div>
                  <div className="text-sm font-extrabold text-slate-900">
                    ₹{activeSummary.totalSpent.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              {!activeSummary.allSettled && (
                <>
                  <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    Who Owes Whom (Minimum Transfers)
                  </div>

                  {activeSummary.transfers.length === 0 ? (
                    <div className="text-xs text-slate-500 py-4 text-center">
                      Add an expense to see simplified bill settlements.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {activeSummary.transfers.map((tr, idx) => (
                        <div
                          key={`${tr.fromUserId}-${tr.toUserId}-${idx}`}
                          className="p-3 rounded-xl border border-orange-200 bg-orange-50/50 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-1.5 font-bold text-slate-900">
                              <span className="text-rose-600">{tr.fromName}</span>
                              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                              <span className="text-emerald-700">{tr.toName}</span>
                            </div>
                            <span className="text-sm font-extrabold text-[#2A1373]">
                              ₹{tr.amount.toLocaleString('en-IN')}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleSettleAction('MARK_PAID', tr.fromUserId, tr.toUserId)}
                              className="flex-1 py-1.5 rounded-lg bg-white border border-slate-300 text-[11px] font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              Mark Paid
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSettleAction('CONFIRM_RECEIVED', tr.fromUserId, tr.toUserId)}
                              className="flex-1 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                            >
                              Confirm Received
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Net Balances */}
                  <div className="pt-2 border-t border-slate-100 space-y-1">
                    <div className="text-[10.5px] font-bold uppercase text-slate-400">Net Balances</div>
                    {activeTrip.members.map((m) => {
                      const bal = activeSummary.balances[m.userId] || 0;
                      return (
                        <div key={m.userId} className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-700">{m.name}</span>
                          <span
                            className={`font-bold ${
                              bal > 0 ? 'text-emerald-600' : bal < 0 ? 'text-rose-600' : 'text-slate-500'
                            }`}
                          >
                            {bal > 0
                              ? `+₹${bal.toLocaleString('en-IN')} gets back`
                              : bal < 0
                              ? `-₹${Math.abs(bal).toLocaleString('en-IN')} owes`
                              : '₹0 settled'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
