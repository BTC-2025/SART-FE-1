'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  TrainFront,
  ArrowLeftRight,
  MapPin,
  Phone,
  Users,
  Minus,
  Plus,
  CreditCard,
  Smartphone,
  Wallet,
  ShieldCheck,
  QrCode,
  Download,
  Share2,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Clock,
  CheckCircle2,
  History,
  Ticket,
  Loader2,
  Sparkles,
  Building2,
  ArrowRight,
  X,
  Info,
} from 'lucide-react';
import { getAuthHeaders, getCurrentUserId } from '@/lib/currentUser';

interface StationItem {
  id: string;
  name: string;
  line: string;
  platform: number;
  isInterchange?: boolean;
}

interface CityItem {
  id: string;
  name: string;
  shortName: string;
  dataSource: 'MANUAL' | 'GOV_API';
  accentColor: string;
  operatingHours: string;
  stations: StationItem[];
}

interface RouteEstimate {
  singleFare: number;
  returnFare: number;
  estimatedMins: number;
  originPlatform: number;
  requiresChange: boolean;
  interchange: {
    stationName: string;
    switchToLine: string;
    switchToPlatform: number;
  } | null;
}

interface TicketRecord {
  ticketId: string;
  orderId?: string;
  cityId: string;
  cityName: string;
  shortName: string;
  dataSource: 'MANUAL' | 'GOV_API';
  status: 'PAYMENT_PENDING' | 'CONFIRMED' | 'EXPIRED' | 'CANCELLED';
  journeyType: 'ONE_WAY' | 'RETURN';
  passengers: number;
  unitFare: number;
  totalFare: number;
  mobile: string;
  bookedAt: string;
  validUpto: string;
  route: {
    origin: { name: string; line: string; platformNo: number };
    destination: { name: string; line: string };
    requiresChange: boolean;
    interchange: {
      stationName: string;
      switchToLine: string;
      switchToPlatform: number;
    } | null;
  };
  qrTickets: Array<{ passengerIndex: number; qrPayload: string }>;
}

