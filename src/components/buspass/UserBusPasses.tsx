'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bus,
  Info,
  MapPin,
  QrCode,
  CheckCircle2,
  X,
  ShieldCheck,
  AlertCircle,
  Clock,
  Ticket,
  Sparkles,
  ScanLine,
  XCircle,
  Camera,
  ArrowLeft,
  CreditCard,
  Calendar,
  UserCheck,
  Upload,
} from 'lucide-react';

export interface BusPassPlan {
  _id?: string;
  id: string;
  name: string;
  state: string;
  durationType: 'Daily' | 'Weekly' | 'Monthly';
  validityDays: number;
  busType: 'Ordinary' | 'AC';
  allowedBusTypes: string[];
  scope: string;
  price: number;
  exclusionNote?: string;
  approvalStatus: 'Pending' | 'Approved' | 'Rejected';
  isActive: boolean;
  createdBy: string;
  approvedBy?: string | null;
}

export interface BookedBusPass {
  _id?: string;
  id: string;
  bookingId?: string;
  passId: string;
  passName: string;
  userId: string;
  passengerName: string;
  phone: string;
  idNumber?: string;
  aadhaarNumber?: string;
  facePhoto?: string;
  state: string;
  durationType: 'Daily' | 'Weekly' | 'Monthly';
  validityDays?: number;
  busType: 'Ordinary' | 'AC';
  allowedBusTypes: string[];
  exclusionNote?: string;
  price: number;
  validFrom: string;
  validUntil: string;
  qrPayload: string;
  createdAt?: string;
}

interface BusQrOption {
  _id: string;
  busId: string;
  busNumber: string;
  state: string;
  isLocal: boolean;
  isAC: boolean;
  isAirportBus: boolean;
  qrPayload: string;
}

interface ScanVerificationResult {
  valid: boolean;
  reason: string;
  verifiedAt?: string;
  cooldownWarning?: string;
  pass?: {
    name: string;
    busType: 'Ordinary' | 'AC';
    state: string;
    validFrom?: string;
    validUntil: string;
    userName: string;
    facePhoto?: string;
    aadhaarNumber?: string;
  };
  bus?: {
    busNumber: string;
    busId: string;
    isAC: boolean;
    isAirportBus: boolean;
    state: string;
  };
}

const INDIAN_STATES = [
  'Karnataka',
  'Telangana',
  'Tamil Nadu',
  'Andhra Pradesh',
  'Maharashtra',
  'Delhi',
  'Kerala',
  'Gujarat',
  'Rajasthan',
  'West Bengal',
];

const DURATION_TABS: Array<{ key: 'All' | 'Daily' | 'Weekly' | 'Monthly'; label: string }> = [
  { key: 'All', label: 'All' },
  { key: 'Daily', label: 'Daily Pass' },
  { key: 'Weekly', label: 'Weekly Pass' },
  { key: 'Monthly', label: 'Monthly Pass' },
];

function formatPassDates(startIso: string, endIso: string) {
  const opts: Intl.DateTimeFormatOptions = {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  };
  return `${new Date(startIso).toLocaleString('en-IN', opts)} → ${new Date(endIso).toLocaleString('en-IN', opts)}`;
}

function getValidBusesSummary(busType: 'Ordinary' | 'AC', state: string, exclusionNote?: string) {
  const base =
    busType === 'AC'
      ? `All local buses (Ordinary & AC) across ${state}`
      : `All local Non-AC (Ordinary) buses across ${state}`;
  return exclusionNote ? `${base} • ${exclusionNote}` : base;
}

function maskAadhaar(num?: string) {
  const digits = String(num || '').replace(/\D/g, '');
  if (digits.length < 4) return digits || '—';
  return `XXXX-XXXX-${digits.slice(-4)}`;
}

function DeterministicQrSvg({ payload }: { payload: string }) {
  const size = 21;
  const cells = useMemo(() => {
    let hash = 2166136261;
    for (let i = 0; i < payload.length; i += 1) {
      hash ^= payload.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const grid: boolean[][] = [];
    for (let r = 0; r < size; r += 1) {
      const row: boolean[] = [];
      for (let c = 0; c < size; c += 1) {
        const inTopLeft = r < 7 && c < 7;
        const inTopRight = r < 7 && c >= size - 7;
        const inBottomLeft = r >= size - 7 && c < 7;
        if (inTopLeft || inTopRight || inBottomLeft) {
          const lr = r >= size - 7 ? r - (size - 7) : r;
          const lc = c >= size - 7 ? c - (size - 7) : c;
          const isBorder = lr === 0 || lr === 6 || lc === 0 || lc === 6;
          const isCenter = lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4;
          row.push(isBorder || isCenter);
        } else {
          hash ^= (r * 31 + c * 17) & 0xff;
          hash = Math.imul(hash, 16777619);
          row.push((hash >>> 24) % 2 === 0);
        }
      }
      grid.push(row);
    }
    return grid;
  }, [payload]);

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="h-44 w-44 rounded-xl border border-slate-200 bg-white p-2 shadow-sm"
      aria-label="Digital Bus Pass QR Code"
    >
      {cells.map((row, r) =>
        row.map((filled, c) =>
          filled ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#0f172a" /> : null
        )
      )}
    </svg>
  );
}

