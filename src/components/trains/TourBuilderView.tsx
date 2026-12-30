'use client';

import React, { useEffect, useRef, useState } from 'react';
import { getCurrentUserId } from '@/lib/currentUser';
import { bookingsApiClient } from '@/services/bookingsApi';
import RideBookingView from '@/components/RideBookingView';

type TourMode = 'BIKE' | 'AUTO' | 'CAR' | 'BUS' | 'METRO' | 'TRAIN' | 'FLIGHT' | 'SHIP' | 'VISIT_STOP';
type PlanWindow = '1_WEEK' | '1_MONTH';

interface TourLeg {
  id: string;
  legOrder: number;
  dayNumber: number;
  mode: TourMode;
  fromName: string;
  toName: string;
  startTime: string;
  reachTime: string;
  fare: number;
  bufferMinutes: number;
  bookingStatus: 'PLANNED' | 'HELD' | 'CONFIRMED' | 'CANCELLED';
  bookingRef?: string;
}

const MODE_OPTIONS: { id: TourMode; label: string; icon: string; defaultFare: number; buffer: number }[] = [
  { id: 'TRAIN', label: 'Train', icon: 'fa-train', defaultFare: 420, buffer: 15 },
  { id: 'BIKE', label: 'Bike', icon: 'fa-motorcycle', defaultFare: 120, buffer: 10 },
  { id: 'AUTO', label: 'Auto', icon: 'fa-taxi', defaultFare: 160, buffer: 10 },
  { id: 'CAR', label: 'Car / Cab', icon: 'fa-car', defaultFare: 350, buffer: 15 },
  { id: 'BUS', label: 'Bus', icon: 'fa-bus', defaultFare: 240, buffer: 15 },
  { id: 'METRO', label: 'Metro', icon: 'fa-train-subway', defaultFare: 45, buffer: 10 },
  { id: 'FLIGHT', label: 'Flight', icon: 'fa-plane', defaultFare: 3200, buffer: 45 },
  { id: 'SHIP', label: 'Ship', icon: 'fa-ship', defaultFare: 1800, buffer: 30 },
  { id: 'VISIT_STOP', label: 'Stop / Landmark', icon: 'fa-location-dot', defaultFare: 0, buffer: 0 },
];