export function DeterministicQR({ value, size = 180 }: { value: string; size?: number }) {
  const modules = 21;
  const cellSize = size / modules;

  const seed = useMemo(() => {
    let h = 2166136261;
    for (let i = 0; i < value.length; i += 1) {
      h ^= value.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }, [value]);

  const isFinder = (r: number, c: number) => {
    const inTopLeft = r < 7 && c < 7;
    const inTopRight = r < 7 && c >= modules - 7;
    const inBottomLeft = r >= modules - 7 && c < 7;
    if (!inTopLeft && !inTopRight && !inBottomLeft) return null;
    const lr = r >= modules - 7 ? r - (modules - 7) : r;
    const lc = c >= modules - 7 ? c - (modules - 7) : c;
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
    return false;
  };

  const rects: React.ReactNode[] = [];
  for (let r = 0; r < modules; r += 1) {
    for (let c = 0; c < modules; c += 1) {
      const f = isFinder(r, c);
      let dark = false;
      if (f !== null) {
        dark = f;
      } else if (r === 6 || c === 6) {
        dark = (r + c) % 2 === 0;
      } else {
        const bit = (seed ^ Math.imul(r * 31 + c * 17, 2654435761)) >>> 0;
        dark = bit % 100 < 48;
      }
      if (dark) {
        rects.push(
          <rect
            key={`${r}-${c}`}
            x={c * cellSize}
            y={r * cellSize}
            width={cellSize + 0.2}
            height={cellSize + 0.2}
            fill="#111827"
            rx="0.8"
          />
        );
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="mx-auto block bg-white p-2 rounded-xl border border-slate-200 shadow-sm"
      role="img"
      aria-label={`QR Code for ${value}`}
    >
      <rect width={size} height={size} fill="#ffffff" />
      {rects}
    </svg>
  );
}

export default function MetroBookingApp() {
  const [cities, setCities] = useState<CityItem[]>([]);
  const [selectedCityId, setSelectedCityId] = useState('HYDERABAD');
  const [stations, setStations] = useState<StationItem[]>([]);
  const [activeTab, setActiveTab] = useState<'BOOK' | 'HISTORY'>('BOOK');

  const [originId, setOriginId] = useState('');
  const [destId, setDestId] = useState('');
  const [mobile, setMobile] = useState('');
  const [ticketType, setTicketType] = useState<'ONE_WAY' | 'RETURN'>('ONE_WAY');
  const [passengers, setPassengers] = useState(2);
  const [formError, setFormError] = useState('');

  const [routeInfo, setRouteInfo] = useState<RouteEstimate | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'CARD' | 'WALLET'>('UPI');
  const [paymentStep, setPaymentStep] = useState<'SELECT' | 'VERIFYING'>('SELECT');
  const [activeTicket, setActiveTicket] = useState<TicketRecord | null>(null);
  const [activeQrIndex, setActiveQrIndex] = useState(0);
  const [toastMsg, setToastMsg] = useState('');

  const [history, setHistory] = useState<TicketRecord[]>([]);
  const [userId, setUserId] = useState('guest-user');
  const [userName, setUserName] = useState('Passenger');
  const [hasLoginMobile, setHasLoginMobile] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3000);
  };

  useEffect(() => {
    const uid = getCurrentUserId();
    setUserId(uid || 'guest-user');
    try {
      const raw =
        localStorage.getItem('sart_user_session') ||
        localStorage.getItem('user') ||
        localStorage.getItem('sart_user') ||
        localStorage.getItem('userInfo') ||
        localStorage.getItem('sartUser');
      let parsed: Record<string, unknown> | null = raw ? JSON.parse(raw) : null;
      if (!parsed) {
        const rawStore = localStorage.getItem('sart-storage-v2');
        if (rawStore) {
          const storeParsed = JSON.parse(rawStore);
          if (storeParsed?.state?.user) parsed = storeParsed.state.user;
        }
      }
      if (parsed) {
        if (parsed.name) setUserName(String(parsed.name));
        const rawPhone = String(parsed.phone || parsed.mobile || parsed.mobileNumber || '').replace(/\D/g, '').slice(-10);
        if (/^[6-9]\d{9}$/.test(rawPhone)) {
          setMobile(rawPhone);
          setHasLoginMobile(true);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const loadCities = useCallback(async () => {
    try {
      const res = await fetch('/api/metro/cities', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && Array.isArray(data.cities) && data.cities.length > 0) {
        setCities(data.cities);
        if (!data.cities.some((c: CityItem) => c.id === selectedCityId)) {
          setSelectedCityId(data.cities[0].id);
        }
      }
    } catch {
      // ignore
    }
  }, [selectedCityId]);

  const loadStations = useCallback(async (cityId: string) => {
    try {
      const res = await fetch(`/api/metro/stations?city=${encodeURIComponent(cityId)}`, {
        cache: 'no-store',
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.stations)) {
        setStations(data.stations);
        setOriginId('');
        setDestId('');
        setFormError('');
      }
    } catch {
      setStations([]);
    }
  }, []);

  const loadHistory = useCallback(async (uid: string) => {
    try {
      const res = await fetch(`/api/metro/bookings/my-tickets?userId=${encodeURIComponent(uid)}`, {
        cache: 'no-store',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.tickets)) {
        setHistory(data.tickets);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadCities();
  }, [loadCities]);

  useEffect(() => {
    if (selectedCityId) {
      loadStations(selectedCityId);
    }
  }, [selectedCityId, loadStations]);

  useEffect(() => {
    if (userId) {
      loadHistory(userId);
    }
  }, [userId, loadHistory]);

  useEffect(() => {
    if (!selectedCityId || !originId || !destId || originId === destId) {
      setRouteInfo(null);
      return;
    }
    fetch('/api/metro/fare-estimate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cityId: selectedCityId, originId, destId }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data?.success && data.estimate) {
          setRouteInfo(data.estimate);
        } else {
          setRouteInfo(null);
        }
      })
      .catch(() => setRouteInfo(null));
  }, [selectedCityId, originId, destId]);

  const currentCity = useMemo(
    () =>
      cities.find((c) => c.id === selectedCityId) || {
        id: selectedCityId,
        name: 'Hyderabad Metro',
        shortName: 'HMRL',
        dataSource: 'GOV_API' as const,
        accentColor: '#005691',
        operatingHours: '06:00 AM - 11:00 PM',
        stations: [],
      },
    [cities, selectedCityId]
  );

  const cityHeroImage = useMemo(() => {
    const key = `${currentCity.id} ${currentCity.name}`.toLowerCase();
    if (key.includes('chennai')) return '/images/metro-chennai.jpg';
    if (key.includes('bengaluru') || key.includes('karnataka') || key.includes('namma') || key.includes('bangalore')) {
      return '/images/metro-karnataka.jpg';
    }
    if (key.includes('pune')) return '/images/metro-pune.jpg';
    return '/images/metro-hero.jpg';
  }, [currentCity.id, currentCity.name]);

  const originStation = stations.find((s) => s.id === originId);
  const destStation = stations.find((s) => s.id === destId);
  const isJourneyReady = Boolean(
    originId && destId && originId !== destId && /^[6-9]\d{9}$/.test(mobile) && routeInfo
  );

  const unitFare = routeInfo
    ? ticketType === 'ONE_WAY'
      ? routeInfo.singleFare
      : routeInfo.returnFare
    : 0;
  const totalFare = unitFare * passengers;

  const handleSwapStations = () => {
    const temp = originId;
    setOriginId(destId);
    setDestId(temp);
  };

  const handleOpenPayment = () => {
    setFormError('');
    if (!originStation || !destStation) {
      setFormError('Please select both origin and destination stations.');
      return;
    }
    if (originId === destId) {
      setFormError('Origin and destination stations cannot be the same.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      setFormError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    setPaymentStep('SELECT');
    setShowPaymentModal(true);
  };

  const handleVerifyPayment = async () => {
    setPaymentStep('VERIFYING');
    try {
      const initRes = await fetch('/api/metro/bookings/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({
          userId,
          userName,
          cityId: selectedCityId,
          originId,
          destId,
          mobile,
          journeyType: ticketType,
          passengers,
        }),
      });
      const initData = await initRes.json();
      if (!initRes.ok || !initData?.booking?.ticketId) {
        throw new Error(initData?.message || 'Failed to initiate booking');
      }

      const verifyRes = await fetch('/api/metro/bookings/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticketId: initData.booking.ticketId,
          paymentId: `${paymentMethod}-${Date.now().toString(36).toUpperCase()}`,
        }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok || !verifyData?.booking) {
        throw new Error(verifyData?.message || 'Payment verification failed');
      }

      const confirmed: TicketRecord = verifyData.booking;
      setHistory((prev) => [confirmed, ...prev.filter((p) => p.ticketId !== confirmed.ticketId)]);
      setActiveTicket(confirmed);
      setActiveQrIndex(0);
      setShowPaymentModal(false);
      setPaymentStep('SELECT');
      showToast('Payment verified! Your QR Ticket is ready.');
    } catch (err: unknown) {
      setShowPaymentModal(false);
      setPaymentStep('SELECT');
      setFormError(err instanceof Error ? err.message : 'Booking failed');
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] font-sans text-slate-900 pb-12 pt-3">
      {toastMsg && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-[#2A1373] text-white px-5 py-3 rounded-full shadow-xl flex items-center gap-2 text-sm font-semibold animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-[#FF5201]" />
          <span>{toastMsg}</span>
        </div>
      )}

      <div className="max-w-[1160px] mx-auto px-4 space-y-5">
        <main className="space-y-5">
          {/* --- TAB 1: BOOKING FORM --- */}
          {activeTab === 'BOOK' && !activeTicket && (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="h-1.5 bg-gradient-to-r from-[#2A1373] via-indigo-600 to-[#FF5201]" />

              <div className="p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {/* Left Column: Metro Visual Image */}
                <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-slate-200 shadow-sm min-h-[260px] lg:min-h-[540px] flex flex-col justify-end">
                  <img
                    src={cityHeroImage}
                    alt={`${currentCity.name} Elevated Metro`}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#160940]/90 via-[#2A1373]/30 to-transparent" />
                  <div className="relative z-10 p-5 text-white space-y-2">
                    <h2 className="text-xl font-black leading-tight">{currentCity.name}</h2>
                    <p className="text-xs text-indigo-100 font-medium">
                      Instant QR Ticketing • {currentCity.operatingHours}
                    </p>
                    {routeInfo && (
                      <div className="mt-2 bg-white/15 backdrop-blur-md border border-white/20 rounded-xl p-3 flex items-center justify-between text-xs">
                        <div>
                          <div className="text-indigo-200 font-semibold">Selected Route</div>
                          <div className="font-extrabold text-white mt-0.5">
                            {originStation?.name} → {destStation?.name}
                          </div>
                        </div>
                        <div className="text-right shrink-0 ml-2">
                          <div className="text-indigo-200 font-semibold">Fare / Pax</div>
                          <div className="text-base font-black text-orange-300">₹{unitFare}</div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Column: Tabs + City Selector + Operating Hours + Booking Input Form */}
                <div className="lg:col-span-7 space-y-4 flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl border border-slate-200">
                      <button
                        type="button"
                        onClick={() => setActiveTab('BOOK')}
                        className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-extrabold transition-all cursor-pointer bg-[#2A1373] text-white shadow-sm"
                      >
                        <Ticket className="w-4 h-4" />
                        QR Ticket
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('HISTORY');
                          setActiveTicket(null);
                        }}
                        className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-extrabold transition-all cursor-pointer text-slate-600 hover:text-[#2A1373] hover:bg-white/70"
                      >
                        <History className="w-4 h-4" />
                        Ticket History
                        <span className="ml-1 text-xs px-2 py-0.5 rounded-full font-bold bg-slate-200 text-slate-700">
                          {history.length}
                        </span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2.5 bg-indigo-50/90 border border-indigo-200/80 text-[#2A1373] px-3.5 py-2 rounded-xl text-xs font-semibold">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-[#FF5201]" />
                        <span>
                          <strong>{currentCity.name}:</strong> {currentCity.operatingHours}
                        </span>
                      </div>
                      <div className="relative">
                        <select
                          value={selectedCityId}
                          onChange={(e) => {
                            setSelectedCityId(e.target.value);
                            setActiveTicket(null);
                          }}
                          aria-label="Select Metro City"
                          className="appearance-none bg-white border border-indigo-200 text-[#2A1373] text-xs font-bold rounded-lg pl-3 pr-7 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#2A1373] cursor-pointer"
                        >
                          {cities.map((city) => (
                            <option key={city.id} value={city.id}>
                              {city.name}
                            </option>
                          ))}
                        </select>
                        <Building2 className="w-3.5 h-3.5 text-[#2A1373] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    <div className="relative space-y-4">
                      <div>
                        <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-1.5">
                          Origin Station <span className="text-[#FF5201]">*</span>
                        </label>
                        <div className="relative">
                          <MapPin className="w-5 h-5 text-[#2A1373] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <select
                            value={originId}
                            onChange={(e) => setOriginId(e.target.value)}
                            className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2A1373] focus:border-[#2A1373] focus:bg-white transition cursor-pointer"
                          >
                            <option value="">Select Origin Station</option>
                            {stations.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.name} ({s.line}) • Platform {s.platform}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleSwapStations}
                        title="Swap Origin and Destination"
                        className="absolute right-4 top-[50%] -translate-y-[20%] z-10 w-10 h-10 rounded-full bg-[#2A1373] hover:bg-[#FF5201] text-white shadow-md border-2 border-white flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ArrowLeftRight className="w-4 h-4 rotate-90" />
                      </button>

                      <div>
                        <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-1.5">
                          Destination Station <span className="text-[#FF5201]">*</span>
                        </label>
                        <div className="relative">
                          <MapPin className="w-5 h-5 text-[#FF5201] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <select
                            value={destId}
                            onChange={(e) => setDestId(e.target.value)}
                            className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#FF5201] focus:border-[#FF5201] focus:bg-white transition cursor-pointer"
                          >
                            <option value="">Select Destination Station</option>
                            {stations.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.name} ({s.line})
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    {Boolean(originId && destId && originId !== destId) && !hasLoginMobile && (
                      <div>
                        <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-1.5">
                          Mobile Number <span className="text-[#FF5201]">*</span>
                        </label>
                        <div className="relative">
                          <Phone className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="tel"
                            maxLength={10}
                            value={mobile}
                            onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                            placeholder="Enter 10-digit mobile number"
                            className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2A1373] focus:border-[#2A1373] focus:bg-white transition"
                          />
                        </div>
                      </div>
                    )}

                    {isJourneyReady ? (
                      <>
                        <div>
                          <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-1.5">
                            Ticket Type <span className="text-[#FF5201]">*</span>
                          </label>
                          <div className="grid grid-cols-2 gap-3.5">
                            <button
                              type="button"
                              onClick={() => setTicketType('ONE_WAY')}
                              className={`p-3.5 rounded-xl border-2 text-left transition-all cursor-pointer ${ticketType === 'ONE_WAY'
                                ? 'border-[#2A1373] bg-indigo-50/70 shadow-sm'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                                }`}
                            >
                              <div className="text-xs font-extrabold text-slate-500 uppercase">One Way</div>
                              <div className="text-2xl font-black text-[#2A1373] mt-0.5">
                                ₹{routeInfo ? routeInfo.singleFare : 0}
                              </div>
                              <div className="text-xs font-medium text-slate-500">Per passenger</div>
                            </button>

                            <button
                              type="button"
                              onClick={() => setTicketType('RETURN')}
                              className={`p-3.5 rounded-xl border-2 text-left transition-all cursor-pointer relative overflow-hidden ${ticketType === 'RETURN'
                                ? 'border-[#FF5201] bg-orange-50/70 shadow-sm'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                                }`}
                            >
                              <span className="absolute top-2.5 right-2.5 bg-[#FF5201] text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                                Save 5%
                              </span>
                              <div className="text-xs font-extrabold text-slate-500 uppercase">With Return</div>
                              <div className="text-2xl font-black text-[#2A1373] mt-0.5">
                                ₹{routeInfo ? routeInfo.returnFare : 0}
                              </div>
                              <div className="text-xs font-medium text-slate-500">Round trip / pax</div>
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-4 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                          <div>
                            <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-600">
                              <Users className="w-4 h-4 text-[#2A1373]" />
                              No. of Ticket(s)
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5">Max 6 passengers per QR order</div>
                          </div>

                          <div className="flex items-center gap-3.5">
                            <button
                              type="button"
                              onClick={() => setPassengers((p) => Math.max(1, p - 1))}
                              disabled={passengers <= 1}
                              className="w-9 h-9 rounded-full bg-white border border-slate-300 shadow-sm flex items-center justify-center text-[#2A1373] hover:bg-indigo-50 disabled:opacity-40 cursor-pointer transition"
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                            <span className="text-xl font-black text-[#2A1373] w-6 text-center">
                              {passengers}
                            </span>
                            <button
                              type="button"
                              onClick={() => setPassengers((p) => Math.min(6, p + 1))}
                              disabled={passengers >= 6}
                              className="w-9 h-9 rounded-full bg-white border border-slate-300 shadow-sm flex items-center justify-center text-[#2A1373] hover:bg-indigo-50 disabled:opacity-40 cursor-pointer transition"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {routeInfo && (
                          <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3.5 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-extrabold uppercase tracking-wider text-[#2A1373] flex items-center gap-1.5">
                                <Info className="w-4 h-4 text-[#FF5201]" />
                                Route & Boarding Preview
                              </span>
                              <span className="text-xs font-bold text-slate-700 bg-white px-2.5 py-0.5 rounded-full border border-slate-200">
                                ~{routeInfo.estimatedMins} mins
                              </span>
                            </div>

                            <div className="flex items-center justify-between text-sm">
                              <div className="font-extrabold text-slate-900">{originStation?.name}</div>
                              <ArrowRight className="w-4 h-4 text-[#FF5201] shrink-0 mx-2" />
                              <div className="font-extrabold text-slate-900 text-right">{destStation?.name}</div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1.5 bg-[#2A1373] text-white text-xs font-bold px-3 py-1 rounded-lg">
                                Boarding: Platform {routeInfo.originPlatform}
                              </span>
                              <span className="inline-flex items-center gap-1.5 bg-white border border-slate-200 text-slate-700 text-xs font-bold px-3 py-1 rounded-lg">
                                {originStation?.line}
                              </span>
                            </div>

                            {routeInfo.requiresChange && routeInfo.interchange && (
                              <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 flex items-start gap-2 text-xs text-amber-900">
                                <AlertTriangle className="w-4 h-4 text-[#FF5201] shrink-0 mt-0.5" />
                                <div>
                                  <div className="font-extrabold text-amber-950">Line Interchange Required</div>
                                  <p className="mt-0.5 leading-relaxed">
                                    Change at <strong>{routeInfo.interchange.stationName}</strong> → Switch to{' '}
                                    <strong>{routeInfo.interchange.switchToLine}</strong> → Board from{' '}
                                    <span className="font-bold underline">
                                      Platform {routeInfo.interchange.switchToPlatform}
                                    </span>
                                  </p>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4 text-xs font-semibold text-slate-500 text-center">
                        Select <strong>Origin Station</strong>, <strong>Destination Station</strong>, and enter a valid 10-digit <strong>Mobile Number</strong> to calculate fare and view boarding details.
                      </div>
                    )}

                    {formError && (
                      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-semibold flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>{formError}</span>
                      </div>
                    )}
                  </div>

                  {isJourneyReady && (
                    <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-4">
                      <div>
                        <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                          Total Payable
                        </div>
                        <div className="text-3xl font-black text-[#2A1373]">₹{totalFare}</div>
                      </div>

                      <button
                        type="button"
                        onClick={handleOpenPayment}
                        className="bg-[#FF5201] hover:bg-orange-600 text-white font-extrabold text-sm sm:text-base px-7 py-3.5 rounded-xl shadow-md flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
                      >
                        <CreditCard className="w-5 h-5" />
                        Make Payment
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* --- UNIFIED SWIPEABLE QR TICKET CARD --- */}
          {activeTicket && (
            <div className="space-y-4">
              <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
                <div className="bg-[#2A1373] text-white px-5 py-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                      <TrainFront className="w-5 h-5 text-[#FF5201]" />
                    </div>
                    <div>
                      <div className="font-bold text-base leading-tight">
                        {activeTicket.cityName}
                      </div>
                      <div className="text-[11px] text-indigo-200">
                        {activeTicket.shortName} • {activeTicket.dataSource}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`text-xs font-extrabold px-3 py-1 rounded-full uppercase tracking-wide ${activeTicket.status === 'CONFIRMED'
                      ? 'bg-emerald-500 text-white'
                      : 'bg-slate-500 text-white'
                      }`}
                  >
                    {activeTicket.status}
                  </span>
                </div>

                <div className="bg-slate-50 border-b border-slate-200 px-5 py-2.5 flex items-center justify-between">
                  <span className="text-xs font-bold text-[#2A1373]">
                    Ticket: {activeQrIndex + 1} / {activeTicket.qrTickets.length}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={activeQrIndex === 0}
                      onClick={() => setActiveQrIndex((i) => Math.max(0, i - 1))}
                      className="p-1.5 rounded-lg bg-white border border-slate-200 text-[#2A1373] disabled:opacity-30 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={activeQrIndex === activeTicket.qrTickets.length - 1}
                      onClick={() =>
                        setActiveQrIndex((i) => Math.min(activeTicket.qrTickets.length - 1, i + 1))
                      }
                      className="p-1.5 rounded-lg bg-white border border-slate-200 text-[#2A1373] disabled:opacity-30 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12">
                  {/* Left QR Stub */}
                  <div className="md:col-span-4 p-6 text-center space-y-4 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r-2 border-dashed border-slate-200 relative">
                    <DeterministicQR
                      value={activeTicket.qrTickets[activeQrIndex]?.qrPayload || activeTicket.ticketId}
                      size={176}
                    />

                    {activeTicket.qrTickets.length > 1 && (
                      <div className="flex items-center justify-center gap-2 pt-1">
                        {activeTicket.qrTickets.map((_, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setActiveQrIndex(idx)}
                            className={`h-2 rounded-full transition-all cursor-pointer ${idx === activeQrIndex
                              ? 'w-6 bg-[#FF5201]'
                              : 'w-2 bg-slate-300 hover:bg-slate-400'
                              }`}
                            aria-label={`View passenger ${idx + 1} QR ticket`}
                          />
                        ))}
                      </div>
                    )}

                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                        Ticket ID
                      </div>
                      <div className="font-mono text-sm font-bold text-[#2A1373] mt-0.5">
                        {activeTicket.ticketId}
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        Valid Upto: <strong className="text-slate-700">{activeTicket.validUpto}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Right Route & Details Section */}
                  <div className="md:col-span-8 p-6 space-y-5 flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-bold uppercase text-slate-400">From</div>
                        <div className="text-lg font-extrabold text-slate-900">
                          {activeTicket.route.origin.name}
                        </div>
                        <span className="inline-block mt-1.5 bg-[#2A1373] text-white text-[11px] font-bold px-2.5 py-0.5 rounded-md">
                          Platform No.: {activeTicket.route.origin.platformNo}
                        </span>
                      </div>

                      <div className="w-9 h-9 rounded-full bg-orange-50 text-[#FF5201] flex items-center justify-center shrink-0">
                        <ArrowRight className="w-5 h-5" />
                      </div>

                      <div className="text-right">
                        <div className="text-[11px] font-bold uppercase text-slate-400">To</div>
                        <div className="text-lg font-extrabold text-slate-900">
                          {activeTicket.route.destination.name}
                        </div>
                        <span className="inline-block mt-1.5 bg-slate-100 text-slate-600 text-[11px] font-semibold px-2.5 py-0.5 rounded-md">
                          {activeTicket.route.destination.line}
                        </span>
                      </div>
                    </div>

                    {activeTicket.route.requiresChange && activeTicket.route.interchange && (
                      <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-amber-900">
                        <AlertTriangle className="w-4 h-4 text-[#FF5201] shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold">Interchange Station:</span> Change at{' '}
                          <strong>{activeTicket.route.interchange.stationName}</strong> → Switch to{' '}
                          <strong>{activeTicket.route.interchange.switchToLine}</strong> →{' '}
                          <strong>Platform {activeTicket.route.interchange.switchToPlatform}</strong>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100 text-center">
                      <div>
                        <div className="text-[10px] font-bold uppercase text-slate-400">Type</div>
                        <div className="text-xs font-bold text-slate-800 mt-0.5">
                          {activeTicket.journeyType === 'ONE_WAY' ? 'One Way' : 'With Return'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-bold uppercase text-slate-400">Passengers</div>
                        <div className="text-xs font-bold text-slate-800 mt-0.5">
                          {activeTicket.passengers}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-bold uppercase text-slate-400">Booked On</div>
                        <div className="text-[11px] font-bold text-slate-800 mt-0.5">
                          {activeTicket.bookedAt.split(',')[0]}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-bold uppercase text-slate-400">Total Fare</div>
                        <div className="text-sm font-black text-[#2A1373] mt-0.5">
                          ₹{activeTicket.totalFare}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          window.print();
                          showToast(`Ticket ${activeTicket.ticketId} ready to save/print!`);
                        }}
                        className="py-3 px-4 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-[#2A1373] font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        Download
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(
                            `SART Metro Ticket ${activeTicket.ticketId}: ${activeTicket.route.origin.name} -> ${activeTicket.route.destination.name}`
                          );
                          showToast('Ticket details copied!');
                        }}
                        className="py-3 px-4 rounded-xl bg-orange-50 hover:bg-orange-100 text-[#FF5201] font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
                      >
                        <Share2 className="w-4 h-4" />
                        Share Ticket
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setActiveTicket(null);
                  setActiveTab('BOOK');
                }}
                className="w-full py-3.5 rounded-2xl bg-[#2A1373] hover:bg-indigo-900 text-white font-bold text-sm shadow-md transition cursor-pointer"
              >
                Book Another Metro Ticket
              </button>
            </div>
          )}

          {/* --- TAB 2: TICKET HISTORY --- */}
          {activeTab === 'HISTORY' && !activeTicket && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm">
                <button
                  type="button"
                  onClick={() => setActiveTab('BOOK')}
                  className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-extrabold transition-all cursor-pointer text-slate-600 hover:text-[#2A1373] hover:bg-slate-50"
                >
                  <Ticket className="w-4 h-4" />
                  QR Ticket
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('HISTORY')}
                  className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-extrabold transition-all cursor-pointer bg-[#2A1373] text-white shadow-sm"
                >
                  <History className="w-4 h-4" />
                  Ticket History
                  <span className="ml-1 text-xs px-2 py-0.5 rounded-full font-bold bg-[#FF5201] text-white">
                    {history.length}
                  </span>
                </button>
              </div>
              {history.length === 0 ? (
                <div className="bg-white rounded-3xl p-10 text-center border border-slate-200">
                  <QrCode className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <p className="font-bold text-slate-700">No metro tickets booked yet</p>
                  <p className="text-sm text-slate-500 mt-1">
                    Book your first QR ticket from the QR Ticket tab.
                  </p>
                </div>
              ) : (
                history.map((item) => (
                  <button
                    key={item.ticketId}
                    type="button"
                    onClick={() => {
                      setActiveTicket(item);
                      setActiveQrIndex(0);
                    }}
                    className="w-full text-left bg-white hover:bg-indigo-50/40 rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-extrabold text-[#2A1373] bg-indigo-50 px-2.5 py-0.5 rounded-full">
                          {item.cityName}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${item.status === 'CONFIRMED'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-200 text-slate-600'
                            }`}
                        >
                          {item.status}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-base font-extrabold text-slate-800">
                        <span>{item.route.origin.name}</span>
                        <ArrowRight className="w-4 h-4 text-[#FF5201] shrink-0" />
                        <span>{item.route.destination.name}</span>
                      </div>

                      <div className="text-xs text-slate-500">
                        {item.bookedAt} • {item.passengers} Passenger(s) •{' '}
                        {item.journeyType === 'ONE_WAY' ? 'One Way' : 'With Return'}
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0">
                      <div className="text-xl font-black text-[#2A1373]">₹{item.totalFare}</div>
                      <span className="text-xs font-bold text-[#FF5201] flex items-center gap-1">
                        View QR <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </main>
      </div>

      {showPaymentModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden animate-in fade-in duration-200">
            <div className="bg-[#2A1373] text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <span className="font-bold">Secure Payment Gateway</span>
              </div>
              {paymentStep === 'SELECT' && (
                <button
                  type="button"
                  onClick={() => setShowPaymentModal(false)}
                  className="text-white/70 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            <div className="p-6 space-y-5">
              {paymentStep === 'SELECT' ? (
                <>
                  <div className="bg-slate-50 rounded-2xl p-4 flex items-center justify-between border border-slate-200">
                    <div>
                      <div className="text-xs font-bold text-slate-400 uppercase">
                        {currentCity.shortName} • {passengers} Pax
                      </div>
                      <div className="text-sm font-bold text-slate-800 mt-0.5">
                        {originStation?.name} → {destStation?.name}
                      </div>
                    </div>
                    <div className="text-2xl font-black text-[#2A1373]">₹{totalFare}</div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Select Payment Method
                    </div>

                    {[
                      { id: 'UPI' as const, label: 'UPI (GPay / PhonePe / Paytm)', icon: Smartphone },
                      { id: 'CARD' as const, label: 'Credit / Debit Card', icon: CreditCard },
                      { id: 'WALLET' as const, label: 'SART Wallet Balance', icon: Wallet },
                    ].map((m) => {
                      const Icon = m.icon;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setPaymentMethod(m.id)}
                          className={`w-full p-3.5 rounded-2xl border-2 flex items-center gap-3 transition cursor-pointer ${paymentMethod === m.id
                            ? 'border-[#FF5201] bg-orange-50/50 text-[#2A1373]'
                            : 'border-slate-200 hover:border-slate-300 text-slate-700'
                            }`}
                        >
                          <Icon
                            className={`w-5 h-5 ${paymentMethod === m.id ? 'text-[#FF5201]' : 'text-slate-400'
                              }`}
                          />
                          <span className="text-sm font-bold">{m.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={handleVerifyPayment}
                    className="w-full py-4 rounded-2xl bg-[#FF5201] hover:bg-orange-600 text-white font-bold text-base shadow-lg transition cursor-pointer"
                  >
                    Pay & Verify ₹{totalFare}
                  </button>
                </>
              ) : (
                <div className="py-10 text-center space-y-4">
                  <Loader2 className="w-12 h-12 text-[#FF5201] animate-spin mx-auto" />
                  <div>
                    <div className="text-lg font-extrabold text-[#2A1373]">
                      Verifying Payment...
                    </div>
                    <p className="text-sm text-slate-500 mt-1">
                      Confirming with {currentCity.shortName}{' '}
                      {currentCity.dataSource === 'GOV_API' ? 'Government API' : 'System'} &
                      generating QR ticket(s)
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