export default function UserBusPasses() {
  const [viewMode, setViewMode] = useState<'browse' | 'booking' | 'payment'>('browse');
  const [selectedState, setSelectedState] = useState<string>('Karnataka');
  const [durationFilter, setDurationFilter] = useState<'All' | 'Daily' | 'Weekly' | 'Monthly'>('All');
  const [passes, setPasses] = useState<BusPassPlan[]>([]);
  const [bookings, setBookings] = useState<BookedBusPass[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const [infoPass, setInfoPass] = useState<BusPassPlan | null>(null);
  const [selectedPass, setSelectedPass] = useState<BusPassPlan | null>(null);
  const [activeQrPass, setActiveQrPass] = useState<BookedBusPass | null>(null);

  // Booking form fields
  const [passengerName, setPassengerName] = useState('');
  const [phone, setPhone] = useState('');
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [facePhoto, setFacePhoto] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Card' | 'NetBanking' | 'Wallet'>('UPI');
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string>('');

  // Face camera capture refs/state
  const faceVideoRef = useRef<HTMLVideoElement | null>(null);
  const faceStreamRef = useRef<MediaStream | null>(null);
  const [faceCamActive, setFaceCamActive] = useState(false);
  const [faceCamError, setFaceCamError] = useState<string | null>(null);

  // Bus QR Camera Scanner refs/state
  const [scanTargetPass, setScanTargetPass] = useState<BookedBusPass | null>(null);
  const [busOptions, setBusOptions] = useState<BusQrOption[]>([]);
  const [scanBusInput, setScanBusInput] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<ScanVerificationResult | null>(null);
  const [liveClock, setLiveClock] = useState<string>('');
  const qrVideoRef = useRef<HTMLVideoElement | null>(null);
  const qrStreamRef = useRef<MediaStream | null>(null);
  const qrIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [qrCamActive, setQrCamActive] = useState(false);
  const [qrCamError, setQrCamError] = useState<string | null>(null);

  const resolveCurrentUser = () => {
    try {
      // Remove legacy shared keys so one account never leaks into another
      localStorage.removeItem('sart_bus_pass_bookings');
      localStorage.removeItem('busPasses');

      const savedState = localStorage.getItem('sart_bus_pass_state');
      if (savedState) setSelectedState(savedState);
      const savedDur = localStorage.getItem('sart_bus_pass_duration');
      if (savedDur === 'All' || savedDur === 'Daily' || savedDur === 'Weekly' || savedDur === 'Monthly') {
        setDurationFilter(savedDur);
      }

      let resolvedUid = '';
      const rawUser =
        localStorage.getItem('sart_user_session') ||
        localStorage.getItem('user') ||
        localStorage.getItem('sart_user') ||
        localStorage.getItem('userInfo') ||
        localStorage.getItem('sartUser');
      if (rawUser) {
        const parsed = JSON.parse(rawUser);
        const uid = parsed?._id || parsed?.id || parsed?.userId || parsed?.email;
        if (uid) resolvedUid = String(uid);
        if (parsed?.name) setPassengerName(String(parsed.name));
        if (parsed?.phone) setPhone(String(parsed.phone));
      }

      if (!resolvedUid) {
        const rawStore = localStorage.getItem('sart-storage-v2');
        if (rawStore) {
          try {
            const storeParsed = JSON.parse(rawStore);
            const storeUser = storeParsed?.state?.user;
            const suid = storeUser?._id || storeUser?.id || storeUser?.userId || storeUser?.email;
            if (suid) resolvedUid = String(suid);
            if (storeUser?.name) setPassengerName((p) => p || String(storeUser.name));
            if (storeUser?.phone) setPhone((p) => p || String(storeUser.phone));
          } catch {
            // ignore malformed store
          }
        }
      }

      // Prefer JWT user id when a token exists so GET /api/bus-passes/book and POST match
      const rawToken =
        localStorage.getItem('token') ||
        localStorage.getItem('authToken') ||
        localStorage.getItem('sart_token') ||
        localStorage.getItem('userToken');
      if (rawToken && rawToken.includes('.')) {
        try {
          const payload = JSON.parse(atob(rawToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
          const tid = payload?.id || payload?._id || payload?.userId || payload?.email;
          if (tid) resolvedUid = String(tid);
        } catch {
          // ignore malformed token
        }
      }

      const finalUid = resolvedUid || 'guest-user';
      setUserId(finalUid);

      const perUserKey = `busPasses_${finalUid}`;
      const cachedBookings = localStorage.getItem(perUserKey);
      if (cachedBookings) {
        const parsedB = JSON.parse(cachedBookings);
        if (Array.isArray(parsedB)) {
          setBookings(parsedB.filter((b: BookedBusPass) => String(b.userId) === String(finalUid)));
        } else {
          setBookings([]);
        }
      } else {
        setBookings([]);
      }
    } catch {
      setBookings([]);
    }
  };

  useEffect(() => {
    resolveCurrentUser();
    const onStorage = () => resolveCurrentUser();
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const stopFaceCamera = () => {
    if (faceStreamRef.current) {
      faceStreamRef.current.getTracks().forEach((t) => t.stop());
      faceStreamRef.current = null;
    }
    setFaceCamActive(false);
  };

  const stopQrCamera = () => {
    if (qrIntervalRef.current) {
      clearInterval(qrIntervalRef.current);
      qrIntervalRef.current = null;
    }
    if (qrStreamRef.current) {
      qrStreamRef.current.getTracks().forEach((t) => t.stop());
      qrStreamRef.current = null;
    }
    setQrCamActive(false);
  };

  useEffect(() => {
    return () => {
      stopFaceCamera();
      stopQrCamera();
    };
  }, []);

  const fetchPasses = async (stateVal: string, durationVal: string) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        state: stateVal,
        approvalStatus: 'Approved',
        isActive: 'true',
      });
      if (durationVal !== 'All') {
        params.set('durationType', durationVal);
      }
      const res = await fetch(`/api/bus-passes?${params.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || 'Failed to load bus passes');
      }
      const list = Array.isArray(data.passes) ? data.passes : [];
      setPasses(list.map((p: BusPassPlan) => ({ ...p, id: p.id || p._id || '' })));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load bus passes');
    } finally {
      setLoading(false);
    }
  };

  const getAuthHeaders = (): Record<string, string> => {
    try {
      const t =
        localStorage.getItem('token') ||
        localStorage.getItem('authToken') ||
        localStorage.getItem('sart_token') ||
        localStorage.getItem('userToken');
      if (t) return { Authorization: `Bearer ${t}` };
    } catch {
      // ignore
    }
    return {};
  };

  const fetchBookings = async (uid: string) => {
    if (!uid) {
      setBookings([]);
      return;
    }
    try {
      const res = await fetch(`/api/bus-passes/book?userId=${encodeURIComponent(uid)}`, {
        cache: 'no-store',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (res.ok && data?.success) {
        const list = Array.isArray(data.bookings) ? data.bookings : [];
        const normalized = list.map((b: BookedBusPass) => ({ ...b, id: b.id || b._id || '' }));
        setBookings(normalized);
        try {
          localStorage.setItem(`busPasses_${uid}`, JSON.stringify(normalized));
        } catch {
          // ignore
        }
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchPasses(selectedState, durationFilter);
  }, [selectedState, durationFilter]);

  useEffect(() => {
    if (!userId) {
      setBookings([]);
      return;
    }
    fetchBookings(userId);
  }, [userId]);

  useEffect(() => {
    if (!scanResult?.valid) return;
    const tick = () => setLiveClock(new Date().toLocaleTimeString());
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [scanResult]);

  // Attach live face stream once video mounts
  useEffect(() => {
    if (faceCamActive && faceVideoRef.current && faceStreamRef.current) {
      faceVideoRef.current.srcObject = faceStreamRef.current;
      faceVideoRef.current.play().catch(() => {});
    }
  }, [faceCamActive]);

  // Attach live QR stream once video mounts
  useEffect(() => {
    if (qrCamActive && qrVideoRef.current && qrStreamRef.current) {
      qrVideoRef.current.srcObject = qrStreamRef.current;
      qrVideoRef.current.play().catch(() => {});
    }
  }, [qrCamActive]);

  const startFaceCamera = async () => {
    setFaceCamError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      faceStreamRef.current = stream;
      setFaceCamActive(true);
    } catch {
      setFaceCamError('Camera access denied or unavailable. Please allow camera permission or upload a photo.');
    }
  };

  const captureFacePhoto = () => {
    const video = faceVideoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 320;
    canvas.height = video.videoHeight || 240;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
      setFacePhoto(dataUrl);
    }
    stopFaceCamera();
  };

  const handleFaceFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setFacePhoto(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const openBookingPage = (pass: BusPassPlan) => {
    setSelectedPass(pass);
    setBookingError(null);
    setSuccessBanner(null);
    setViewMode('booking');
  };

  const handleProceedToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = phone.replace(/\D/g, '');
    const cleanAadhaar = aadhaarNumber.replace(/\D/g, '');
    if (!passengerName.trim()) {
      setBookingError('Please enter passenger name.');
      return;
    }
    if (cleanPhone.length < 10) {
      setBookingError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (cleanAadhaar.length !== 12) {
      setBookingError('Please enter a valid 12-digit Aadhaar number.');
      return;
    }
    if (!facePhoto) {
      setBookingError('Please capture or upload a live face photo for pass verification.');
      return;
    }
    stopFaceCamera();
    setBookingError(null);
    setViewMode('payment');
  };

  const handleCompletePayment = async () => {
    if (!selectedPass) return;
    setSubmitting(true);
    setBookingError(null);
    try {
      const res = await fetch('/api/bus-passes/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({
          passId: selectedPass.id,
          userId: userId || 'guest-user',
          passengerName: passengerName.trim(),
          phone: phone.trim(),
          aadhaarNumber: aadhaarNumber.replace(/\D/g, ''),
          idNumber: aadhaarNumber.replace(/\D/g, ''),
          facePhoto,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || 'Payment / Booking failed');
      }
      const created: BookedBusPass = {
        ...data.booking,
        id: data.booking?.id || data.booking?._id || '',
      };
      setBookings((prev) => {
        const next = [created, ...prev].filter((b) => String(b.userId) === String(created.userId));
        try {
          localStorage.setItem(`busPasses_${created.userId}`, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      setSuccessBanner(
        `${created.passName} activated! Valid ${formatPassDates(created.validFrom, created.validUntil)}.`
      );
      setSelectedPass(null);
      setViewMode('browse');
    } catch (err: unknown) {
      setBookingError(err instanceof Error ? err.message : 'Payment failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyScan = async (busIdOrPayload: string, targetPass?: BookedBusPass) => {
    const passToCheck = targetPass || scanTargetPass;
    if (!passToCheck || !busIdOrPayload.trim()) return;
    setScanning(true);
    stopQrCamera();
    try {
      const res = await fetch('/api/bus-passes/verify-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          passId: passToCheck.id,
          busId: busIdOrPayload.trim(),
          userId,
          scanTimestamp: new Date().toISOString(),
        }),
      });
      const data = await res.json();
      setScanResult(data);
    } catch {
      setScanResult({ valid: false, reason: 'Network error while verifying Bus QR' });
    } finally {
      setScanning(false);
    }
  };

  const startQrCamera = async (passBooking: BookedBusPass) => {
    setQrCamError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      qrStreamRef.current = stream;
      setQrCamActive(true);

      const win = window as unknown as {
        BarcodeDetector?: new (opts: { formats: string[] }) => {
          detect: (src: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
        };
      };

      if (win.BarcodeDetector) {
        const detector = new win.BarcodeDetector({ formats: ['qr_code'] });
        qrIntervalRef.current = setInterval(async () => {
          const video = qrVideoRef.current;
          if (!video || video.readyState < 2) return;
          try {
            const codes = await detector.detect(video);
            if (codes.length > 0 && codes[0].rawValue) {
              handleVerifyScan(codes[0].rawValue, passBooking);
            }
          } catch {
            // keep scanning
          }
        }, 350);
      } else {
        setQrCamError(
          'Live camera is active, but automatic QR decoding is not supported in this browser. Use manual Bus ID or tap a Bus QR below.'
        );
      }
    } catch {
      setQrCamError('Camera permission denied or no camera found. Enter Bus ID or tap a Bus QR below.');
    }
  };

  const openScanModal = async (passBooking: BookedBusPass) => {
    setScanTargetPass(passBooking);
    setScanResult(null);
    setScanBusInput('');
    setQrCamError(null);
    try {
      const res = await fetch('/api/bus-passes/buses?isActive=true', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data?.success) {
        setBusOptions(Array.isArray(data.buses) ? data.buses : []);
      }
    } catch {
      // ignore
    }
    startQrCamera(passBooking);
  };

  // Preview validity dates for selected pass during booking/payment
  const previewDates = useMemo(() => {
    if (!selectedPass) return null;
    const now = new Date();
    const until = new Date(now.getTime() + (selectedPass.validityDays || 1) * 24 * 60 * 60 * 1000);
    return { from: now.toISOString(), until: until.toISOString() };
  }, [selectedPass]);

  // ------------------------------------------------------------------
  // VIEW 2: FULL BOOKING PAGE (Days, Dates, Valid Buses, Aadhaar, Face)
  // ------------------------------------------------------------------
  if (viewMode === 'booking' && selectedPass && previewDates) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-6">
        <button
          type="button"
          onClick={() => {
            stopFaceCamera();
            setViewMode('browse');
          }}
          className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Bus Passes
        </button>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md">
          <div className="bg-gradient-to-r from-emerald-600 to-teal-600 p-6 text-white">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase">
                  {selectedPass.durationType} Pass • {selectedPass.validityDays}{' '}
                  {selectedPass.validityDays === 1 ? 'Day' : 'Days'}
                </span>
                <h1 className="mt-2 text-2xl font-extrabold">{selectedPass.name}</h1>
                <p className="mt-1 text-sm text-emerald-50">
                  {selectedPass.state} • {selectedPass.busType} Tier
                </p>
              </div>
              <div className="text-right">
                <div className="text-3xl font-extrabold">₹{selectedPass.price.toFixed(1)}</div>
                <div className="text-xs text-emerald-100">Total Fare</div>
              </div>
            </div>

            <div className="mt-4 grid gap-2 rounded-xl bg-white/15 p-3.5 text-xs sm:grid-cols-2">
              <div className="flex items-start gap-2">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <div className="font-bold uppercase tracking-wide text-emerald-100">Valid From → End Date</div>
                  <div className="mt-0.5 font-semibold text-white">
                    {formatPassDates(previewDates.from, previewDates.until)}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Bus className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <div className="font-bold uppercase tracking-wide text-emerald-100">Valid On Which Buses</div>
                  <div className="mt-0.5 font-semibold text-white">
                    {getValidBusesSummary(selectedPass.busType, selectedPass.state, selectedPass.exclusionNote)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <form onSubmit={handleProceedToPayment} className="space-y-5 p-6">
            <h2 className="text-lg font-bold text-slate-900">Passenger Verification Details</h2>

            {bookingError && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{bookingError}</span>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Passenger Full Name *</label>
                <input
                  type="text"
                  required
                  value={passengerName}
                  onChange={(e) => setPassengerName(e.target.value)}
                  placeholder="Enter full name as per Aadhaar"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Mobile Number *</label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="10-digit mobile number"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-slate-700">Aadhaar Number (12 Digits) *</label>
                <input
                  type="text"
                  required
                  maxLength={12}
                  value={aadhaarNumber}
                  onChange={(e) => setAadhaarNumber(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 12-digit Aadhaar number"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tracking-widest outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Live Face Photo Section */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Live Face Photo *</h3>
                  <p className="text-xs text-slate-500">
                    Shown on your digital pass when boarding &amp; scanning Bus QR.
                  </p>
                </div>
                {facePhoto && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-700">
                    <UserCheck className="h-3.5 w-3.5" />
                    Captured
                  </span>
                )}
              </div>

              {faceCamError && (
                <div className="mb-3 rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                  {faceCamError}
                </div>
              )}

              {faceCamActive ? (
                <div className="flex flex-col items-center gap-3">
                  <video
                    ref={faceVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className="h-52 w-52 rounded-2xl border-2 border-emerald-500 object-cover shadow"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={captureFacePhoto}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <Camera className="h-4 w-4" />
                      Capture Live Face Photo
                    </button>
                    <button
                      type="button"
                      onClick={stopFaceCamera}
                      className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : facePhoto ? (
                <div className="flex flex-wrap items-center gap-4">
                  <img
                    src={facePhoto}
                    alt="Passenger Face"
                    className="h-24 w-24 rounded-2xl border-2 border-emerald-500 object-cover shadow-sm"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setFacePhoto('');
                        startFaceCamera();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      Retake with Camera
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={startFaceCamera}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <Camera className="h-4 w-4" />
                    Open Camera for Live Photo
                  </button>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                    <Upload className="h-4 w-4" />
                    Upload Photo
                    <input type="file" accept="image/*" onChange={handleFaceFileUpload} className="hidden" />
                  </label>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => {
                  stopFaceCamera();
                  setViewMode('browse');
                }}
                className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
              >
                <CreditCard className="h-4 w-4" />
                Proceed to Payment (₹{selectedPass.price.toFixed(1)})
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // VIEW 3: PAYMENT PAGE STEP
  // ------------------------------------------------------------------
  if (viewMode === 'payment' && selectedPass && previewDates) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6">
        <button
          type="button"
          onClick={() => setViewMode('booking')}
          className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Passenger Details
        </button>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md">
          <div className="border-b border-slate-100 bg-slate-900 p-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  Secure Bus Pass Checkout
                </div>
                <h1 className="mt-1 text-xl font-extrabold">{selectedPass.name}</h1>
              </div>
              <div className="text-2xl font-extrabold text-emerald-400">₹{selectedPass.price.toFixed(1)}</div>
            </div>
          </div>

          <div className="space-y-5 p-6">
            {bookingError && (
              <div className="rounded-xl bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
                {bookingError}
              </div>
            )}

            <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              {facePhoto && (
                <img
                  src={facePhoto}
                  alt={passengerName}
                  className="h-16 w-16 rounded-xl border border-emerald-400 object-cover"
                />
              )}
              <div className="space-y-1 text-xs text-slate-700">
                <div className="text-sm font-bold text-slate-900">{passengerName}</div>
                <div>
                  Mobile: <span className="font-semibold">{phone}</span> • Aadhaar:{' '}
                  <span className="font-semibold">{maskAadhaar(aadhaarNumber)}</span>
                </div>
                <div className="font-semibold text-emerald-700">
                  Valid: {formatPassDates(previewDates.from, previewDates.until)}
                </div>
                <div>{getValidBusesSummary(selectedPass.busType, selectedPass.state, selectedPass.exclusionNote)}</div>
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                Select Payment Method
              </h3>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {(['UPI', 'Card', 'NetBanking', 'Wallet'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPaymentMethod(m)}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                      paymentMethod === m
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={handleCompletePayment}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-sm font-extrabold text-white shadow-md hover:bg-emerald-700 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {submitting
                ? 'Completing Payment...'
                : `Pay ₹${selectedPass.price.toFixed(1)} via ${paymentMethod} & Activate Pass`}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // VIEW 1: MAIN BUS PASS PAGE
  // ------------------------------------------------------------------
  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 p-6 text-white shadow-md sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-1 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
            <Bus className="h-3.5 w-3.5" />
            State-Wise Local Bus Passes
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Bus Passes — {selectedState}</h1>
          <p className="mt-1 text-sm text-emerald-50">
            Unlimited local bus travel across {selectedState}. Only Super Admin approved &amp; active passes are listed.
          </p>
        </div>

        {/* State Selector */}
        <div className="flex flex-col gap-1.5 sm:min-w-[220px]">
          <label
            htmlFor="bus-pass-state"
            className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-50"
          >
            <MapPin className="h-3.5 w-3.5" />
            Select State
          </label>
          <select
            id="bus-pass-state"
            value={selectedState}
            onChange={(e) => {
              setSelectedState(e.target.value);
              try {
                localStorage.setItem('sart_bus_pass_state', e.target.value);
              } catch {}
            }}
            className="rounded-xl border border-white/30 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 shadow-sm outline-none focus:ring-2 focus:ring-white"
          >
            {INDIAN_STATES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      {successBanner && (
        <div className="mb-6 flex items-center justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <span>{successBanner}</span>
          </div>
          <button type="button" onClick={() => setSuccessBanner(null)} className="text-emerald-700">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Duration Filter Tabs */}
      <div className="mb-6 flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        {DURATION_TABS.map((tab) => {
          const active = durationFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setDurationFilter(tab.key);
                try {
                  localStorage.setItem('sart_bus_pass_duration', tab.key);
                } catch {}
              }}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                active ? 'bg-emerald-600 text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Active Digital Passes Banner if user has bookings */}
      {bookings.length > 0 && (
        <div className="mb-8 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
              <Ticket className="h-4 w-4 text-emerald-600" />
              My Active Digital Bus Passes ({bookings.length})
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {bookings.slice(0, 6).map((b) => (
              <div
                key={b.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-emerald-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  {b.facePhoto && (
                    <img
                      src={b.facePhoto}
                      alt={b.passengerName}
                      className="h-14 w-14 shrink-0 rounded-xl border border-emerald-400 object-cover"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900">{b.passName}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          b.busType === 'AC' ? 'bg-indigo-100 text-indigo-700' : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {b.busType}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                        {b.durationType}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-slate-700">
                      {b.passengerName} • Aadhaar: {maskAadhaar(b.aadhaarNumber || b.idNumber)}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-emerald-700">
                      Valid: {formatPassDates(b.validFrom, b.validUntil)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Valid Buses: {getValidBusesSummary(b.busType, b.state, b.exclusionNote)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-2.5">
                  <button
                    type="button"
                    onClick={() => openScanModal(b)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    Scan Bus QR
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveQrPass(b)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    View QR
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Passes Grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-slate-100 p-5" />
          ))}
        </div>
      ) : error ? (
        <div className="flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : (() => {
        const now = new Date();
        const availablePasses = passes.filter((pass) => {
          const alreadyActive = bookings.some((b) => {
            const st = String((b as any).status || 'ACTIVE').toUpperCase();
            const isActive =
              st !== 'EXPIRED' &&
              st !== 'CANCELLED' &&
              (!b.validUntil || new Date(b.validUntil) >= now);
            if (!isActive) return false;
            return (
              b.passId === pass.id ||
              (String(b.passName || '').trim().toLowerCase() === String(pass.name || '').trim().toLowerCase() &&
                String(b.durationType || '').trim().toLowerCase() === String(pass.durationType || '').trim().toLowerCase())
            );
          });
          return !alreadyActive;
        });

        if (availablePasses.length === 0) {
          return (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
              <Bus className="mx-auto mb-3 h-10 w-10 text-slate-400" />
              <h3 className="text-base font-bold text-slate-800">
                {passes.length > 0
                  ? `You already have an active ${durationFilter !== 'All' ? `${durationFilter} ` : ''}pass for ${selectedState}`
                  : `No active ${durationFilter !== 'All' ? `${durationFilter} ` : ''}passes for ${selectedState}`}
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                {passes.length > 0
                  ? 'Your active pass is shown above under My Active Digital Bus Passes.'
                  : 'State Admins create passes and Super Admin approves them before they appear here.'}
              </p>
            </div>
          );
        }

        return (
        <div className="grid gap-4 sm:grid-cols-2">
          {availablePasses.map((pass) => (
            <div
              key={pass.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-300 hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-slate-900">{pass.name}</h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          pass.busType === 'AC' ? 'bg-indigo-100 text-indigo-700' : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {pass.busType}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                        <Clock className="h-3 w-3" />
                        {pass.durationType} ({pass.validityDays} {pass.validityDays === 1 ? 'Day' : 'Days'})
                      </span>
                      <span>• Local Buses in {pass.state}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setInfoPass(pass)}
                    title="View pass rules and exclusions"
                    className="rounded-full p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-emerald-600"
                  >
                    <Info className="h-5 w-5" />
                  </button>
                </div>

                {pass.exclusionNote && (
                  <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{pass.exclusionNote}</span>
                  </div>
                )}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                <div>
                  <div className="text-xl font-extrabold text-slate-900">₹{pass.price.toFixed(1)}</div>
                  <div className="text-xs font-medium text-slate-500">Total Fare</div>
                </div>
                <button
                  type="button"
                  onClick={() => openBookingPage(pass)}
                  className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
                >
                  Book Pass
                </button>
              </div>
            </div>
          ))}
        </div>
        );
      })()}

      {/* Info Modal */}
      {infoPass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
                <h3 className="text-lg font-bold text-slate-900">{infoPass.name} — Rules</h3>
              </div>
              <button
                type="button"
                onClick={() => setInfoPass(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-slate-700">
              <div className="rounded-xl bg-emerald-50 p-3 text-emerald-900">
                {infoPass.busType === 'AC'
                  ? `Valid on all local buses (including AC) across ${infoPass.state} only.`
                  : `Valid on all local Non-AC (Ordinary) buses across ${infoPass.state} only.`}
              </div>
              <ul className="list-disc space-y-1.5 pl-5 text-xs text-slate-600">
                <li>
                  Duration: {infoPass.durationType} ({infoPass.validityDays}{' '}
                  {infoPass.validityDays === 1 ? 'day' : 'days'})
                </li>
                <li>Allowed Bus Types: {infoPass.allowedBusTypes.join(', ')}</li>
                <li>Scope: State Local Buses Only ({infoPass.state})</li>
                {infoPass.exclusionNote && <li className="font-semibold text-amber-700">{infoPass.exclusionNote}</li>}
              </ul>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setInfoPass(null)}
                className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Digital QR Pass Modal */}
      {activeQrPass && (
        <div className="fixed inset-0 z-[9999] flex items-start justify-center overflow-y-auto bg-black/60 px-3 pt-24 pb-6">
          <div className="my-auto w-full max-w-xs rounded-2xl bg-white p-4 text-center shadow-2xl">
            <div className="mb-2 flex items-center justify-between">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                <CheckCircle2 className="h-3 w-3" />
                Active Digital Pass
              </span>
              <button
                type="button"
                onClick={() => setActiveQrPass(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {activeQrPass.facePhoto && (
              <img
                src={activeQrPass.facePhoto}
                alt={activeQrPass.passengerName}
                className="mx-auto mb-1.5 h-12 w-12 rounded-full border-2 border-emerald-500 object-cover"
              />
            )}

            <h3 className="text-sm font-bold text-slate-900">{activeQrPass.passName}</h3>
            <p className="text-[11px] font-medium text-slate-500">
              {activeQrPass.passengerName} • {activeQrPass.phone}
            </p>
            <p className="text-[11px] font-semibold text-slate-600">
              Aadhaar: {maskAadhaar(activeQrPass.aadhaarNumber || activeQrPass.idNumber)}
            </p>

            <div className="my-2.5 flex justify-center [&>svg]:h-36 [&>svg]:w-36">
              <DeterministicQrSvg payload={activeQrPass.qrPayload} />
            </div>

            <div className="space-y-1 rounded-xl bg-slate-50 p-2.5 text-left text-[11px] text-slate-700">
              <div className="flex justify-between">
                <span className="text-slate-500">State:</span>
                <span className="font-bold">{activeQrPass.state} (Local Only)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Valid Buses:</span>
                <span className="font-bold">{activeQrPass.allowedBusTypes.join(', ')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Valid From:</span>
                <span className="font-semibold">{new Date(activeQrPass.validFrom).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Valid Until:</span>
                <span className="font-semibold text-emerald-700">
                  {new Date(activeQrPass.validUntil).toLocaleString()}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveQrPass(null)}
              className="mt-3 w-full rounded-xl bg-slate-900 py-2 text-xs font-bold text-white hover:bg-slate-800"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Camera Scan Bus QR & Verification Modal */}
      {scanTargetPass && (
        <div className="fixed inset-0 z-[9999] flex items-start justify-center overflow-y-auto bg-black/60 px-4 pt-24 pb-6">
          <div className="my-auto w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ScanLine className="h-5 w-5 text-emerald-600" />
                <h3 className="text-lg font-bold text-slate-900">Scan Bus QR with Camera</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  stopQrCamera();
                  setScanTargetPass(null);
                  setScanResult(null);
                }}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {!scanResult ? (
              <div className="space-y-4">
                {/* Live Camera QR Feed */}
                {qrCamActive ? (
                  <div className="relative overflow-hidden rounded-2xl border-2 border-emerald-500 bg-black">
                    <video ref={qrVideoRef} autoPlay playsInline muted className="h-52 w-full object-cover" />
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <div className="h-36 w-36 rounded-2xl border-2 border-emerald-400 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
                    </div>
                    <div className="bg-black/70 py-1.5 text-center text-xs font-semibold text-emerald-300">
                      Point camera at the Bus QR sticker inside the bus
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl bg-slate-100 p-4 text-center text-xs text-slate-600">
                    <Camera className="mx-auto mb-1.5 h-6 w-6 text-slate-400" />
                    Camera preview inactive
                  </div>
                )}

                {qrCamError && (
                  <div className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                    {qrCamError}
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Manual Bus ID / QR Payload (Fallback)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={scanBusInput}
                      onChange={(e) => setScanBusInput(e.target.value)}
                      placeholder='e.g., KA-01-F-1234 or {"busId":"..."}'
                      className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                    />
                    <button
                      type="button"
                      disabled={scanning || !scanBusInput.trim()}
                      onClick={() => handleVerifyScan(scanBusInput)}
                      className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {scanning ? 'Checking...' : 'Verify'}
                    </button>
                  </div>
                </div>

                {busOptions.length > 0 && (
                  <div>
                    <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Registered Bus QR Stickers:
                    </div>
                    <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
                      {busOptions.map((bus) => (
                        <button
                          key={bus._id}
                          type="button"
                          disabled={scanning}
                          onClick={() => handleVerifyScan(bus.busId)}
                          className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-left text-xs transition hover:border-emerald-400 hover:bg-emerald-50/50"
                        >
                          <div>
                            <span className="font-bold text-slate-900">
                              {bus.busId} • Route {bus.busNumber}
                            </span>
                            <div className="text-slate-500">
                              {bus.state} • {bus.isLocal ? 'Local' : 'Express'}
                              {bus.isAirportBus ? ' • Airport Bus' : ''}
                            </div>
                          </div>
                          <span
                            className={`rounded-full px-2 py-0.5 font-bold ${
                              bus.isAC ? 'bg-indigo-100 text-indigo-700' : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {bus.isAC ? 'AC' : 'Non-AC'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : scanResult.valid ? (
              <div className="space-y-4 text-center">
                <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 p-5 text-white shadow-lg">
                  {scanResult.pass?.facePhoto ? (
                    <img
                      src={scanResult.pass.facePhoto}
                      alt={scanResult.pass.userName}
                      className="mx-auto mb-2 h-16 w-16 rounded-full border-2 border-white object-cover shadow"
                    />
                  ) : (
                    <CheckCircle2 className="mx-auto mb-2 h-12 w-12 animate-pulse" />
                  )}
                  <div className="text-xs font-bold uppercase tracking-widest text-emerald-100">
                    VALID — Boarding Verified
                  </div>
                  <div className="mt-1 text-2xl font-extrabold tracking-tight">
                    {scanResult.bus?.busId} • {scanResult.bus?.busNumber}
                  </div>
                  <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
                    <Clock className="h-3.5 w-3.5" />
                    Live Time: {liveClock}
                  </div>
                </div>

                {scanResult.cooldownWarning && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-xs font-semibold text-amber-800">
                    {scanResult.cooldownWarning}
                  </div>
                )}

                <div className="space-y-1.5 rounded-xl bg-slate-50 p-3 text-left text-xs text-slate-700">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Passenger:</span>
                    <span className="font-bold text-slate-900">{scanResult.pass?.userName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Aadhaar:</span>
                    <span className="font-semibold">{maskAadhaar(scanResult.pass?.aadhaarNumber)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Pass:</span>
                    <span className="font-bold">
                      {scanResult.pass?.name} ({scanResult.pass?.busType})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Bus Tier:</span>
                    <span className="font-bold">{scanResult.bus?.isAC ? 'AC Local' : 'Non-AC Ordinary'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Valid Till:</span>
                    <span className="font-bold text-emerald-700">
                      {scanResult.pass?.validUntil
                        ? new Date(scanResult.pass.validUntil).toLocaleString()
                        : ''}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setScanResult(null);
                    startQrCamera(scanTargetPass);
                  }}
                  className="w-full rounded-xl border border-slate-300 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Scan Another Bus
                </button>
              </div>
            ) : (
              <div className="space-y-4 text-center">
                <div className="rounded-2xl bg-gradient-to-br from-rose-500 to-red-600 p-5 text-white shadow-lg">
                  <XCircle className="mx-auto mb-2 h-12 w-12" />
                  <div className="text-xs font-bold uppercase tracking-widest text-rose-100">
                    INVALID — Boarding Denied
                  </div>
                  <div className="mt-2 text-base font-bold">{scanResult.reason}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setScanResult(null);
                    startQrCamera(scanTargetPass);
                  }}
                  className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
                >
                  Scan Again with Camera
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