const getLocalDateStr = (offsetDays = 0): string => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const addDaysToDateStr = (dateStr: string, days: number): string => {
  const base = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(base.getTime())) return getLocalDateStr(1 + days);
  base.setDate(base.getDate() + days);
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const day = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const normalizeToYMD = (val: string): string => {
  if (!val) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
  const parsed = new Date(val);
  if (Number.isNaN(parsed.getTime())) return '';
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const d = String(parsed.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const getLoggedInUserDetails = (): { name: string; mobile: string; email: string } => {
  if (typeof window === 'undefined') return { name: '', mobile: '', email: '' };
  try {
    const rawUser =
      localStorage.getItem('sart_user_session') ||
      localStorage.getItem('user') ||
      localStorage.getItem('sart_user') ||
      localStorage.getItem('userInfo') ||
      localStorage.getItem('sartUser');
    const storeRaw = localStorage.getItem('sart-storage-v2');
    const storeUser = storeRaw ? JSON.parse(storeRaw)?.state?.user : null;
    const u = rawUser ? JSON.parse(rawUser) : storeUser || {};
    return {
      name: String(u?.fullName || u?.name || u?.username || storeUser?.name || ''),
      mobile: String(u?.phone || u?.mobile || u?.phoneNumber || u?.mobileNumber || storeUser?.phone || ''),
      email: String(u?.email || storeUser?.email || ''),
    };
  } catch {
    return { name: '', mobile: '', email: '' };
  }
};

export default function TourBuilderView({
  defaultFrom = '',
  defaultTo = '',
  dateOfJourney = '',
  selectedMode,
  onModeChange,
}: {
  defaultFrom?: string;
  defaultTo?: string;
  dateOfJourney?: string;
  selectedMode?: TourMode;
  onModeChange?: (m: TourMode) => void;
}) {
  const todayStr = getLocalDateStr(0);
  const tomorrowStr = getLocalDateStr(1);
  const parsedJourneyYMD = normalizeToYMD(dateOfJourney);
  const initialStart = parsedJourneyYMD && parsedJourneyYMD > todayStr ? parsedJourneyYMD : tomorrowStr;

  const [planWindow, setPlanWindow] = useState<PlanWindow>('1_WEEK');
  const [startDate, setStartDate] = useState(initialStart);
  const [endDate, setEndDate] = useState(() => addDaysToDateStr(initialStart, 6));
  const [dateNotice, setDateNotice] = useState('');
  const [tourBookingId, setTourBookingId] = useState<string>('');
  const [shareToken, setShareToken] = useState<string>('');
  const [tourTitle, setTourTitle] = useState('Planning Trip');
  const [bookedUser, setBookedUser] = useState<{ name: string; mobile: string; email: string }>({ name: '', mobile: '', email: '' });
  const [overallStatus, setOverallStatus] = useState<'PLANNING' | 'PAYMENT_PENDING' | 'CONFIRMED'>('PLANNING');
  const [legs, setLegs] = useState<TourLeg[]>([]);
  const [holdSeconds, setHoldSeconds] = useState(0);
  const [shareCopied, setShareCopied] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Card' | 'NetBanking' | 'Wallet'>('UPI');
  const [tripType, setTripType] = useState<'single' | 'group'>('single');
  const [groupMembers, setGroupMembers] = useState<{ id: string; name: string }[]>([]);
  const [newGroupMemberName, setNewGroupMemberName] = useState('');
  const [createdGroupCode, setCreatedGroupCode] = useState<string | null>(null);
  const [groupInviteCopied, setGroupInviteCopied] = useState(false);

  const handleToggleTripType = (nextType: 'single' | 'group') => {
    setTripType(nextType);
    if (nextType === 'group' && groupMembers.length === 0) {
      const uid = getCurrentUserId();
      setGroupMembers([{ id: String(uid), name: bookedUser.name || 'You' }]);
    }
  };

  const handleAddGroupMember = () => {
    const nm = newGroupMemberName.trim();
    if (!nm) return;
    setGroupMembers((prev) => [...prev, { id: `MEM-${Date.now().toString().slice(-4)}-${prev.length + 1}`, name: nm }]);
    setNewGroupMemberName('');
  };

  const handleCreateAndCopyGroupInvite = async () => {
    let code = createdGroupCode;
    if (!code) {
      try {
        const host = groupMembers[0] || { id: 'host', name: bookedUser.name || 'You' };
        const res = await fetch('/api/groups', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: tourTitle || 'Group Tour',
            startDate,
            endDate,
            userId: host.id,
            userName: host.name,
            extraMembers: groupMembers.slice(1).map((m) => ({ userId: m.id, name: m.name })),
          }),
        });
        const data = await res.json();
        if (data.success && data.trip?.tripCode) {
          code = data.trip.tripCode;
          setCreatedGroupCode(code);
        }
      } catch { }
    }
    if (code && typeof window !== 'undefined') {
      const link = `${window.location.origin}/group-trip?group=${code}`;
      try {
        await navigator.clipboard.writeText(link);
        setGroupInviteCopied(true);
        setTimeout(() => setGroupInviteCopied(false), 2500);
      } catch { }
    }
  };

  // Add-leg form state
  const [dayNumber, setDayNumber] = useState(1);
  const [mode, setMode] = useState<TourMode>('BIKE');
  const [fromName, setFromName] = useState(defaultFrom || '');
  const [toName, setToName] = useState(defaultTo || '');
  const [startTime, setStartTime] = useState('06:00 AM');
  const [reachTime, setReachTime] = useState('09:30 AM');
  const [fare, setFare] = useState('0');
  const [selectedScheduleId, setSelectedScheduleId] = useState('');
  const formRef = useRef<HTMLFormElement>(null);

  const isManualTimingMode = mode === 'BIKE' || mode === 'AUTO' || mode === 'CAR' || mode === 'VISIT_STOP';

  const getSchedulesForMode = (m: TourMode, from: string, to: string) => {
    const f = from.trim() || 'Chennai';
    const t = to.trim() || 'Vellore';
    if (m === 'TRAIN') {
      return [
        { id: 'TRN-12673', label: `12673 · Cheran Superfast Express (${f} → ${t})`, from: f, to: t, startTime: '06:00 AM', reachTime: '08:15 AM', fare: 420 },
        { id: 'TRN-12007', label: `12007 · Shatabdi Express (${f} → ${t})`, from: f, to: t, startTime: '07:15 AM', reachTime: '09:05 AM', fare: 685 },
        { id: 'TRN-20607', label: `20607 · Vande Bharat Express (${f} → ${t})`, from: f, to: t, startTime: '05:50 AM', reachTime: '07:35 AM', fare: 940 },
        { id: 'TRN-12639', label: `12639 · Brindavan SF Express (${f} → ${t})`, from: f, to: t, startTime: '07:40 AM', reachTime: '09:50 AM', fare: 360 },
      ];
    }
    if (m === 'FLIGHT') {
      return [
        { id: 'FLT-6E6031', label: `6E-6031 · IndiGo Non-Stop (${f} → ${t})`, from: f, to: t, startTime: '08:20 AM', reachTime: '09:40 AM', fare: 3200 },
        { id: 'FLT-AI542', label: `AI-542 · Air India Express (${f} → ${t})`, from: f, to: t, startTime: '11:45 AM', reachTime: '01:05 PM', fare: 3850 },
        { id: 'FLT-UK834', label: `UK-834 · Air India Vistara (${f} → ${t})`, from: f, to: t, startTime: '05:30 PM', reachTime: '06:50 PM', fare: 4450 },
      ];
    }
    if (m === 'BUS') {
      return [
        { id: 'BUS-SETC1', label: `SETC Ultra Deluxe (${f} → ${t})`, from: f, to: t, startTime: '06:30 AM', reachTime: '10:00 AM', fare: 240 },
        { id: 'BUS-AC1', label: `State AC Sleeper / Seater (${f} → ${t})`, from: f, to: t, startTime: '09:15 AM', reachTime: '12:30 PM', fare: 410 },
        { id: 'BUS-EV1', label: `Govt Electric Intercity (${f} → ${t})`, from: f, to: t, startTime: '02:00 PM', reachTime: '05:15 PM', fare: 320 },
      ];
    }
    if (m === 'SHIP') {
      return [
        { id: 'SHP-MC1', label: `MV Corals Express Ferry (${f} → ${t})`, from: f, to: t, startTime: '07:00 AM', reachTime: '11:30 AM', fare: 1800 },
        { id: 'SHP-CS2', label: `Coastal Cruise Liner (${f} → ${t})`, from: f, to: t, startTime: '03:00 PM', reachTime: '07:45 PM', fare: 2450 },
      ];
    }
    if (m === 'METRO') {
      return [
        { id: 'MTR-L1', label: `Metro Line 1 Rapid (${f} → ${t})`, from: f, to: t, startTime: '08:00 AM', reachTime: '08:35 AM', fare: 45 },
        { id: 'MTR-L2', label: `Metro Express Corridor (${f} → ${t})`, from: f, to: t, startTime: '10:30 AM', reachTime: '11:00 AM', fare: 55 },
      ];
    }
    return [];
  };

  const maxDays = (() => {
    const diff = Math.round(
      (new Date(`${endDate}T00:00:00`).getTime() - new Date(`${startDate}T00:00:00`).getTime()) /
      (24 * 60 * 60 * 1000)
    );
    return Math.max(1, Math.min(60, Number.isNaN(diff) ? 7 : diff + 1));
  })();

  const currentLegDate = addDaysToDateStr(startDate || tomorrowStr, Math.max(0, dayNumber - 1));

  const handleStartDateChange = (nextDate: string) => {
    if (!nextDate || nextDate <= todayStr) {
      setStartDate(tomorrowStr);
      if (endDate < tomorrowStr) setEndDate(addDaysToDateStr(tomorrowStr, 6));
      setDateNotice(`Advance tour planning is only for future dates (from ${tomorrowStr} onwards, not today).`);
      return;
    }
    setDateNotice('');
    setStartDate(nextDate);
    if (endDate < nextDate) {
      setEndDate(addDaysToDateStr(nextDate, 6));
    }
    const diffDays = Math.round(
      (new Date(`${(endDate < nextDate ? addDaysToDateStr(nextDate, 6) : endDate)}T00:00:00`).getTime() -
        new Date(`${nextDate}T00:00:00`).getTime()) /
      (24 * 60 * 60 * 1000)
    );
    setPlanWindow(diffDays > 7 ? '1_MONTH' : '1_WEEK');
  };

  const handleEndDateChange = (nextEnd: string) => {
    if (!nextEnd || nextEnd < startDate) {
      setEndDate(startDate);
      setDateNotice('End date must be on or after the Start Date.');
      return;
    }
    setDateNotice('');
    setEndDate(nextEnd);
    const diffDays = Math.round(
      (new Date(`${nextEnd}T00:00:00`).getTime() - new Date(`${startDate}T00:00:00`).getTime()) /
      (24 * 60 * 60 * 1000)
    );
    if (dayNumber > diffDays + 1) setDayNumber(1);
    setPlanWindow(diffDays > 7 ? '1_MONTH' : '1_WEEK');
  };

  const handleResetForNewTour = () => {
    setOverallStatus('PLANNING');
    setLegs([]);
    setTourBookingId('');
    setShareToken('');
    setHoldSeconds(0);
    setStartDate(tomorrowStr);
    setEndDate(addDaysToDateStr(tomorrowStr, 6));
    setDayNumber(1);
    setFromName(defaultFrom || '');
    setToName(defaultTo || '');
    setDateNotice('');
  };

  const ensureTourCreated = async (win: PlanWindow, title: string, sDate: string): Promise<string> => {
    if (tourBookingId) return tourBookingId;
    try {
      const res = await fetch('/api/tours', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: getCurrentUserId(),
          tourTitle: title,
          planWindow: win,
          startDate: sDate,
        }),
      });
      if (res.ok) {
        const d = await res.json();
        if (d.data?.tourBookingId) {
          const tripId = String(d.data.tourBookingId).replace(/^TOUR-/, 'TRIP-');
          setTourBookingId(tripId);
          setShareToken(d.data.shareToken || d.data.tourBookingId);
          return d.data.tourBookingId;
        }
      }
    } catch { }
    const fallbackId = `TRIP-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
    setTourBookingId(fallbackId);
    setShareToken(fallbackId);
    return fallbackId;
  };

  useEffect(() => {
    setBookedUser(getLoggedInUserDetails());
  }, []);

  useEffect(() => {
    if (defaultFrom) setFromName(defaultFrom);
  }, [defaultFrom]);

  useEffect(() => {
    if (defaultTo) setToName(defaultTo);
  }, [defaultTo]);

  useEffect(() => {
    if (selectedMode && selectedMode !== mode) {
      handleModePick(selectedMode);
    }
  }, [selectedMode]);

  useEffect(() => {
    if (overallStatus !== 'PAYMENT_PENDING' || holdSeconds <= 0) return;
    const t = setInterval(() => {
      setHoldSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [overallStatus, holdSeconds]);

  const handlePlanWindowSwitch = (win: PlanWindow) => {
    if (overallStatus !== 'PLANNING') return;
    setPlanWindow(win);
    if (dayNumber > (win === '1_MONTH' ? 30 : 7)) setDayNumber(1);
  };

  const handleModePick = (nextMode: TourMode) => {
    setMode(nextMode);
    const meta = MODE_OPTIONS.find((m) => m.id === nextMode);
    if (nextMode === 'VISIT_STOP' && fromName) {
      setToName(fromName);
      setFare('0');
      setSelectedScheduleId('');
      return;
    }
    const schedules = getSchedulesForMode(nextMode, fromName, toName);
    if (schedules.length > 0) {
      const first = schedules[0];
      setSelectedScheduleId(first.id);
      setStartTime(first.startTime);
      setReachTime(first.reachTime);
      setFare(String(first.fare));
    } else if (nextMode === 'BIKE' || nextMode === 'AUTO' || nextMode === 'CAR') {
      setSelectedScheduleId('');
      setFare('0');
    } else {
      setSelectedScheduleId('');
      setFare(String(meta?.defaultFare ?? 0));
    }
  };

  const handleScheduleSelect = (scheduleId: string) => {
    setSelectedScheduleId(scheduleId);
    const schedules = getSchedulesForMode(mode, fromName, toName);
    const chosen = schedules.find((s) => s.id === scheduleId);
    if (chosen) {
      setFromName(chosen.from);
      setToName(chosen.to);
      setStartTime(chosen.startTime);
      setReachTime(chosen.reachTime);
      setFare(String(chosen.fare));
    }
  };

  const handleAddLeg = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedFrom = (fromName || defaultFrom || 'Origin').trim();
    const resolvedTo = (toName || defaultTo || (mode === 'VISIT_STOP' ? resolvedFrom : 'Destination')).trim();
    const meta = MODE_OPTIONS.find((m) => m.id === mode);

    const legPayload = {
      dayNumber,
      mode,
      fromName: resolvedFrom,
      toName: resolvedTo,
      startTime: startTime.trim() || '06:00 AM',
      reachTime: reachTime.trim() || '09:30 AM',
      fare: mode === 'VISIT_STOP' ? 0 : Math.max(0, Number(fare || 0)),
      bufferMinutes: meta?.buffer ?? 15,
    };

    setLegs((prev) => [
      ...prev,
      { id: `LEG-${Date.now()}`, legOrder: prev.length + 1, ...legPayload, bookingStatus: 'PLANNED' },
    ]);

    setFromName(legPayload.toName);
    setToName(defaultTo || '');
    setStartTime(legPayload.reachTime);
  };

  const handleAddRideLegFromMap = (info: {
    fromName: string;
    toName: string;
    fare: number;
    vehicleLabel: string;
    distanceText?: string;
    durationText?: string;
  }) => {
    const meta = MODE_OPTIONS.find((m) => m.id === mode);
    const legPayload = {
      dayNumber,
      mode,
      fromName: info.fromName,
      toName: info.toName,
      startTime: startTime.trim() || '06:00 AM',
      reachTime: reachTime.trim() || '09:30 AM',
      fare: Math.max(0, Number(info.fare || 0)),
      bufferMinutes: meta?.buffer ?? 10,
    };

    setLegs((prev) => [
      ...prev,
      { id: `LEG-${Date.now()}`, legOrder: prev.length + 1, ...legPayload, bookingStatus: 'PLANNED' },
    ]);
    setFromName(info.toName);
    setToName(defaultTo || '');
    setStartTime(legPayload.reachTime);
  };

  const handleRemoveLeg = async (id: string) => {
    if (tourBookingId) {
      fetch(`/api/tours/${encodeURIComponent(tourBookingId)}/legs/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }).catch(() => null);
    }
    setLegs((prev) =>
      prev
        .filter((l) => l.id !== id)
        .map((l, idx) => ({ ...l, legOrder: idx + 1 }))
    );
  };

  const isPerPersonTicketMode = (m: TourMode) =>
    m === 'TRAIN' || m === 'BUS' || m === 'FLIGHT' || m === 'METRO' || m === 'SHIP' || m === 'BIKE';

  const getLegMultiplier = (m: TourMode, tType: 'single' | 'group', membersCount: number) => {
    if (m === 'VISIT_STOP' || tType !== 'group' || membersCount <= 1) return 1;
    if (m === 'AUTO') return Math.ceil(membersCount / 3); // Max 3 passengers per auto
    if (isPerPersonTicketMode(m)) return membersCount;
    return 1;
  };

  const getEffectiveLegFare = (leg: TourLeg, tType: 'single' | 'group', membersCount: number) => {
    if (leg.mode === 'VISIT_STOP') return 0;
    const base = Number(leg.fare || 0);
    return base * getLegMultiplier(leg.mode, tType, membersCount);
  };

  const formatExactSplit = (total: number, count: number) => {
    if (count <= 0) return '0';
    const raw = total / count;
    return Number.isInteger(raw)
      ? raw.toLocaleString('en-IN')
      : raw.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const memberCount = tripType === 'group' ? Math.max(1, groupMembers.length) : 1;
  const payableLegs = legs.filter((l) => l.mode !== 'VISIT_STOP');
  const visitStopsCount = legs.filter((l) => l.mode === 'VISIT_STOP').length;
  const totalFare = payableLegs.reduce((sum, l) => sum + getEffectiveLegFare(l, tripType, memberCount), 0);

  const handleFinalizeCheckout = async () => {
    if (legs.length === 0) return;
    setLegs((prev) => prev.map((l) => ({ ...l, bookingStatus: 'HELD' })));
    setOverallStatus('PAYMENT_PENDING');
    setHoldSeconds(120);

    const activeTourId = await ensureTourCreated(planWindow, tourTitle, startDate);
    if (activeTourId) {
      for (const leg of legs) {
        try {
          await fetch(`/api/tours/${encodeURIComponent(activeTourId)}/legs`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              dayNumber: leg.dayNumber,
              mode: leg.mode,
              fromName: leg.fromName,
              toName: leg.toName,
              startTime: leg.startTime,
              reachTime: leg.reachTime,
              fare: leg.fare,
              bufferMinutes: leg.bufferMinutes,
            }),
          });
        } catch { }
      }
      fetch(`/api/tours/${encodeURIComponent(activeTourId)}/checkout/initiate`, {
        method: 'POST',
      }).catch(() => null);
    }
  };

  const saveTourToUserBookings = (confirmedLegs: TourLeg[], activeTourId: string) => {
    const uid = getCurrentUserId();
    const first = confirmedLegs[0];
    const last = confirmedLegs[confirmedLegs.length - 1];
    const total = confirmedLegs.reduce((sum, l) => sum + getEffectiveLegFare(l, tripType, memberCount), 0);

    const record = {
      id: activeTourId,
      userId: uid,
      passengerName: bookedUser.name || 'Traveler',
      passengerPhone: bookedUser.mobile || '',
      passengerEmail: bookedUser.email || '',
      title: `${tourTitle} (${confirmedLegs.length} Legs)`,
      number: activeTourId,
      type: 'Tour',
      pnr: activeTourId,
      bookingId: activeTourId,
      source: first?.fromName || 'Origin',
      sourceCode: (first?.fromName || 'ORG').slice(0, 3).toUpperCase(),
      sourceTime: first?.startTime || '06:00 AM',
      sourceDate: startDate,
      destination: last?.toName || 'Destination',
      destinationCode: (last?.toName || 'DST').slice(0, 3).toUpperCase(),
      destinationTime: last?.reachTime || '09:00 PM',
      destinationDate: endDate,
      duration: `${maxDays} Days Trip`,
      seatStatus: `Confirmed (${confirmedLegs.length} Legs)`,
      statusBadge: 'CNF',
      statusText: 'Trip Confirmed',
      price: total,
      cost: total,
      paymentMethod,
      extraData: JSON.stringify({
        tripId: activeTourId,
        tourBookingId: activeTourId,
        shareToken: shareToken || activeTourId,
        planWindow,
        startDate,
        endDate,
        bookedUser,
        legs: confirmedLegs,
        fare: total,
      }),
      isActive: true,
      isCancelled: false,
    };

    if (typeof window !== 'undefined') {
      try {
        const userKey = `sart_global_bookings_${uid}`;
        const perUser = JSON.parse(localStorage.getItem(userKey) || '[]');
        const nextUser = [record, ...(Array.isArray(perUser) ? perUser.filter((b: any) => b.bookingId !== activeTourId) : [])];
        localStorage.setItem(userKey, JSON.stringify(nextUser));

        const shared = JSON.parse(localStorage.getItem('sart_global_bookings') || '[]');
        const nextShared = [record, ...(Array.isArray(shared) ? shared.filter((b: any) => b.bookingId !== activeTourId) : [])];
        localStorage.setItem('sart_global_bookings', JSON.stringify(nextShared));
      } catch { }
    }

    bookingsApiClient
      .createBooking({
        title: record.title,
        type: 'tour',
        subType: planWindow,
        cost: total,
        pickupLoc: record.source,
        dropLoc: record.destination,
        details: `${activeTourId} | ${confirmedLegs.length} Legs | ${startDate} → ${endDate}`,
        extraData: record.extraData,
      })
      .catch(() => null);
  };

  const syncGroupTripBooking = async (confirmedLegs: TourLeg[]) => {
    if (tripType !== 'group') return;
    try {
      const hostUserId = getCurrentUserId();
      const hostName = groupMembers[0]?.name || bookedUser.name || 'You';
      let gCode = createdGroupCode;
      if (!gCode) {
        const gRes = await fetch('/api/groups', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: tourTitle || 'Group Tour',
            startDate,
            endDate,
            userId: hostUserId,
            userName: hostName,
            extraMembers: groupMembers.slice(1).map((m) => ({ userId: m.id, name: m.name })),
          }),
        });
        const gData = await gRes.json();
        if (gData.success && gData.trip?.tripCode) {
          gCode = gData.trip.tripCode;
          setCreatedGroupCode(gCode);
        }
      }
      if (gCode) {
        const pIds = [hostUserId, ...groupMembers.slice(1).map((m) => m.id)];
        for (const l of confirmedLegs) {
          const effFare = getEffectiveLegFare(l, tripType, memberCount);
          if (effFare > 0) {
            const mult = getLegMultiplier(l.mode, tripType, memberCount);
            const multTag = mult > 1 ? ` × ${mult}${l.mode === 'AUTO' ? ' autos' : ''}` : '';
            const category =
              l.mode === 'TRAIN' || l.mode === 'BUS' || l.mode === 'FLIGHT'
                ? l.mode
                : l.mode === 'BIKE' || l.mode === 'AUTO' || l.mode === 'CAR'
                  ? 'CAB'
                  : 'OTHER';
            await fetch(`/api/groups/${encodeURIComponent(gCode)}`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                action: 'ADD_EXPENSE',
                userId: hostUserId,
                title: `Day ${l.dayNumber} · ${l.fromName} → ${l.toName} (${l.mode}${multTag})`,
                category,
                totalAmount: effFare,
                paidByUserId: hostUserId,
                splitType: 'EQUAL',
                participants: pIds,
              }),
            });
          }
        }
      }
    } catch { }
  };

  const handleConfirmSinglePayment = async () => {
    const payRef = `PAY-${Date.now()}`;
    if (tourBookingId) {
      try {
        const res = await fetch(`/api/tours/${encodeURIComponent(tourBookingId)}/checkout/confirm`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ paymentRefId: payRef, paymentStatus: 'SUCCESS' }),
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.data?.legs) && data.data.legs.length > 0) {
            setLegs(data.data.legs);
            setOverallStatus('CONFIRMED');
            setHoldSeconds(0);
            saveTourToUserBookings(data.data.legs, tourBookingId);
            await syncGroupTripBooking(data.data.legs);
            return;
          }
        }
      } catch { }
    }

    const confirmed = legs.map((l) => ({
      ...l,
      bookingStatus: 'CONFIRMED' as const,
      bookingRef: l.mode === 'VISIT_STOP' ? 'STAY-STOP' : `${l.mode}-${Math.floor(100000 + Math.random() * 900000)}`,
    }));
    setLegs(confirmed);
    setOverallStatus('CONFIRMED');
    setHoldSeconds(0);
    saveTourToUserBookings(confirmed, tourBookingId || `TRIP-${Date.now()}`);
    await syncGroupTripBooking(confirmed);
  };

  const handleDownloadUnifiedTicket = () => {
    const rows = legs
      .map((l) => {
        const effFare = getEffectiveLegFare(l, tripType, memberCount);
        const mult = getLegMultiplier(l.mode, tripType, memberCount);
        const fareLabel =
          mult > 1 && l.fare > 0
            ? `₹${effFare} (₹${l.fare} × ${mult}${l.mode === 'AUTO' ? ' autos' : ''})`
            : `₹${effFare}`;
        return `<tr><td style="padding:8px;border:1px solid #cbd5e1;">Day ${l.dayNumber} • Leg ${l.legOrder}</td><td style="padding:8px;border:1px solid #cbd5e1;">${l.mode}</td><td style="padding:8px;border:1px solid #cbd5e1;">${l.fromName} → ${l.toName}</td><td style="padding:8px;border:1px solid #cbd5e1;">${l.startTime} - ${l.reachTime}</td><td style="padding:8px;border:1px solid #cbd5e1;">${l.bookingRef || l.bookingStatus}</td><td style="padding:8px;border:1px solid #cbd5e1;">${fareLabel}</td></tr>`;
      })
      .join('');
    const perPersonShare = formatExactSplit(totalFare, memberCount);
    const groupSection =
      tripType === 'group' && groupMembers.length > 0
        ? `<h3 style="margin-top:20px;">Per-Person Confirmed Price (${groupMembers.length} Travelers)</h3><ul>${groupMembers
          .map((m, mIdx) => `<li><strong>${m.name}</strong> (${mIdx === 0 ? 'HOST' : 'MEMBER'}): ₹${perPersonShare}</li>`)
          .join('')}</ul>`
        : '';
    const userLine = `Booked By: ${bookedUser.name || 'Traveler'}${bookedUser.mobile ? ` | Mobile: ${bookedUser.mobile}` : ''}${bookedUser.email ? ` | Email: ${bookedUser.email}` : ''}`;
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>${tourBookingId}</title></head><body style="font-family:Arial,sans-serif;padding:24px;"><h2>${tourTitle} (Trip ID: ${tourBookingId})</h2><p>${userLine}</p><p>${startDate} → ${endDate} (${maxDays} Days) | Total Paid: ₹${totalFare}</p><table style="width:100%;border-collapse:collapse;"><thead><tr><th style="padding:8px;border:1px solid #cbd5e1;text-align:left;">Day/Leg</th><th style="padding:8px;border:1px solid #cbd5e1;text-align:left;">Mode</th><th style="padding:8px;border:1px solid #cbd5e1;text-align:left;">Route</th><th style="padding:8px;border:1px solid #cbd5e1;text-align:left;">Timings</th><th style="padding:8px;border:1px solid #cbd5e1;text-align:left;">Ref</th><th style="padding:8px;border:1px solid #cbd5e1;text-align:left;">Fare</th></tr></thead><tbody>${rows}</tbody></table>${groupSection}</body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SART_Trip_Ticket_${tourBookingId}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getModeMeta = (m: TourMode) => MODE_OPTIONS.find((opt) => opt.id === m) || MODE_OPTIONS[0];

  const routeSummary =
    legs.length > 0
      ? [legs[0].fromName, ...legs.map((l) => l.toName)].join(' → ')
      : `${fromName || 'Origin'} → ${toName || 'Destination'}`;

  return (
    <div style={{ maxWidth: '1260px', margin: '12px auto 36px', padding: '0 14px' }}>
      {overallStatus === 'CONFIRMED' ? (
        /* POST-BOOKING CONFIRMED UI (Distinct from Planning UI) */
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '18px', padding: '22px 24px', boxShadow: '0 4px 16px rgba(15,23,42,0.06)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', paddingBottom: '16px', borderBottom: '1px solid #f1f5f9' }}>
            <div>
              <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 700 }}>
                Trip ID: <strong style={{ color: '#2a1373' }}>{tourBookingId}</strong> • Scheduled Future Trip ({startDate} → {endDate})
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginTop: '4px' }}>
                <h2 style={{ margin: 0, fontSize: '21px', fontWeight: 800, color: '#0f172a' }}>{tourTitle}</h2>
                <span style={{ padding: '3px 10px', borderRadius: '9999px', background: '#dcfce7', color: '#166534', fontSize: '11px', fontWeight: 800 }}>
                  CONFIRMED
                </span>
              </div>
              <div style={{ fontSize: '12.5px', color: '#475569', marginTop: '4px', fontWeight: 600 }}>
                Booked By: <strong>{bookedUser.name || 'Traveler'}</strong>
                {bookedUser.mobile ? ` • ${bookedUser.mobile}` : ''}
                {bookedUser.email ? ` • ${bookedUser.email}` : ''}
              </div>
              <div style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>{routeSummary}</div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <div style={{ textAlign: 'right', marginRight: '6px' }}>
                <div style={{ fontSize: '18px', fontWeight: 900, color: '#0f172a' }}>Total Paid: ₹{totalFare.toLocaleString('en-IN')}</div>
                <div style={{ fontSize: '11px', color: '#64748b' }}>All-in-One Single Payment ({paymentMethod})</div>
              </div>
              <button
                type="button"
                onClick={handleDownloadUnifiedTicket}
                style={{ padding: '9px 15px', borderRadius: '10px', border: 'none', background: '#2a1373', color: '#ffffff', fontSize: '12.5px', fontWeight: 700, cursor: 'pointer' }}
              >
                <i className="fa-solid fa-download" style={{ marginRight: '6px' }} />
                Download Unified Ticket
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(`${window.location.origin}/track/tour/${shareToken || tourBookingId}`);
                  setShareCopied(true);
                  setTimeout(() => setShareCopied(false), 2500);
                }}
                style={{ padding: '9px 15px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontSize: '12.5px', fontWeight: 700, cursor: 'pointer' }}
              >
                <i className="fa-solid fa-share-nodes" style={{ marginRight: '6px' }} />
                {shareCopied ? 'Copied!' : 'Share Live Tracking Link'}
              </button>
              <button
                type="button"
                onClick={handleResetForNewTour}
                style={{ padding: '9px 14px', borderRadius: '10px', border: '1px solid #e2e8f0', background: '#f8fafc', color: '#2a1373', fontSize: '12.5px', fontWeight: 700, cursor: 'pointer' }}
              >
                + Plan Another Tour
              </button>
            </div>
          </div>

          {/* Confirmed Vertical Timeline */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '18px' }}>
            {legs.map((leg, idx) => {
              const meta = getModeMeta(leg.mode);
              const isVisit = leg.mode === 'VISIT_STOP';
              const legDate = addDaysToDateStr(startDate, Math.max(0, leg.dayNumber - 1));
              return (
                <div key={leg.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', position: 'relative' }}>
                  {idx < legs.length - 1 && (
                    <div style={{ position: 'absolute', left: '24px', top: '52px', bottom: '-16px', width: '2px', background: '#e2e8f0' }} />
                  )}
                  <div
                    style={{
                      width: '48px',
                      height: '52px',
                      borderRadius: '10px',
                      border: isVisit ? '1px solid #fed7aa' : '1px solid #cbd5e1',
                      background: isVisit ? '#fff7ed' : '#f8fafc',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      color: isVisit ? '#c2410c' : '#2a1373',
                      gap: '2px',
                    }}
                  >
                    <i className={`fa-solid ${meta.icon}`} style={{ fontSize: '15px' }} />
                    <span style={{ fontSize: '9px', fontWeight: 700, textAlign: 'center', lineHeight: 1.1 }}>
                      {isVisit ? 'Stop' : meta.label.split(' ')[0]}
                    </span>
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 600 }}>
                      {isVisit ? 'Stop — VISIT / SIGHTSEEING STOP' : `Leg ${leg.legOrder} — ${leg.mode}`} ({leg.startTime} - {leg.reachTime}) • Day {leg.dayNumber} ({legDate})
                    </div>
                    <div style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a', marginTop: '2px' }}>
                      {leg.fromName} → {leg.toName}
                    </div>
                    <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                      Start: {leg.startTime} • Reach: {leg.reachTime} • Reference: <strong>{leg.bookingRef || 'CONFIRMED'}</strong> •{' '}
                      {isVisit ? (
                        'Free'
                      ) : (
                        <>
                          ₹{getEffectiveLegFare(leg, tripType, memberCount).toLocaleString('en-IN')}
                          {(() => {
                            const mult = getLegMultiplier(leg.mode, tripType, memberCount);
                            return mult > 1 && leg.fare > 0
                              ? ` (₹${leg.fare.toLocaleString('en-IN')} × ${mult}${leg.mode === 'AUTO' ? ' autos' : ''})`
                              : '';
                          })()}
                        </>
                      )}
                    </div>
                  </div>

                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '4px 10px',
                      borderRadius: '9999px',
                      border: '1px solid #86efac',
                      background: '#ecfdf5',
                      color: '#15803d',
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                    }}
                  >
                    Confirmed • {idx === legs.length - 1 ? 'Final Destination' : `${leg.bufferMinutes} min buffer`}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Post-Confirmation Per-Person Price Breakdown for Group Trips */}
          {tripType === 'group' && groupMembers.length > 0 && (
            <div style={{ marginTop: '22px', paddingTop: '18px', borderTop: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>
                    Per-Person Confirmed Price ({groupMembers.length} {groupMembers.length === 1 ? 'Traveler' : 'Travelers'})
                  </h3>
                  <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                    Each member&apos;s individual share after confirming all {payableLegs.length} {payableLegs.length === 1 ? 'leg' : 'legs'}
                  </div>
                </div>
                {createdGroupCode && (
                  <span style={{ fontSize: '11.5px', fontWeight: 800, color: '#FF5201', background: '#fff7ed', border: '1px solid #fed7aa', padding: '4px 10px', borderRadius: '9999px' }}>
                    {createdGroupCode}
                  </span>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '10px' }}>
                {groupMembers.map((member, mIdx) => {
                  const perPersonTotal = formatExactSplit(totalFare, memberCount);
                  const memberRole = mIdx === 0 ? 'HOST' : 'MEMBER';
                  return (
                    <div
                      key={member.id}
                      style={{
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderRadius: '12px',
                        padding: '12px 14px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '10px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                        <span
                          style={{
                            width: '30px',
                            height: '30px',
                            borderRadius: '9999px',
                            background: '#2a1373',
                            color: '#ffffff',
                            fontSize: '12px',
                            fontWeight: 800,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {member.name.charAt(0).toUpperCase()}
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {member.name}
                          </div>
                          <div style={{ fontSize: '10.5px', fontWeight: 700, color: memberRole === 'HOST' ? '#FF5201' : '#64748b' }}>
                            {memberRole} • Confirmed
                          </div>
                        </div>
                      </div>
                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <div style={{ fontSize: '16px', fontWeight: 900, color: '#2a1373' }}>
                          ₹{perPersonTotal}
                        </div>
                        <div style={{ fontSize: '10px', color: '#15803d', fontWeight: 700 }}>Per Person</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT SIDE: Planning UI (Before the Plan to Start the Trip — Future Dates Only) */}
          <div className="lg:col-span-8 space-y-4">
            {/* Top Tour Header */}
            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '18px 20px', boxShadow: '0 1px 3px rgba(15,23,42,0.04)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <input
                      type="text"
                      value={tourTitle}
                      onChange={(e) => setTourTitle(e.target.value)}
                      disabled={overallStatus !== 'PLANNING'}
                      style={{ fontSize: '17px', fontWeight: 800, color: '#0f172a', border: 'none', outline: 'none', background: 'transparent', width: 'auto', minWidth: '210px' }}
                    />
                    <span style={{ fontSize: '11px', fontWeight: 700, color: '#475569' }}>
                      Status:{' '}
                      <span
                        style={{
                          padding: '3px 10px',
                          borderRadius: '9999px',
                          background: overallStatus === 'PAYMENT_PENDING' ? '#fef3c7' : '#e0f2fe',
                          color: overallStatus === 'PAYMENT_PENDING' ? '#92400e' : '#0369a1',
                          fontWeight: 800,
                        }}
                      >
                        {overallStatus}
                      </span>
                    </span>
                  </div>
                </div>

                {/* Single vs Group Trip Toggle */}
                <div style={{ display: 'inline-flex', alignItems: 'center', background: '#f1f5f9', borderRadius: '9999px', padding: '3px', gap: '3px' }}>
                  <button
                    type="button"
                    disabled={overallStatus !== 'PLANNING'}
                    onClick={() => handleToggleTripType('single')}
                    style={{
                      border: 'none',
                      borderRadius: '9999px',
                      padding: '5px 14px',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: overallStatus === 'PLANNING' ? 'pointer' : 'default',
                      background: tripType === 'single' ? '#2a1373' : 'transparent',
                      color: tripType === 'single' ? '#ffffff' : '#475569',
                    }}
                  >
                    Single
                  </button>
                  <button
                    type="button"
                    disabled={overallStatus !== 'PLANNING'}
                    onClick={() => handleToggleTripType('group')}
                    style={{
                      border: 'none',
                      borderRadius: '9999px',
                      padding: '5px 14px',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: overallStatus === 'PLANNING' ? 'pointer' : 'default',
                      background: tripType === 'group' ? '#FF5201' : 'transparent',
                      color: tripType === 'group' ? '#ffffff' : '#475569',
                    }}
                  >
                    Group Trip
                  </button>
                </div>
              </div>

              {/* Dual Calendar Bar: Start Date & End Date (Future Dates Only) */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginTop: '14px', paddingTop: '12px', borderTop: '1px solid #f1f5f9' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#475569' }}>
                  <span style={{ fontWeight: 700, color: '#0f172a' }}>Start Date:</span>
                  <input
                    type="date"
                    min={tomorrowStr}
                    value={startDate}
                    disabled={overallStatus !== 'PLANNING'}
                    onChange={(e) => handleStartDateChange(e.target.value)}
                    style={{ border: '1px solid #cbd5e1', borderRadius: '8px', padding: '5px 10px', fontSize: '12px', fontWeight: 600 }}
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#475569' }}>
                  <span style={{ fontWeight: 700, color: '#0f172a' }}>End Date:</span>
                  <input
                    type="date"
                    min={startDate}
                    value={endDate}
                    disabled={overallStatus !== 'PLANNING'}
                    onChange={(e) => handleEndDateChange(e.target.value)}
                    style={{ border: '1px solid #cbd5e1', borderRadius: '8px', padding: '5px 10px', fontSize: '12px', fontWeight: 600 }}
                  />
                  <span style={{ background: '#f1f5f9', color: '#2a1373', fontWeight: 700, padding: '4px 10px', borderRadius: '9999px', fontSize: '11.5px' }}>
                    {maxDays} {maxDays === 1 ? 'Day' : 'Days'}
                  </span>
                </div>
              </div>
              {dateNotice && (
                <div style={{ marginTop: '8px', fontSize: '11.5px', fontWeight: 700, color: '#b45309', background: '#fef3c7', padding: '6px 10px', borderRadius: '8px' }}>
                  {dateNotice}
                </div>
              )}

              {/* Group Trip Members & Invite Bar (shown when Group Trip is selected) */}
              {tripType === 'group' && (
                <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #f1f5f9', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <span style={{ fontSize: '12px', fontWeight: 800, color: '#2a1373' }}>
                      Group Members ({groupMembers.length}) {createdGroupCode ? `• ${createdGroupCode}` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={handleCreateAndCopyGroupInvite}
                      style={{
                        border: '1px solid #cbd5e1',
                        borderRadius: '8px',
                        background: '#f8fafc',
                        color: '#2a1373',
                        padding: '5px 10px',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {groupInviteCopied ? 'Copied Invite Link!' : createdGroupCode ? `Copy Invite (${createdGroupCode})` : '+ Invite Link'}
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
                    {groupMembers.map((m, mIdx) => (
                      <span
                        key={m.id}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          background: '#f1f5f9',
                          borderRadius: '9999px',
                          padding: '4px 10px',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          color: '#0f172a',
                        }}
                      >
                        <span>{m.name}</span>
                        {mIdx === 0 ? (
                          <span style={{ fontSize: '9.5px', color: '#FF5201', fontWeight: 800 }}>HOST</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setGroupMembers((prev) => prev.filter((x) => x.id !== m.id))}
                            style={{ border: 'none', background: 'transparent', color: '#64748b', cursor: 'pointer', fontWeight: 800, padding: 0 }}
                          >
                            ×
                          </button>
                        )}
                      </span>
                    ))}
                    {overallStatus === 'PLANNING' && (
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginLeft: 'auto' }}>
                        <input
                          type="text"
                          value={newGroupMemberName}
                          onChange={(e) => setNewGroupMemberName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddGroupMember();
                            }
                          }}
                          placeholder="Add person name..."
                          style={{ border: '1px solid #cbd5e1', borderRadius: '8px', padding: '4px 10px', fontSize: '11.5px', width: '150px' }}
                        />
                        <button
                          type="button"
                          onClick={handleAddGroupMember}
                          style={{ border: 'none', borderRadius: '8px', background: '#2a1373', color: '#ffffff', padding: '5px 10px', fontSize: '11.5px', fontWeight: 700, cursor: 'pointer' }}
                        >
                          + Add
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Add Leg Form (in PLANNING) */}
            {overallStatus === 'PLANNING' && (
              <form
                ref={formRef}
                onSubmit={handleAddLeg}
                style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '16px 20px' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#0f172a' }}>
                      + Add Leg {legs.length + 1} ({isManualTimingMode ? 'Timings & Fare' : 'Select Service Schedule'})
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '12px', color: '#475569' }}>
                      Date: <strong style={{ color: '#0f172a' }}>{currentLegDate}</strong>
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontSize: '12px', fontWeight: 700, color: '#475569' }}>Day:</span>
                      <select
                        value={dayNumber}
                        onChange={(e) => setDayNumber(Number(e.target.value))}
                        style={{ border: '1px solid #cbd5e1', borderRadius: '8px', padding: '4px 10px', fontSize: '12px', fontWeight: 700, color: '#2a1373' }}
                      >
                        {Array.from({ length: maxDays }, (_, idx) => idx + 1).map((d) => (
                          <option key={d} value={d}>Day {d}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Show inline mode pills only when standalone (not controlled by top TrainSearchBar) */}
                {!selectedMode && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' }}>
                    {MODE_OPTIONS.map((m) => {
                      const active = mode === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => handleModePick(m.id)}
                          style={{
                            padding: '5px 11px',
                            borderRadius: '8px',
                            border: active ? '1.5px solid #2a1373' : '1px solid #cbd5e1',
                            background: active ? '#2a1373' : '#ffffff',
                            color: active ? '#ffffff' : '#334155',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                          }}
                        >
                          <i className={`fa-solid ${m.icon}`} />
                          <span>{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* From / To Inputs (only shown in standalone /tours page; hidden when top TrainSearchBar provides Source/Destination) */}
                {!selectedMode && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                    <div>
                      <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: '#64748b', marginBottom: '4px', textTransform: 'uppercase' }}>From</label>
                      <input type="text" required value={fromName} onChange={(e) => setFromName(e.target.value)} placeholder="From Location" style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 10px', fontSize: '12.5px' }} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: '#64748b', marginBottom: '4px', textTransform: 'uppercase' }}>To</label>
                      <input type="text" required value={toName} onChange={(e) => setToName(e.target.value)} placeholder="To Location" style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 10px', fontSize: '12.5px' }} />
                    </div>
                  </div>
                )}

                {isManualTimingMode ? (
                  /* Manual Start Time / Reach Time ONLY for Bike, Auto, Car (and Stop); Fare is read-only */
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                    <div>
                      <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: '#64748b', marginBottom: '4px', textTransform: 'uppercase' }}>Start Time</label>
                      <input type="text" value={startTime} onChange={(e) => setStartTime(e.target.value)} placeholder="06:00 AM" style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 10px', fontSize: '12.5px' }} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: '#64748b', marginBottom: '4px', textTransform: 'uppercase' }}>Reach Time</label>
                      <input type="text" value={reachTime} onChange={(e) => setReachTime(e.target.value)} placeholder="09:30 AM" style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 10px', fontSize: '12.5px' }} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: '#64748b', marginBottom: '4px', textTransform: 'uppercase' }}>Fare (Fixed)</label>
                      <div
                        style={{
                          width: '100%',
                          border: '1px solid #e2e8f0',
                          background: '#f8fafc',
                          borderRadius: '8px',
                          padding: '8px 10px',
                          fontSize: '13px',
                          fontWeight: 800,
                          color: '#2a1373',
                          userSelect: 'none',
                        }}
                      >
                        {mode === 'VISIT_STOP' ? 'Free' : `₹${Number(fare || 0).toLocaleString('en-IN')}`}
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={(mode === 'BIKE' || mode === 'AUTO' || mode === 'CAR') && Number(fare || 0) <= 0}
                      style={{
                        border: 'none',
                        borderRadius: '8px',
                        background: (mode === 'BIKE' || mode === 'AUTO' || mode === 'CAR') && Number(fare || 0) <= 0 ? '#cbd5e1' : '#2a1373',
                        color: '#ffffff',
                        fontWeight: 700,
                        fontSize: '12.5px',
                        cursor: (mode === 'BIKE' || mode === 'AUTO' || mode === 'CAR') && Number(fare || 0) <= 0 ? 'not-allowed' : 'pointer',
                        padding: '9px 12px',
                      }}
                    >
                      + Add Leg
                    </button>
                  </div>
                ) : (
                  /* Schedule Picker for Train, Flight, Ship, Bus, Metro (auto-fills From/To/Time/Fare) */
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'flex-end' }}>
                    <div style={{ flex: '1 1 320px', minWidth: 0 }}>
                      <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 900, color: '#64748b', marginBottom: '4px', textTransform: 'uppercase' }}>
                        Select {getModeMeta(mode).label} (Auto-fills From, To, Departure &amp; Arrival Timings)
                      </label>
                      <select
                        value={selectedScheduleId}
                        onChange={(e) => handleScheduleSelect(e.target.value)}
                        style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '9px 12px', fontSize: '12.5px', fontWeight: 600, color: '#0f172a', background: '#f8fafc' }}
                      >
                        {getSchedulesForMode(mode, fromName, toName).map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label} • {s.startTime} → {s.reachTime} • ₹{s.fare}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="submit"
                      style={{ border: 'none', borderRadius: '8px', background: '#2a1373', color: '#ffffff', fontWeight: 700, fontSize: '12.5px', cursor: 'pointer', padding: '10px 18px', flexShrink: 0, whiteSpace: 'nowrap' }}
                    >
                      + Add Leg
                    </button>
                  </div>
                )}

                <div style={{ marginTop: '10px', fontSize: '11px', color: '#64748b' }}>
                  <i className="fa-solid fa-circle-info" style={{ marginRight: '5px', color: '#2a1373' }} />
                  {isManualTimingMode
                    ? 'Custom start & reach time selection is enabled for Bikes, Autos, Cars, and Stops.'
                    : `Selected ${getModeMeta(mode).label} timing: ${startTime} → ${reachTime} • Fare: ₹${fare}`}
                </div>

                {(mode === 'BIKE' || mode === 'AUTO' || mode === 'CAR') && (
                  <div style={{ marginTop: '16px', paddingTop: '14px', borderTop: '1px solid #e2e8f0' }}>
                    <RideBookingView
                      mode={mode.toLowerCase() as 'bike' | 'auto' | 'car'}
                      sourceLocation={fromName || defaultFrom}
                      destinationLocation={toName || defaultTo}
                      onSourceChange={setFromName}
                      onDestinationChange={setToName}
                      onTourEstimateChange={(info) => {
                        if (info.fromName) setFromName(info.fromName);
                        if (info.toName) setToName(info.toName);
                        setFare(info.distanceKm !== null && info.fare > 0 ? String(info.fare) : '0');
                      }}
                    />
                  </div>
                )}
              </form>
            )}

            {/* Vertical Timeline Cards (Image 2 Exact Style) */}
            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '18px 20px' }}>
              {legs.length === 0 ? (
                <div style={{ padding: '32px', textAlign: 'center', color: '#64748b', fontSize: '13px', border: '1px dashed #cbd5e1', borderRadius: '12px' }}>
                  Add your first leg above (Train, Bike, Auto, Car, Bus, Metro, Flight, Ship, or Stop / Landmark) to build your travel route.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {legs.map((leg, idx) => {
                    const meta = getModeMeta(leg.mode);
                    const isVisit = leg.mode === 'VISIT_STOP';
                    return (
                      <div key={leg.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', position: 'relative' }}>
                        {/* Vertical connector line */}
                        {idx < legs.length - 1 && (
                          <div style={{ position: 'absolute', left: '24px', top: '52px', bottom: '-16px', width: '2px', background: '#e2e8f0' }} />
                        )}

                        {/* Left Mode Icon Box */}
                        <div
                          style={{
                            width: '48px',
                            height: '52px',
                            borderRadius: '10px',
                            border: isVisit ? '1px solid #fed7aa' : '1px solid #cbd5e1',
                            background: isVisit ? '#fff7ed' : '#f8fafc',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            color: isVisit ? '#c2410c' : '#2a1373',
                            gap: '2px',
                          }}
                        >
                          <i className={`fa-solid ${meta.icon}`} style={{ fontSize: '15px' }} />
                          <span style={{ fontSize: '9px', fontWeight: 700, textAlign: 'center', lineHeight: 1.1 }}>
                            {isVisit ? 'Stop' : meta.label.split(' ')[0]}
                          </span>
                        </div>

                        {/* Middle Details */}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 600 }}>
                            {isVisit ? `Stop — VISIT / SIGHTSEEING STOP` : `Leg ${leg.legOrder} — ${leg.mode}`} ({leg.startTime} - {leg.reachTime}) • Day {leg.dayNumber}
                          </div>
                          <div style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a', marginTop: '2px' }}>
                            {leg.fromName} → {leg.toName}
                          </div>
                          <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                            Start: {leg.startTime} • Reach: {leg.reachTime}
                            {leg.bookingRef ? ` • Reference: ${leg.bookingRef}` : ''}
                          </div>
                        </div>

                        {/* Right Status Pill + Remove */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                          <span
                            style={{
                              fontSize: '11px',
                              fontWeight: 700,
                              padding: '4px 10px',
                              borderRadius: '9999px',
                              border: '1px solid',
                              borderColor: leg.bookingStatus === 'CONFIRMED' ? '#86efac' : '#cbd5e1',
                              background: leg.bookingStatus === 'CONFIRMED' ? '#ecfdf5' : '#f8fafc',
                              color: leg.bookingStatus === 'CONFIRMED' ? '#15803d' : '#475569',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {leg.bookingStatus} • {leg.bufferMinutes} min buffer
                          </span>
                          {overallStatus === 'PLANNING' && (
                            <button
                              type="button"
                              onClick={() => handleRemoveLeg(leg.id)}
                              style={{ border: 'none', background: '#fee2e2', color: '#dc2626', borderRadius: '6px', padding: '4px 8px', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
                            >
                              ×
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Bottom Add Onward Leg Quick Button */}
              {overallStatus === 'PLANNING' && (
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px', paddingTop: '12px', borderTop: '1px solid #f1f5f9' }}>
                  <button
                    type="button"
                    onClick={() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
                    style={{
                      padding: '10px 16px',
                      borderRadius: '10px',
                      border: '1px dashed #cbd5e1',
                      background: '#f8fafc',
                      color: '#0f172a',
                      fontSize: '12.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    + Add Onward Leg (Flight / Bus / Ship / Metro)
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT SIDE: Payment Breakdown for Each Vehicle Price (Single Checkout) */}
          <div className="lg:col-span-4">
            <div
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '16px',
                padding: '18px 20px',
                position: 'sticky',
                top: '96px',
                boxShadow: '0 4px 14px rgba(15, 23, 42, 0.06)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h3 style={{ margin: 0, fontSize: '14.5px', fontWeight: 800, color: '#0f172a' }}>
                  Tour Payment Summary
                </h3>
                <span style={{ fontSize: '11px', fontWeight: 700, color: '#2a1373', background: '#ede9fe', padding: '3px 8px', borderRadius: '9999px' }}>
                  Single Checkout
                </span>
              </div>

              <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '12px' }}>
                {payableLegs.length} Travel {payableLegs.length === 1 ? 'Leg' : 'Legs'}
              </div>

              {/* Itemized Price for Each Vehicle */}
              <div style={{ borderTop: '1px solid #f1f5f9', borderBottom: '1px solid #f1f5f9', padding: '10px 0', display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '280px', overflowY: 'auto' }}>
                {legs.length === 0 ? (
                  <div style={{ fontSize: '12.5px', color: '#94a3b8', textAlign: 'center', padding: '12px 0' }}>
                    Vehicle prices will appear here as you add legs.
                  </div>
                ) : (
                  legs.map((leg) => {
                    const effFare = getEffectiveLegFare(leg, tripType, memberCount);
                    const mult = getLegMultiplier(leg.mode, tripType, memberCount);
                    const isMultiplied = mult > 1 && leg.fare > 0;
                    return (
                      <div key={leg.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px', gap: '8px' }}>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            Day {leg.dayNumber} · {leg.mode}
                          </div>
                          <div style={{ fontSize: '11px', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {leg.fromName} → {leg.toName}
                            {isMultiplied ? ` (₹${leg.fare.toLocaleString('en-IN')} × ${mult}${leg.mode === 'AUTO' ? ' autos' : ''})` : ''}
                          </div>
                        </div>
                        <span style={{ fontWeight: 800, color: '#0f172a', flexShrink: 0 }}>
                          {leg.mode === 'VISIT_STOP' ? 'Free' : `₹${effFare.toLocaleString('en-IN')}`}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Grand Total */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '14px', marginBottom: '14px' }}>
                <div>
                  <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 600 }}>
                    Grand Total
                  </div>
                  <div style={{ fontSize: '10.5px', color: '#94a3b8' }}>All-in-One Single Payment</div>
                </div>
                <div style={{ fontSize: '20px', fontWeight: 900, color: '#2a1373' }}>
                  ₹{totalFare.toLocaleString('en-IN')}
                </div>
              </div>

              {/* Payment Method Selector */}
              {legs.length > 0 && (
                <div style={{ marginBottom: '14px' }}>
                  <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                    Select Payment Method
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                    {(['UPI', 'Card', 'NetBanking', 'Wallet'] as const).map((pm) => (
                      <button
                        key={pm}
                        type="button"
                        onClick={() => setPaymentMethod(pm)}
                        style={{
                          padding: '7px 10px',
                          borderRadius: '8px',
                          border: paymentMethod === pm ? '1.5px solid #2a1373' : '1px solid #cbd5e1',
                          background: paymentMethod === pm ? '#f5f3ff' : '#ffffff',
                          color: paymentMethod === pm ? '#2a1373' : '#475569',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {pm}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Group Split Share Box */}
              {tripType === 'group' && groupMembers.length > 0 && (
                <div style={{ background: '#f5f3ff', border: '1px solid #ddd6fe', borderRadius: '10px', padding: '10px 12px', marginBottom: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#2a1373' }}>
                      Group Split ({groupMembers.length} {groupMembers.length === 1 ? 'person' : 'people'})
                    </div>
                    <div style={{ fontSize: '15px', fontWeight: 800, color: '#2a1373' }}>
                      ₹{formatExactSplit(totalFare, groupMembers.length)} <span style={{ fontSize: '11px', fontWeight: 600 }}>/ person</span>
                    </div>
                  </div>
                  {createdGroupCode && (
                    <span style={{ fontSize: '10.5px', fontWeight: 800, color: '#FF5201' }}>{createdGroupCode}</span>
                  )}
                </div>
              )}

              {/* Checkout Action Button */}
              {overallStatus === 'PLANNING' && (
                <button
                  type="button"
                  disabled={legs.length === 0}
                  onClick={handleFinalizeCheckout}
                  style={{
                    width: '100%',
                    border: 'none',
                    borderRadius: '10px',
                    background: legs.length === 0 ? '#cbd5e1' : '#f97316',
                    color: '#ffffff',
                    padding: '12px 16px',
                    fontSize: '14px',
                    fontWeight: 800,
                    cursor: legs.length === 0 ? 'not-allowed' : 'pointer',
                  }}
                >
                  Finalize Tour &amp; Pay ₹{totalFare.toLocaleString('en-IN')}
                </button>
              )}

              {overallStatus === 'PAYMENT_PENDING' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ textAlign: 'center', fontSize: '12px', fontWeight: 700, color: '#b45309', background: '#fef3c7', padding: '6px', borderRadius: '8px' }}>
                    Seats Held • Complete {paymentMethod} payment in {holdSeconds}s
                  </div>
                  <button
                    type="button"
                    onClick={handleConfirmSinglePayment}
                    style={{
                      width: '100%',
                      border: 'none',
                      borderRadius: '10px',
                      background: '#10b981',
                      color: '#ffffff',
                      padding: '12px 16px',
                      fontSize: '14px',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    Pay ₹{totalFare.toLocaleString('en-IN')} via {paymentMethod} &amp; Confirm
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
