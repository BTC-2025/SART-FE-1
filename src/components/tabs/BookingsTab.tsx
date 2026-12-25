import React, { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import './BookingsTab.css';
import { useSartStore } from '@/store/useSartStore';
import { getAuthHeaders, getCurrentUserId } from '@/lib/currentUser';
import { DeterministicQR } from '@/components/metro/MetroBookingApp';
import RoadBooking from '../booking-pages/road';
import SeaBooking from '../booking-pages/sea';
import AirBooking from '../booking-pages/air';
import TrainBooking from '../booking-pages/train';
import { FLEET_CATEGORIES, FLEET_ITEMS, MOCK_BOOKINGS, Booking } from '../../data/mockBookings';
import { bookingsApiClient, governmentTransitApi, BackendBooking } from '../../services/bookingsApi';
import { GlobalBookingDetailModal } from './GlobalBookingDetailModal';
import TrainTicketPdfModal, { TrainTicketModalData } from '../trains/TrainTicketPdfModal';
import { BookingCardItem } from './BookingCardItem';
import BerthSwapModal, { SwappedSeatInfo } from './BerthSwapModal';
import GroupTripsTab from './GroupTripsTab';
import { TrainPnrStatusEnquiry } from '../trains/TrainPnrStatusEnquiry';
import { FlightPnrStatusEnquiry } from '../FlightPnrStatusEnquiry';
import { FlightBoardingPassModal, FlightBoardingPassData } from '../FlightBoardingPassModal';

// Helper: check if a booking is a flight
const isFlightBooking = (b: Booking | any): boolean => {
  if (!b) return false;
  const typeLower = (b.type || '').toLowerCase();
  if (typeLower === 'flight' || typeLower === 'aeroplane' || typeLower === 'air') return true;
  if (b.airline) return true;
  const titleLower = (b.title || '').toLowerCase();
  if (
    titleLower.includes('air india') ||
    titleLower.includes('indigo') ||
    titleLower.includes('vistara') ||
    titleLower.includes('spicejet') ||
    titleLower.includes('akasa') ||
    titleLower.includes('flight') ||
    titleLower.includes('airways')
  ) {
    return true;
  }
  const num = (b.number || '').trim().toUpperCase();
  if (
    num.startsWith('UK') ||
    num.startsWith('6E') ||
    num.startsWith('IX') ||
    num.startsWith('AI') ||
    num.startsWith('SG') ||
    num.startsWith('QP')
  ) {
    return true;
  }
  const bId = (b.bookingId || '').trim().toUpperCase();
  if (bId.startsWith('FLT') || (b.pnr && (b.pnr.startsWith('UK') || b.pnr.startsWith('6E') || b.pnr.startsWith('IX')))) {
    return true;
  }
  return false;
};

// Helper: check if a booking is a train
const isTrainBooking = (b: Booking | any): boolean => {
  if (!b || isFlightBooking(b)) return false;
  const typeLower = (b.type || '').toLowerCase();
  if (typeLower === 'train') return true;
  const titleLower = (b.title || '').toLowerCase();
  if (
    titleLower.includes('shatabdi') ||
    titleLower.includes('vande bharat') ||
    titleLower.includes('rajdhani') ||
    titleLower.includes('garib rath') ||
    titleLower.includes('duronto') ||
    titleLower.includes('express') ||
    titleLower.includes('exp') ||
    titleLower.includes('sf ex') ||
    titleLower.includes('intercity') ||
    titleLower.includes('passenger') ||
    titleLower.includes('mail')
  ) {
    return true;
  }
  if (b.number?.match(/^\d{5}$/)) return true;
  return false;
};

// Helper: format FlightBoardingPassData from any Booking
const formatFlightBoardingPass = (b: Booking | any, autoPrint = false): FlightBoardingPassData => {
  let extra: any = {};
  try {
    if (b.extraData) extra = typeof b.extraData === 'string' ? JSON.parse(b.extraData) : b.extraData;
  } catch (e) { }

  let airline = b.airline || extra.airline;
  let flightNo = b.flightNo || extra.flightNo || b.number;

  if (!airline && b.title) {
    const lower = b.title.toLowerCase();
    if (lower.includes('air india express')) {
      airline = 'Air India Express';
    } else if (lower.includes('air india')) {
      airline = 'Air India';
    } else if (lower.includes('indigo')) {
      airline = 'IndiGo';
    } else if (lower.includes('vistara')) {
      airline = 'Vistara';
    } else if (lower.includes('spicejet')) {
      airline = 'SpiceJet';
    } else if (lower.includes('akasa')) {
      airline = 'Akasa Air';
    } else {
      airline = b.title.split('(')[0].trim() || '';
    }
  }
  if (!airline) airline = '';

  if (!flightNo && b.title && b.title.includes('(')) {
    const match = b.title.match(/\(([^)]+)\)/);
    if (match) flightNo = match[1];
  }
  if (!flightNo) flightNo = b.number || '6E6031';

  // Map common airport codes to city names
  const AIRPORT_MAP: Record<string, { city: string; code: string }> = {
    HYD: { city: 'HYDERABAD', code: 'HYD' },
    CHE: { city: 'CHENNAI', code: 'MAA' },
    MAA: { city: 'CHENNAI', code: 'MAA' },
    DEL: { city: 'DELHI', code: 'DEL' },
    BLR: { city: 'BENGALURU', code: 'BLR' },
    BEN: { city: 'BENGALURU', code: 'BLR' },
    BOM: { city: 'MUMBAI', code: 'BOM' },
    MUM: { city: 'MUMBAI', code: 'BOM' },
    CCU: { city: 'KOLKATA', code: 'CCU' },
    GOI: { city: 'GOA', code: 'GOI' },
    SXR: { city: 'SRINAGAR', code: 'SXR' },
    IXC: { city: 'CHANDIGARH', code: 'IXC' },
    PNQ: { city: 'PUNE', code: 'PNQ' },
    AMD: { city: 'AHMEDABAD', code: 'AMD' },
    COK: { city: 'KOCHI', code: 'COK' },
  };

  let rawSrc = b.source || 'SRINAGAR';
  let srcCity = rawSrc;
  let srcCode = b.sourceCode || '';
  if (rawSrc.includes('(')) {
    const match = rawSrc.match(/(.*?)\s*\((.*?)\)/);
    if (match) {
      srcCity = match[1].trim();
      if (!srcCode) srcCode = match[2].trim();
    }
  }
  const cleanSrcKey = (srcCode || srcCity).trim().toUpperCase();
  if (AIRPORT_MAP[cleanSrcKey]) {
    srcCity = AIRPORT_MAP[cleanSrcKey].city;
    srcCode = AIRPORT_MAP[cleanSrcKey].code;
  }
  if (!srcCode) srcCode = srcCity.slice(0, 3).toUpperCase();

  let rawDst = b.destination || 'DELHI';
  let dstCity = rawDst;
  let dstCode = b.destinationCode || '';
  if (rawDst.includes('(')) {
    const match = rawDst.match(/(.*?)\s*\((.*?)\)/);
    if (match) {
      dstCity = match[1].trim();
      if (!dstCode) dstCode = match[2].trim();
    }
  }
  const cleanDstKey = (dstCode || dstCity).trim().toUpperCase();
  if (AIRPORT_MAP[cleanDstKey]) {
    dstCity = AIRPORT_MAP[cleanDstKey].city;
    dstCode = AIRPORT_MAP[cleanDstKey].code;
  }
  if (!dstCode) dstCode = dstCity.slice(0, 3).toUpperCase();

  // Passenger Name
  let paxName = b.passengerName || (b.passenger && b.passenger.fullName) || (b.passengers && b.passengers[0]?.name);
  let paxTitle = b.passengerTitle || (b.passenger && b.passenger.title) || 'MR';
  if (!paxName) {
    if (b.firstName || b.lastName) {
      paxName = `${b.firstName || ''} ${b.lastName || ''}`.trim();
    } else {
      paxName = 'FAYAZ AHMAD KAKROO';
    }
  }

  // Seat
  let seat = b.assignedSeat || b.seatStatus || extra.seat || '4E';
  const seatMatch = seat.match(/[0-9]+[A-F]/i);
  if (seatMatch) {
    seat = seatMatch[0].toUpperCase();
  } else if (!seat || seat.includes('Economy') || seat.includes('Standard')) {
    seat = '4E';
  }

  const gate = (b.gate ? String(b.gate).replace(/\D/g, '') : '') || extra.gate || '06';
  const zone = b.boardingZone || extra.boardingZone || 'Zone 3';
  const depTime = b.sourceTime || extra.sourceTime || '19:05';

  let depDate = b.sourceDate || b.dateOfJourney || extra.dateOfJourney || '25 JUL 2026';
  if (depDate.toLowerCase() === 'today') {
    const now = new Date();
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    depDate = `${String(now.getDate()).padStart(2, '0')} ${months[now.getMonth()]} ${now.getFullYear()}`;
  }

  const pnr = b.pnr || b.bookingId || extra.pnr || 'UK228355';

  return {
    airline,
    flightNo: flightNo.replace(/\s+/g, ''),
    sourceCity: srcCity.toUpperCase(),
    sourceAirport: srcCode.toUpperCase(),
    destinationCity: dstCity.toUpperCase(),
    destinationAirport: dstCode.toUpperCase(),
    passengerName: paxName,
    passengerTitle: paxTitle,
    seatCode: seat,
    gate: gate.padStart(2, '0'),
    boardingZone: zone,
    boardingTime: `${depTime.replace(':', '')} Hrs`,
    departureTime: `${depTime} hrs`,
    departureDate: depDate,
    pnr: pnr.toUpperCase(),
    sequenceNo: b.sequenceNo || extra.sequenceNo || '0004',
    services: b.services || extra.services || 'NIL',
    autoPrint
  };
};

export default function BookingsTab() {
  const pathname = usePathname();

  const [selectedFleetCategory, setSelectedFleetCategory] = useState('All Fleet');
  const [selectedVehicleType, setSelectedVehicleType] = useState<string | null>(() => {
    if (pathname && pathname.startsWith('/booking')) {
      const slugParts = pathname.split('/');
      const slug = slugParts[slugParts.length - 1];
      if (slug && slug !== 'booking') {
        const match = FLEET_ITEMS.find(item => item.id.toLowerCase() === slug.toLowerCase());
        if (match) return match.id;
      }
    }
    return null;
  });

  const [notFoundService, setNotFoundService] = useState<string | null>(() => {
    if (pathname && pathname.startsWith('/booking')) {
      const slugParts = pathname.split('/');
      const slug = slugParts[slugParts.length - 1];
      if (slug && slug !== 'booking') {
        const match = FLEET_ITEMS.find(item => item.id.toLowerCase() === slug.toLowerCase());
        if (!match) return slug;
      }
    }
    return null;
  });
  const [pnrInput, setPnrInput] = useState('');
  const [trackingType, setTrackingType] = useState('Train — PNR');
  const [dateInput, setDateInput] = useState('');
  const [trackedBooking, setTrackedBooking] = useState<Booking | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [overviewTab, setOverviewTab] = useState<'upcoming' | 'past' | 'cancelled' | 'groups'>(() => {
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get('group')) return 'groups';
    }
    return 'upcoming';
  });
  const [selectedGlobalBooking, setSelectedGlobalBooking] = useState<Booking | null>(null);
  const [selectedTicketForPdf, setSelectedTicketForPdf] = useState<TrainTicketModalData | null>(null);
  const [selectedFlightTicket, setSelectedFlightTicket] = useState<FlightBoardingPassData | null>(null);
  const [showMoreDestinations, setShowMoreDestinations] = useState(false);
  const [showAllBookings, setShowAllBookings] = useState(false);

  // Live state connected to Backend API
  const [backendBookingsList, setBackendBookingsList] = useState<Booking[]>([]);
  const [isLoadingBookings, setIsLoadingBookings] = useState(false);

  const [userSyncTick, setUserSyncTick] = useState(0);
  const [selectedMetroTicket, setSelectedMetroTicket] = useState<any | null>(null);
  const [metroQrIndex, setMetroQrIndex] = useState(0);
  const [swapTargetBooking, setSwapTargetBooking] = useState<Booking | null>(null);
  const [swappedSeatsByKey, setSwappedSeatsByKey] = useState<Record<string, SwappedSeatInfo>>({});
  const [activeSwapsForUser, setActiveSwapsForUser] = useState<any[]>([]);

  useEffect(() => {
    try {
      const uid = getCurrentUserId() || 'guest';
      const raw = localStorage.getItem(`sart_swapped_seats_${uid}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') setSwappedSeatsByKey(parsed);
      }
    } catch {}
  }, []);

  const handleSwapCompleted = React.useCallback((bookingKey: string, newSeat: SwappedSeatInfo) => {
    setSwappedSeatsByKey((prev) => {
      const existing = prev[bookingKey];
      if (
        existing &&
        existing.coachOrDeck === newSeat.coachOrDeck &&
        existing.seatNumber === newSeat.seatNumber &&
        existing.berthType === newSeat.berthType
      ) {
        return prev;
      }
      const next = { ...prev, [bookingKey]: newSeat };
      try {
        const uid = getCurrentUserId() || 'guest';
        localStorage.setItem(`sart_swapped_seats_${uid}`, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  useEffect(() => {
    const uid = getCurrentUserId() || 'guest';
    const pollUserSwaps = async () => {
      try {
        const res = await fetch(`/api/bookings/berth-swap?userId=${encodeURIComponent(uid)}`, { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.mySwaps)) {
          setActiveSwapsForUser(data.mySwaps);
          data.mySwaps.forEach((s: any) => {
            if (s.status === 'COMPLETED' && s.myNewSeat) {
              const myBookingId =
                s.requester?.userId === uid ? s.requester?.bookingId : s.acceptor?.bookingId;
              if (myBookingId) {
                handleSwapCompleted(String(myBookingId), s.myNewSeat);
              }
            }
          });
        }
      } catch {}
    };
    pollUserSwaps();
    const timer = setInterval(pollUserSwaps, 10000);
    return () => clearInterval(timer);
  }, [userSyncTick, handleSwapCompleted]);

  const getSwapBadgeForBooking = (b: Booking): string | null => {
    const bKey = String(b.id || b.bookingId || b.pnr || '');
    const vId = String(b.number || b.bookingId || '').trim().toLowerCase();
    const hit = activeSwapsForUser.find(
      (s) =>
        (s.status === 'PENDING_REQUESTER_APPROVAL' || s.status === 'OTP_PENDING') &&
        (s.requester?.bookingId === bKey ||
          s.acceptor?.bookingId === bKey ||
          (vId && String(s.vehicleId || '').toLowerCase() === vId))
    );
    if (!hit) return null;
    if (hit.status === 'PENDING_REQUESTER_APPROVAL') return '1 Request';
    if (hit.status === 'OTP_PENDING') return 'Enter OTP';
    return null;
  };

  useEffect(() => {
    const bump = () => setUserSyncTick((n) => n + 1);
    window.addEventListener('storage', bump);
    window.addEventListener('focus', bump);
    return () => {
      window.removeEventListener('storage', bump);
      window.removeEventListener('focus', bump);
    };
  }, []);

  // Fetch live bookings for the logged-in user only (by userId)
  useEffect(() => {
    async function loadBackendBookings() {
      const uid = getCurrentUserId();
      if (!uid || uid === 'guest-user') {
        setBackendBookingsList([]);
        return;
      }
      setIsLoadingBookings(true);
      try {
        const authHeaders = getAuthHeaders();
        const [raw, metroRes, passRes, carrierRes] = await Promise.all([
          bookingsApiClient.getBookings(),
          fetch(`/api/metro/bookings/my-tickets?userId=${encodeURIComponent(uid)}`, {
            cache: 'no-store',
            headers: authHeaders,
          }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
          fetch(`/api/bus-passes/book?userId=${encodeURIComponent(uid)}`, {
            cache: 'no-store',
            headers: authHeaders,
          }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
          fetch(`/api/carriers/bookings?userId=${encodeURIComponent(uid)}`, {
            cache: 'no-store',
            headers: authHeaders,
          }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        ]);

        const mappedBackend: Booking[] = (raw || []).map(b => {
          let extra: any = {};
          try {
            if (b.extraData) extra = JSON.parse(b.extraData);
          } catch (e) { }

          return {
            id: b.id,
            title: b.title,
            number: extra.number || b.subType?.toUpperCase() || 'SART-RES',
            type: b.type,
            image: b.type === 'train' ? '/images/train_icon_logo.png' :
              (b.type === 'flight' || b.type === 'aeroplane') ? '/flight-icon.png' :
                b.type === 'bus' ? '/images/bus_icon_logo.png' :
                  'https://img.icons8.com/fluency/96/car.png',
            source: b.pickupLoc || extra.source || 'Bengaluru',
            sourceCode: extra.sourceCode || (b.pickupLoc ? b.pickupLoc.slice(0, 3).toUpperCase() : 'BLR'),
            sourceTime: extra.sourceTime || '10:00',
            sourceDate: new Date(b.dateTime).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' }),
            destination: b.dropLoc || extra.destination || 'Hyderabad',
            destinationCode: extra.destinationCode || (b.dropLoc ? b.dropLoc.slice(0, 3).toUpperCase() : 'HYD'),
            destinationTime: extra.destinationTime || '18:00',
            destinationDate: new Date(b.dateTime).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' }),
            duration: extra.duration || '4h 30m',
            bookingId: extra.bookingId || b.id,
            pnr: extra.pnr || extra.bookingId || b.id,
            passengerName: extra.passengerName || (extra.passengers?.[0]?.name) || 'Passenger',
            seatStatus: extra.seatStatus || (b.status === 'Active' ? 'Confirmed' : b.status),
            statusBadge: extra.statusBadge || (b.status === 'Active' ? 'CNF' : b.status === 'Completed' ? 'CMP' : 'CAN'),
            statusText: extra.statusText || (b.status === 'Active' ? 'Booking Confirmed • Running On Time' : b.details || 'Completed'),
            isActive: b.status === 'Active',
            isCancelled: b.status === 'Cancelled',
            stops: extra.stops || [],
            extraData: b.extraData,
            passengers: extra.passengers || (extra.passengerName ? [{ name: extra.passengerName, age: 28, gender: 'Male' }] : []),
            coach: extra.coach || 'C1',
            berthNo: extra.berthNo || 36,
            classCode: extra.classCode || b.subType || 'CC',
            boardingStation: extra.boardingStation || b.pickupLoc,
            txnId: extra.paymentDetails?.txnId || extra.txnId || `TXN${Date.now()}`,
            transactionAmount: b.cost || extra.paymentDetails?.amount || 0,
            email: extra.email,
            mobile: extra.phone
          };
        });

        const metroTickets: Booking[] = (Array.isArray(metroRes?.tickets) ? metroRes.tickets : []).map((t: any) => ({
          id: t.ticketId,
          title: `${t.cityName || 'Metro'} QR Ticket`,
          number: t.ticketId,
          type: 'train',
          image: '/images/train_icon_logo.png',
          source: t.route?.origin?.name || 'Origin',
          sourceCode: t.route?.origin?.name || t.shortName || 'MTR',
          sourceTime: 'Metro',
          sourceDate: t.bookedAt || 'Today',
          destination: t.route?.destination?.name || 'Destination',
          destinationCode: t.route?.destination?.name || 'QR',
          destinationTime: t.validUpto || '11:00 PM',
          destinationDate: t.bookedAt || 'Today',
          duration: t.journeyType === 'RETURN' ? 'With Return' : 'One Way',
          bookingId: t.ticketId,
          pnr: t.ticketId,
          passengerName: t.userName || 'Passenger',
          seatStatus: `Platform ${t.route?.origin?.platformNo || 1}`,
          statusBadge: t.status === 'CONFIRMED' ? 'CNF' : 'PND',
          statusText: `${t.passengers || 1} Pax • ${t.status}`,
          isActive: t.status === 'CONFIRMED' || t.status === 'PAYMENT_PENDING',
          isCancelled: t.status === 'CANCELLED',
          stops: [],
          passengers: [],
          coach: 'METRO',
          berthNo: t.route?.origin?.platformNo || 1,
          classCode: t.journeyType === 'RETURN' ? 'RET' : '1WAY',
          boardingStation: t.route?.origin?.name,
          extraData: JSON.stringify(t),
          txnId: t.paymentId || t.orderId || t.ticketId,
          transactionAmount: Number(t.totalFare) || 0,
          mobile: t.mobile,
        }));

        const busPasses: Booking[] = (Array.isArray(passRes?.bookings) ? passRes.bookings : []).map((p: any) => ({
          id: p.id || p._id || p.bookingId,
          title: `${p.passName || 'Bus Pass'} (${p.state || ''})`,
          number: p.bookingId || p.id || 'PASS',
          type: 'bus',
          image: '/images/bus_icon_logo.png',
          source: p.state || 'Local Buses',
          sourceCode: 'PASS',
          sourceTime: p.durationType || 'Pass',
          sourceDate: p.validFrom ? new Date(p.validFrom).toLocaleDateString('en-IN') : 'Active',
          destination: `${p.busType || 'Ordinary'} Local`,
          destinationCode: 'QR',
          destinationTime: p.validUntil ? new Date(p.validUntil).toLocaleDateString('en-IN') : '',
          destinationDate: p.validUntil ? new Date(p.validUntil).toLocaleDateString('en-IN') : '',
          duration: p.durationType || 'Pass',
          bookingId: p.bookingId || p.id || p._id,
          pnr: p.bookingId || p.id || p._id,
          passengerName: p.passengerName || 'Passenger',
          seatStatus: p.status || 'ACTIVE',
          statusBadge: 'CNF',
          statusText: `Digital Bus Pass • ${p.busType || 'Local'}`,
          isActive: p.status === 'ACTIVE',
          isCancelled: p.status === 'CANCELLED',
          stops: [],
          passengers: [],
          coach: 'PASS',
          berthNo: 1,
          classCode: p.busType || 'PASS',
          boardingStation: p.state,
          txnId: p.bookingId || p.id || '',
          transactionAmount: Number(p.price) || 0,
          mobile: p.phone,
        }));

        const carrierBookings: Booking[] = (Array.isArray(carrierRes?.bookings) ? carrierRes.bookings : [])
          .filter((c: any) => String(c.userId || '') === String(uid))
          .map((c: any) => ({
            id: c.bookingId || c.id || c._id,
            title: c.vehicleName || 'Carrier Booking',
            number: c.bookingId || c.id || 'CAR',
            type: 'car',
            image: 'https://img.icons8.com/fluency/96/car.png',
            source: c.pickupLocation || c.source || 'Pickup',
            sourceCode: 'SRC',
            sourceTime: c.pickupDate || '',
            sourceDate: c.pickupDate || 'Scheduled',
            destination: c.dropLocation || c.destination || 'Drop',
            destinationCode: 'DST',
            destinationTime: c.returnDate || '',
            destinationDate: c.returnDate || '',
            duration: 'Carrier',
            bookingId: c.bookingId || c.id || c._id,
            pnr: c.bookingId || c.id || c._id,
            passengerName: c.userName || 'Customer',
            seatStatus: c.status || 'Confirmed',
            statusBadge: 'CNF',
            statusText: `Carrier • ${c.status || 'Confirmed'}`,
            isActive: c.status !== 'Cancelled' && c.status !== 'Completed',
            isCancelled: c.status === 'Cancelled',
            stops: [],
            passengers: [],
            coach: 'CAR',
            berthNo: 1,
            classCode: 'CAR',
            boardingStation: c.pickupLocation,
            txnId: c.bookingId || '',
            transactionAmount: Number(c.totalAmount || c.price) || 0,
            mobile: c.phone,
          }));

        setBackendBookingsList([...metroTickets, ...busPasses, ...carrierBookings, ...mappedBackend]);
      } catch (err) {
        setBackendBookingsList([]);
      } finally {
        setIsLoadingBookings(false);
      }
    }
    loadBackendBookings();
  }, [overviewTab, userSyncTick]);

  // Local storage bookings filtered strictly to logged-in userId
  const [localBookings, setLocalBookings] = useState<Booking[]>([]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const uid = getCurrentUserId();
      if (!uid || uid === 'guest-user') {
        setLocalBookings([]);
        return;
      }
      const perUserStr = localStorage.getItem(`sart_global_bookings_${uid}`);
      const globalStr = perUserStr || localStorage.getItem('sart_global_bookings');
      if (globalStr) {
        try {
          const parsed = JSON.parse(globalStr);
          if (Array.isArray(parsed)) {
            const ownOnly = parsed.filter((b: any) =>
              perUserStr ? (!b?.userId || String(b.userId) === String(uid)) : String(b?.userId || '') === String(uid)
            );
            setLocalBookings(ownOnly.map((b: any) => ({
              id: b.id || b.pnr || `BK-${Date.now()}`,
              title: b.title || 'Booking',
              number: b.number || b.pnr || 'SART',
              type: (b.type || 'bus').toLowerCase(),
              image: (b.type || '').toLowerCase() === 'train' ? '/images/train_icon_logo.png' :
                ((b.type || '').toLowerCase() === 'flight' || (b.type || '').toLowerCase() === 'aeroplane') ? '/flight-icon.png' :
                  (b.type || '').toLowerCase() === 'bus' ? '/images/bus_icon_logo.png' :
                    'https://img.icons8.com/fluency/96/car.png',
              source: b.source || 'Chennai',
              sourceCode: b.sourceCode || (b.source ? b.source.slice(0, 3).toUpperCase() : 'MAA'),
              sourceTime: b.sourceTime || '10:00',
              sourceDate: b.sourceDate || 'Today',
              destination: b.destination || 'Bangalore',
              destinationCode: b.destinationCode || (b.destination ? b.destination.slice(0, 3).toUpperCase() : 'BLR'),
              destinationTime: b.destinationTime || '18:00',
              destinationDate: b.destinationDate || 'Today',
              duration: b.duration || '8h 00m',
              bookingId: b.bookingId || b.pnr,
              pnr: b.pnr || b.bookingId,
              passengerName: b.passengerName || 'Passenger',
              seatStatus: b.seatStatus || 'Confirmed',
              statusBadge: b.isCancelled ? 'CAN' : 'CNF',
              statusText: b.isCancelled ? 'Cancelled' : 'Ticket Confirmed',
              isActive: !b.isCancelled,
              isCancelled: !!b.isCancelled,
              stops: b.stops || [],
              extraData: b.extraData || JSON.stringify(b),
              passengers: b.allPassengers || b.passengers || (b.passengerName ? [{ name: b.passengerName, age: 28, gender: 'Male' }] : []),
              coach: b.coach || 'C1',
              berthNo: b.berthNo || 36,
              classCode: b.classCode || 'CC',
              boardingStation: b.boardingStation || b.source,
              txnId: b.txnId || b.paymentDetails?.txnId || (b.paymentMethod ? `TXN${Date.now()}` : ''),
              transactionAmount: b.price || b.cost || 1067.25,
              email: b.passengerEmail || b.email,
              mobile: b.passengerPhone || b.mobile || b.phone
            })));
          }
        } catch (e) { }
      }
    }
  }, [overviewTab, userSyncTick]);

  const baseBookings = backendBookingsList;
  const cancelledIdSet = (() => {
    if (typeof window === 'undefined') return new Set<string>();
    try {
      const uid = getCurrentUserId();
      const raw = localStorage.getItem(`sart_cancelled_booking_ids_${uid}`);
      const arr = raw ? JSON.parse(raw) : [];
      return new Set<string>(Array.isArray(arr) ? arr.map(String) : []);
    } catch {
      return new Set<string>();
    }
  })();

  const allBookingsSource = [
    ...localBookings,
    ...baseBookings.filter(b => !localBookings.some(lb => lb.bookingId === b.bookingId || lb.pnr === b.pnr))
  ].map((b) => {
    const isLocallyCancelled =
      (b.id && cancelledIdSet.has(String(b.id))) ||
      (b.bookingId && cancelledIdSet.has(String(b.bookingId))) ||
      (b.pnr && cancelledIdSet.has(String(b.pnr)));
    if (isLocallyCancelled && !b.isCancelled) {
      return { ...b, isActive: false, isCancelled: true, statusBadge: 'CAN' };
    }
    return b;
  });

  const handleCancelBooking = (bookingId: string) => {
    const targetBooking = allBookingsSource.find(
      (b) => b.id === bookingId || b.bookingId === bookingId || b.pnr === bookingId
    );

    if (typeof window !== 'undefined') {
      const uid = getCurrentUserId();
      try {
        const cancelKey = `sart_cancelled_booking_ids_${uid}`;
        const existingCancelled = JSON.parse(localStorage.getItem(cancelKey) || '[]');
        const nextCancelled = Array.from(
          new Set([
            ...(Array.isArray(existingCancelled) ? existingCancelled : []),
            bookingId,
            targetBooking?.id,
            targetBooking?.bookingId,
            targetBooking?.pnr,
          ].filter(Boolean).map(String))
        );
        localStorage.setItem(cancelKey, JSON.stringify(nextCancelled));
      } catch { }

      const keysToUpdate = ['sart_global_bookings', ...(uid && uid !== 'guest-user' ? [`sart_global_bookings_${uid}`] : [])];
      keysToUpdate.forEach((storageKey) => {
        const rawStr = localStorage.getItem(storageKey);
        let list: any[] = [];
        if (rawStr) {
          try {
            const parsed = JSON.parse(rawStr);
            if (Array.isArray(parsed)) list = parsed;
          } catch { }
        }
        let foundInList = false;
        const updated = list.map((b: any) => {
          if (b.id === bookingId || b.bookingId === bookingId || b.pnr === bookingId) {
            foundInList = true;
            return { ...b, isActive: false, isCancelled: true, status: 'Cancelled', statusBadge: 'CAN' };
          }
          return b;
        });
        if (!foundInList && targetBooking && storageKey === `sart_global_bookings_${uid}`) {
          updated.unshift({
            ...targetBooking,
            userId: uid,
            isActive: false,
            isCancelled: true,
            status: 'Cancelled',
            statusBadge: 'CAN',
          });
        }
        try {
          localStorage.setItem(storageKey, JSON.stringify(updated));
        } catch { }
      });
    }

    // Persist cancellation to backend database
    bookingsApiClient.updateStatus(bookingId, 'Cancelled').catch(() => null);
    if (targetBooking && isTrainBooking(targetBooking)) {
      import('@/apis/trainApi')
        .then(({ TrainApi }) => TrainApi.cancelTicket(bookingId, targetBooking.pnr, 'User cancelled from My Bookings'))
        .catch(() => null);
    }

    setLocalBookings(prev =>
      prev.map(b => (b.id === bookingId || b.bookingId === bookingId || b.pnr === bookingId)
        ? { ...b, isActive: false, isCancelled: true, statusBadge: 'CAN' }
        : b
      )
    );

    setBackendBookingsList(prev =>
      prev.map(b => (b.id === bookingId || b.bookingId === bookingId || b.pnr === bookingId)
        ? { ...b, isActive: false, isCancelled: true, statusBadge: 'CAN' }
        : b
      )
    );

    setSelectedGlobalBooking(null);
    setOverviewTab('cancelled');
  };

  const filteredOverviewBookings = allBookingsSource
    .filter(b => {
      if (overviewTab === 'upcoming') return b.isActive && !b.isCancelled;
      if (overviewTab === 'past') return !b.isActive && !b.isCancelled;
      if (overviewTab === 'cancelled') return b.isCancelled;
      return false;
    })
    .map((b) => {
      const k = String(b.id || b.bookingId || b.pnr || '');
      const swapped = swappedSeatsByKey[k];
      if (!swapped) return b;
      let nextExtra = b.extraData;
      try {
        const parsed =
          typeof b.extraData === 'string'
            ? JSON.parse(b.extraData)
            : b.extraData && typeof b.extraData === 'object'
            ? { ...(b.extraData as Record<string, any>) }
            : {};
        parsed.coach = swapped.coachOrDeck || parsed.coach;
        parsed.berthNo = swapped.seatNumber || parsed.berthNo;
        parsed.berthType = swapped.berthType || parsed.berthType;
        parsed.berthPreference = swapped.berthType || parsed.berthPreference;
        if (Array.isArray(parsed.passengers) && parsed.passengers.length > 0) {
          parsed.passengers = parsed.passengers.map((p: any, idx: number) =>
            idx === 0 ? { ...p, berthPreference: swapped.berthType || p.berthPreference } : p
          );
        }
        nextExtra = typeof b.extraData === 'string' ? JSON.stringify(parsed) : parsed;
      } catch {}
      return {
        ...b,
        coach: swapped.coachOrDeck || b.coach,
        berthNo: swapped.seatNumber || b.berthNo,
        berthType: swapped.berthType || (b as any).berthType,
        extraData: nextExtra,
      };
    });
  const displayedOverviewBookings = showAllBookings ? filteredOverviewBookings : filteredOverviewBookings.slice(0, 4);

  const { activeTab: globalActiveTab, setActiveTab: setGlobalActiveTab } = useSartStore();

  const router = useRouter();

  const handleBackToFleet = () => {
    setSelectedVehicleType(null);
    window.history.pushState(null, '', '/booking');
  };

  const handleSelectFleetItem = (item: any) => {
    setSelectedVehicleType(item.id);
    setNotFoundService(null);
    window.history.pushState(null, '', `/booking/${item.id}`);
  };

  const getCategory = (id: string) => {
    if (['bike', 'auto', 'car', 'suv', 'bus'].includes(id)) return 'Road';
    if (['boat', 'ship'].includes(id)) return 'Sea';
    if (['aeroplane', 'helicopter'].includes(id)) return 'Air';
    if (['train'].includes(id)) return 'Train';
    return '';
  };

  const handlePnrSearch = async () => {
    setSearchError(null);
    if (!pnrInput.trim()) {
      setSearchError('Please enter a valid tracking number');
      return;
    }
    const input = pnrInput.trim().toUpperCase();
    const lowerInput = input.toLowerCase();

    // 1. FIRST check user's actual bookings (from SQLite backend and local storage)
    let found = allBookingsSource.find(b => {
      let extra: any = {};
      try {
        if (b.extraData) extra = typeof b.extraData === 'string' ? JSON.parse(b.extraData) : b.extraData;
      } catch (e) { }
      return (
        b.pnr?.toLowerCase() === lowerInput ||
        b.bookingId?.toLowerCase() === lowerInput ||
        extra.pnr?.toLowerCase() === lowerInput ||
        extra.bookingId?.toLowerCase() === lowerInput ||
        b.number?.toLowerCase() === lowerInput ||
        b.id?.toLowerCase() === lowerInput
      );
    });

    if (!found && typeof window !== 'undefined') {
      const globalStr = localStorage.getItem('sart_global_bookings');
      if (globalStr) {
        try {
          const globals = JSON.parse(globalStr);
          if (Array.isArray(globals)) {
            found = globals.find((b: any) => {
              let extra: any = {};
              try {
                if (b.extraData) extra = typeof b.extraData === 'string' ? JSON.parse(b.extraData) : b.extraData;
              } catch (e) { }
              return (
                b.pnr?.toLowerCase() === lowerInput ||
                b.bookingId?.toLowerCase() === lowerInput ||
                extra.pnr?.toLowerCase() === lowerInput ||
                extra.bookingId?.toLowerCase() === lowerInput ||
                b.number?.toLowerCase() === lowerInput ||
                b.id?.toLowerCase() === lowerInput
              );
            });
          }
        } catch (e) { }
      }
    }

    if (found) {
      setTrackedBooking(found);
      return;
    }

    // 2. Fallback to Government & Public Transit API adapter if not found in local user bookings
    if (trackingType === 'Train — PNR') {
      const govtTrain = await governmentTransitApi.getTrainPnrStatus(input);
      if (govtTrain && govtTrain.success) {
        setTrackedBooking({
          id: `govt-trn-${govtTrain.pnr}`,
          title: govtTrain.trainName,
          number: govtTrain.trainNumber,
          type: 'train',
          image: '/images/train_icon_logo.png',
          source: govtTrain.originStation || govtTrain.source || 'Chennai',
          sourceCode: govtTrain.sourceCode || (govtTrain.originStation ? govtTrain.originStation.slice(0, 4).toUpperCase() : 'MAS'),
          sourceTime: govtTrain.departureTime,
          sourceDate: govtTrain.journeyDate,
          destination: govtTrain.destination,
          destinationCode: govtTrain.destinationCode || (govtTrain.destination ? govtTrain.destination.slice(0, 4).toUpperCase() : 'SBC'),
          destinationTime: govtTrain.arrivalTime,
          destinationDate: govtTrain.journeyDate,
          duration: govtTrain.duration || '4h 30m',
          bookingId: govtTrain.pnr,
          pnr: govtTrain.pnr,
          passengerName: govtTrain.passengers?.[0]?.name || 'Passenger',
          passengers: govtTrain.passengers || (govtTrain.passengerName ? [{ name: govtTrain.passengerName }] : []),
          seatStatus: govtTrain.currentStatus || 'Confirmed',
          statusBadge: 'CNF',
          statusText: govtTrain.liveStatus?.status ? `IRCTC Govt Verified: ${govtTrain.liveStatus.status}` : 'Running On Time',
          transactionAmount: govtTrain.fare || 1067,
          classCode: govtTrain.class || 'CC',
          isActive: true,
          isCancelled: false,
          stops: govtTrain.stops || [
            { name: govtTrain.originStation || govtTrain.source, time: govtTrain.departureTime, status: 'past' },
            { name: govtTrain.liveStatus?.currentStation || 'Midway Station', time: '20:30', status: 'current' },
            { name: govtTrain.destination, time: govtTrain.arrivalTime, status: 'future' }
          ]
        });
        return;
      }
    } else if (trackingType === 'Airline — Flight Number') {
      const govtFlight = await governmentTransitApi.getFlightStatus(input);
      if (govtFlight && govtFlight.success) {
        setTrackedBooking({
          id: `govt-flt-${govtFlight.flightNumber}`,
          title: `${govtFlight.airline} (${govtFlight.flightNumber})`,
          number: govtFlight.flightNumber,
          type: 'aeroplane',
          image: '/flight-icon.png',
          source: govtFlight.origin,
          sourceCode: 'BLR',
          sourceTime: govtFlight.scheduledDeparture,
          sourceDate: 'Today',
          destination: govtFlight.destination,
          destinationCode: 'HYD',
          destinationTime: govtFlight.scheduledArrival,
          destinationDate: 'Today',
          duration: '1h 15m',
          bookingId: govtFlight.flightNumber,
          pnr: govtFlight.flightNumber,
          passengerName: 'DGCA Verified Passenger',
          seatStatus: 'Premium Economy (12A)',
          statusBadge: 'CNF',
          statusText: `DGCA Aviation Status: En Route (${govtFlight.altitudeFeet} ft)`,
          isActive: true,
          isCancelled: false
        });
        return;
      }
    } else if (trackingType === 'Bus — Ticket Number') {
      const govtBus = await governmentTransitApi.getBusTicketStatus(input);
      if (govtBus && govtBus.success) {
        setTrackedBooking({
          id: `govt-bus-${govtBus.ticketNumber}`,
          title: govtBus.operator,
          number: govtBus.ticketNumber,
          type: 'bus',
          image: '/images/bus_icon_logo.png',
          source: govtBus.sourceCity,
          sourceCode: 'HYD',
          sourceTime: govtBus.departureTime,
          sourceDate: 'Today',
          destination: govtBus.destinationCity,
          destinationCode: 'BLR',
          destinationTime: govtBus.arrivalTime,
          destinationDate: 'Tomorrow',
          duration: '8h 30m',
          bookingId: govtBus.ticketNumber,
          pnr: govtBus.ticketNumber,
          passengerName: 'National Bus Passenger',
          seatStatus: `Confirmed (${govtBus.seatNumbers.join(', ')})`,
          statusBadge: 'CNF',
          statusText: `SRTC Verified: Vehicle near ${govtBus.liveVehicleGps.lastLocation}`,
          isActive: true,
          isCancelled: false
        });
        return;
      }
    }

    setSearchError('No booking found for this tracking number. Ensure valid ID is provided.');
  };

  if (notFoundService) {
    return (
      <section className={`tab-screen ${globalActiveTab === 'booking' ? 'active' : ''}`} id="tab-booking">
        <div className="bookings-tab-container fleet-selection-container" style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
          <h1 style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '10px' }}>Service Not Found</h1>
          <p style={{ color: '#6b7280', marginBottom: '20px' }}>The service "{notFoundService}" does not exist.</p>
          <button
            onClick={() => {
              setNotFoundService(null);
              window.history.pushState(null, '', '/booking');
            }}
            style={{ padding: '10px 20px', backgroundColor: 'black', color: 'white', borderRadius: '8px', cursor: 'pointer', border: 'none' }}
          >
            Back to Booking
          </button>
        </div>
      </section>
    );
  }

  if (!selectedVehicleType) {
    const displayedFleet = selectedFleetCategory === 'All Fleet'
      ? FLEET_ITEMS
      : FLEET_ITEMS.filter(i => i.category === selectedFleetCategory);

    return (
      <section className={`tab-screen ${globalActiveTab === 'booking' ? 'active' : ''}`} id="tab-booking">
        {/* Global Booking Details Modal */}
        <GlobalBookingDetailModal
          booking={selectedGlobalBooking}
          onClose={() => setSelectedGlobalBooking(null)}
          onCancelBooking={handleCancelBooking}
        />

        {/* Train & Bus Berth / Seat Swap Modal */}
        {swapTargetBooking && (
          <BerthSwapModal
            booking={swapTargetBooking}
            userId={getCurrentUserId() || 'guest'}
            currentBerthOverride={(() => {
              const k = String(swapTargetBooking.id || swapTargetBooking.bookingId || swapTargetBooking.pnr || '');
              const s = swappedSeatsByKey[k];
              return s ? `${s.coachOrDeck ? s.coachOrDeck + ' - ' : ''}${s.seatNumber} (${s.berthType})` : undefined;
            })()}
            onClose={() => setSwapTargetBooking(null)}
            onSwapCompleted={handleSwapCompleted}
          />
        )}

        {/* Train Electronic Reservation Slip (ERS) Printable & Downloadable Modal */}
        {selectedTicketForPdf && (
          <TrainTicketPdfModal
            ticket={selectedTicketForPdf}
            onClose={() => setSelectedTicketForPdf(null)}
          />
        )}

        {/* Flight Boarding Pass Printable Modal */}
        {selectedFlightTicket && (
          <FlightBoardingPassModal
            data={selectedFlightTicket}
            onClose={() => setSelectedFlightTicket(null)}
          />
        )}

        {/* Metro QR Ticket Popup Modal */}
        {selectedMetroTicket && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 9999,
              background: 'rgba(15, 23, 42, 0.65)',
              backdropFilter: 'blur(4px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
            }}
            onClick={() => setSelectedMetroTicket(null)}
          >
            <div
              className="bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden w-full max-w-4xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-slate-50 border-b border-slate-200 px-6 py-3.5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-extrabold text-[#2A1373]">
                    Ticket: {metroQrIndex + 1} / {Math.max(1, selectedMetroTicket.qrTickets?.length || 1)}
                  </span>
                  <span className="text-xs font-bold text-slate-500">
                    {selectedMetroTicket.cityName || 'Metro QR Ticket'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {Array.isArray(selectedMetroTicket.qrTickets) && selectedMetroTicket.qrTickets.length > 0 && (
                    <>
                      <button
                        type="button"
                        disabled={metroQrIndex === 0}
                        onClick={() => setMetroQrIndex((i) => Math.max(0, i - 1))}
                        className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-[#2A1373] font-bold disabled:opacity-30 cursor-pointer flex items-center justify-center"
                      >
                        ‹
                      </button>
                      <button
                        type="button"
                        disabled={metroQrIndex >= selectedMetroTicket.qrTickets.length - 1}
                        onClick={() =>
                          setMetroQrIndex((i) => Math.min(selectedMetroTicket.qrTickets.length - 1, i + 1))
                        }
                        className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-[#2A1373] font-bold disabled:opacity-30 cursor-pointer flex items-center justify-center"
                      >
                        ›
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedMetroTicket(null)}
                    className="ml-2 text-slate-600 hover:text-slate-900 text-xs font-bold px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12">
                <div className="md:col-span-4 p-6 text-center space-y-4 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r-2 border-dashed border-slate-200">
                  <DeterministicQR
                    value={
                      selectedMetroTicket.qrTickets?.[metroQrIndex]?.qrPayload ||
                      selectedMetroTicket.ticketId ||
                      'SART-METRO'
                    }
                    size={176}
                  />
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Ticket ID</div>
                    <div className="font-mono text-sm font-bold text-[#2A1373] mt-0.5">
                      {selectedMetroTicket.ticketId}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      Valid Upto: <strong className="text-slate-700">{selectedMetroTicket.validUpto}</strong>
                    </div>
                  </div>
                </div>

                <div className="md:col-span-8 p-6 space-y-5 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-bold uppercase text-slate-400">From</div>
                      <div className="text-lg font-extrabold text-slate-900">
                        {selectedMetroTicket.route?.origin?.name}
                      </div>
                      <span className="inline-block mt-1.5 bg-[#2A1373] text-white text-[11px] font-bold px-2.5 py-0.5 rounded-md">
                        Platform No.: {selectedMetroTicket.route?.origin?.platformNo || 1}
                      </span>
                    </div>
                    <div className="w-9 h-9 rounded-full bg-orange-50 text-[#FF5201] flex items-center justify-center shrink-0 font-bold">
                      →
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] font-bold uppercase text-slate-400">To</div>
                      <div className="text-lg font-extrabold text-slate-900">
                        {selectedMetroTicket.route?.destination?.name}
                      </div>
                      <span className="inline-block mt-1.5 bg-slate-100 text-slate-600 text-[11px] font-semibold px-2.5 py-0.5 rounded-md">
                        {selectedMetroTicket.route?.destination?.line}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100 text-center">
                    <div>
                      <div className="text-[10px] font-bold uppercase text-slate-400">Type</div>
                      <div className="text-xs font-bold text-slate-800 mt-0.5">
                        {selectedMetroTicket.journeyType === 'ONE_WAY' ? 'One Way' : 'With Return'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase text-slate-400">Passengers</div>
                      <div className="text-xs font-bold text-slate-800 mt-0.5">
                        {selectedMetroTicket.passengers}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase text-slate-400">Booked On</div>
                      <div className="text-[11px] font-bold text-slate-800 mt-0.5">
                        {String(selectedMetroTicket.bookedAt || '').split(',')[0]}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase text-slate-400">Total Fare</div>
                      <div className="text-sm font-black text-[#2A1373] mt-0.5">
                        ₹{selectedMetroTicket.totalFare}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        const t = selectedMetroTicket;
                        const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>Metro Ticket ${t.ticketId}</title><style>body{font-family:Arial,sans-serif;padding:24px;color:#0f172a;} .box{border:1px solid #cbd5e1;border-radius:12px;padding:20px;max-width:520px;margin:0 auto;}</style></head><body><div class="box"><h2>${t.cityName || 'Metro'} QR Ticket</h2><p><strong>Ticket ID:</strong> ${t.ticketId}</p><p><strong>From:</strong> ${t.route?.origin?.name || ''} (Platform ${t.route?.origin?.platformNo || 1})</p><p><strong>To:</strong> ${t.route?.destination?.name || ''}</p><p><strong>Passengers:</strong> ${t.passengers || 1} | <strong>Fare:</strong> ₹${t.totalFare || 0}</p><p><strong>Valid Upto:</strong> ${t.validUpto || ''}</p></div></body></html>`;
                        const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `SART_Metro_Ticket_${t.ticketId || 'QR'}.html`;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        URL.revokeObjectURL(url);
                      }}
                      className="py-3 px-4 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-[#2A1373] font-bold text-sm cursor-pointer transition"
                    >
                      Download
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(
                          `SART Metro Ticket ${selectedMetroTicket.ticketId}: ${selectedMetroTicket.route?.origin?.name} -> ${selectedMetroTicket.route?.destination?.name}`
                        );
                      }}
                      className="py-3 px-4 rounded-xl bg-orange-50 hover:bg-orange-100 text-[#FF5201] font-bold text-sm cursor-pointer transition"
                    >
                      Share Ticket
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="bookings-tab-container fleet-selection-container">

          {/* TRACKING UI */}
          <div style={{ display: 'flex', justifyContent: 'center', width: '100%', marginBottom: '40px' }}>
            <div style={{ width: '100%', maxWidth: '1000px' }}>
              {trackedBooking ? (
                isFlightBooking(trackedBooking) || (trackingType === 'Airline — Flight Number') ? (
                  <FlightPnrStatusEnquiry
                    booking={trackedBooking}
                    onBack={() => setTrackedBooking(null)}
                    onCheckIn={() => {
                      setSelectedFlightTicket(formatFlightBoardingPass(trackedBooking, false));
                    }}
                    onFlightStatus={() => alert(`Flight Status: Running on scheduled time.`)}
                  />
                ) : isTrainBooking(trackedBooking) ? (
                  <TrainPnrStatusEnquiry
                    booking={trackedBooking}
                    onBack={() => setTrackedBooking(null)}
                    onDownloadTicket={() => {
                      let extra: any = {};
                      try {
                        if (trackedBooking.extraData) extra = typeof trackedBooking.extraData === 'string' ? JSON.parse(trackedBooking.extraData) : trackedBooking.extraData;
                      } catch (e) { }

                      const paxList = trackedBooking.passengers || extra.passengers || extra.allPassengers || [];
                      const coach = trackedBooking.coach || extra.coach || 'C1';
                      const startBerth = Number(trackedBooking.berthNo || extra.berthNo || 36);

                      const paxFormatted = paxList.length > 0
                        ? paxList.map((p: any, i: number) => ({
                          name: p.name || trackedBooking.passengerName || 'PASSENGER',
                          age: p.age || 28,
                          gender: p.gender || 'Male',
                          bookingStatus: `CNF/${coach}/${startBerth + i * 2}/${p.berthPreference || 'NC'}`,
                          currentStatus: `CNF/${coach}/${startBerth + i * 2}/${p.berthPreference || 'NC'}`
                        }))
                        : [{
                          name: trackedBooking.passengerName || 'PASSENGER',
                          age: 28,
                          gender: 'Male',
                          bookingStatus: `CNF/${coach}/${startBerth}/NC`,
                          currentStatus: `CNF/${coach}/${startBerth}/NC`
                        }];

                      setSelectedTicketForPdf({
                        pnr: trackedBooking.pnr || extra.pnr || `${Math.floor(1000000000 + Math.random() * 9000000000)}`,
                        trainNumber: extra.trainNumber || trackedBooking.number?.replace(/\D/g, '') || '12007',
                        trainName: extra.trainName || trackedBooking.title?.replace(/\(\d+\)/, '').trim() || 'Mas Mys Shatabdi',
                        classCode: trackedBooking.classCode || extra.classCode || trackedBooking.subType || 'CC',
                        source: extra.source || trackedBooking.source || 'Mgr Chennai Ctl (MAS)',
                        sourceCode: extra.sourceCode || trackedBooking.sourceCode || 'MAS',
                        sourceTime: extra.sourceTime || trackedBooking.sourceTime || '06:00 AM',
                        sourceDate: extra.dateOfJourney || trackedBooking.sourceDate || '16 Nov, 2026',
                        destination: extra.destination || trackedBooking.destination || 'Ksr Bengaluru (SBC)',
                        destinationCode: extra.destinationCode || trackedBooking.destinationCode || 'SBC',
                        destinationTime: extra.destinationTime || trackedBooking.destinationTime || '10:30 AM',
                        destinationDate: extra.destinationDate || trackedBooking.destinationDate || trackedBooking.sourceDate || '16 Nov, 2026',
                        boardingStation: extra.boardingStation || trackedBooking.boardingStation || trackedBooking.source || 'Mgr Chennai Ctl (MAS)',
                        departureTime: extra.departureTime || trackedBooking.sourceTime || '06:00 AM',
                        departureDate: extra.dateOfJourney || trackedBooking.sourceDate || '16 Nov, 2026',
                        bookingDate: extra.dateOfJourney ? `${extra.dateOfJourney} | 07:05PM` : `${trackedBooking.sourceDate} 07:05 PM`,
                        transactionId: trackedBooking.txnId || extra.txnId || extra.paymentDetails?.txnId || `${Date.now()}${Math.floor(10 + Math.random() * 90)}`,
                        passengers: paxFormatted,
                        fare: Number(extra.fare || (trackedBooking.transactionAmount ? (trackedBooking.transactionAmount - 12.7) : 1055)),
                        convenienceFee: 11.80,
                        insurancePremium: 0.90,
                        totalFare: Number(trackedBooking.transactionAmount || extra.paymentDetails?.amount || 1067.25),
                        autoPrint: false
                      });
                    }}
                    onViewSchedule={() => {
                      const tNum = trackedBooking.number?.replace(/\D/g, '') || '12007';
                      router.push(`/home/ride/train/${tNum}`);
                    }}
                  />
                ) : (
                  <div className="tracking-result-screen" style={{ width: '100%', paddingLeft: '40px', paddingRight: '40px', boxSizing: 'border-box' }}>
                    <div className="tracking-result-header">
                      <button className="back-btn" onClick={() => setTrackedBooking(null)}>
                        <i className="fa-solid fa-arrow-left"></i>
                      </button>
                      <div>
                        <h4 className="tracking-subtitle">TRACKING RESULT</h4>
                        <h2 className="tracking-title">{trackedBooking.title} - {trackedBooking.number}</h2>
                        <p className="tracking-route">
                          {trackedBooking.source} <i className="fa-solid fa-arrow-right"></i> {trackedBooking.destination}
                        </p>
                      </div>
                    </div>

                    <div className="timeline-card" style={{ marginTop: '24px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
                        <div>
                          <p style={{ margin: 0, fontSize: '14px', color: '#64748b' }}>Status</p>
                          <h3 style={{ margin: '4px 0 0 0', color: '#10b981', fontSize: '18px' }}>{trackedBooking.statusText}</h3>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <p style={{ margin: 0, fontSize: '14px', color: '#64748b' }}>PNR / Booking ID</p>
                          <h4 style={{ margin: '4px 0 0 0', fontSize: '16px' }}>{trackedBooking.pnr || trackedBooking.bookingId}</h4>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '24px', borderTop: '1px solid #e2e8f0', paddingTop: '16px', flexWrap: 'wrap' }}>
                        <div style={{ flex: '1 1 45%' }}>
                          <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8' }}>Departure</p>
                          <p style={{ margin: '4px 0 0 0', fontWeight: 'bold' }}>{trackedBooking.sourceTime}, {trackedBooking.sourceDate}</p>
                          <p style={{ margin: 0, fontSize: '13px', color: '#475569' }}>{trackedBooking.sourceCode} - {trackedBooking.sourcePlatform || 'Main Terminal'}</p>
                        </div>
                        <div style={{ flex: '1 1 45%' }}>
                          <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8' }}>Arrival</p>
                          <p style={{ margin: '4px 0 0 0', fontWeight: 'bold' }}>{trackedBooking.destinationTime}, {trackedBooking.destinationDate}</p>
                          <p style={{ margin: 0, fontSize: '13px', color: '#475569' }}>{trackedBooking.destinationCode} - {trackedBooking.destinationPlatform || 'Main Terminal'}</p>
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', borderTop: '1px solid #e2e8f0', paddingTop: '16px', marginTop: '16px' }}>
                        <div>
                          <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8' }}>Passenger Name</p>
                          <p style={{ margin: '4px 0 0 0', fontWeight: 'bold', fontSize: '14px' }}>{trackedBooking.passengerName}</p>
                        </div>
                        <div>
                          <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8' }}>Seat / Allocation</p>
                          <p style={{ margin: '4px 0 0 0', fontWeight: 'bold', fontSize: '14px' }}>{trackedBooking.seatStatus}</p>
                        </div>
                        <div>
                          <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8' }}>Travel Class</p>
                          <p style={{ margin: '4px 0 0 0', fontWeight: 'bold', fontSize: '14px' }}>Economy / General</p>
                        </div>
                        <div>
                          <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8' }}>Baggage Allowance</p>
                          <p style={{ margin: '4px 0 0 0', fontWeight: 'bold', fontSize: '14px' }}>15 Kg (Check-in)</p>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                        <button style={{ flex: 1, padding: '10px', background: '#f97316', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                          <i className="fa-solid fa-download"></i> Download Ticket
                        </button>
                        <button
                          onClick={() => {
                            if (navigator.share) {
                              navigator.share({
                                title: `${trackedBooking.title} Status`,
                                text: `Check out my journey status for ${trackedBooking.title} (${trackedBooking.number}) from ${trackedBooking.source} to ${trackedBooking.destination}. Status: ${trackedBooking.statusText}`,
                                url: window.location.href,
                              }).catch(console.error);
                            } else {
                              alert(`Sharing Status:\n${trackedBooking.title} (${trackedBooking.number})\n${trackedBooking.source} to ${trackedBooking.destination}\nStatus: ${trackedBooking.statusText}`);
                            }
                          }}
                          style={{ flex: 1, padding: '10px', background: '#e2e8f0', color: '#334155', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                        >
                          <i className="fa-solid fa-share-nodes"></i> Share Status
                        </button>
                      </div>

                      {trackedBooking.stops && trackedBooking.stops.length > 0 && (
                        <div style={{ marginTop: '24px', padding: '16px', background: '#f8fafc', borderRadius: '8px' }}>
                          <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#334155' }}>Live Journey Details</h4>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {trackedBooking.stops.map((stop, idx) => (
                              <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div style={{
                                  width: '12px', height: '12px', borderRadius: '50%',
                                  background: stop.status === 'past' ? '#cbd5e1' : stop.status === 'current' ? '#3b82f6' : '#fff',
                                  border: `2px solid ${stop.status === 'future' ? '#cbd5e1' : (stop.status === 'current' ? '#3b82f6' : '#cbd5e1')}`
                                }}></div>
                                <div style={{ flex: 1, display: 'flex', justifyContent: 'space-between' }}>
                                  <span style={{ fontSize: '14px', color: stop.status === 'past' ? '#94a3b8' : '#0f172a', fontWeight: stop.status === 'current' ? 'bold' : 'normal' }}>{stop.name}</span>
                                  <span style={{ fontSize: '13px', color: stop.status === 'past' ? '#94a3b8' : '#64748b' }}>{stop.time}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )
              ) : (
                <>
                  <div style={{ background: '#f0f9ff', maxWidth: '850px', margin: '0 auto', padding: '12px 24px', borderRadius: '16px' }}>
                    <div style={{ color: '#0f172a', textAlign: 'center', fontSize: '24px', fontWeight: '900', marginBottom: '4px' }}>
                      Passenger Current Status
                    </div>
                    <div>
                      <div style={{ marginBottom: '4px', textAlign: 'center' }}>
                        <p suppressHydrationWarning style={{ fontSize: '12px', color: '#64748b', margin: 0 }}>
                          {new Date().toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })}
                        </p>
                      </div>

                      {searchError && <p style={{ color: '#ef4444', fontSize: '13px', textAlign: 'center', marginTop: '-5px', marginBottom: '10px' }}>{searchError}</p>}

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '0' }}>
                        <select
                          value={trackingType}
                          onChange={(e) => setTrackingType(e.target.value)}
                          style={{ padding: '10px 16px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px', outline: 'none', background: '#f8fafc', fontWeight: '600', color: '#334155' }}
                        >
                          <option value="Train — PNR">Train — PNR</option>
                          <option value="Airline — Flight Number">Airline — Flight Number</option>
                          <option value="Bus — Ticket Number">Bus — Ticket Number</option>
                          <option value="Ship / Cruise Ship — IMO Number">Ship / Cruise Ship — IMO Number</option>
                        </select>

                        <input
                          type="text"
                          placeholder={trackingType.includes('PNR') ? 'Enter PNR No.' : trackingType.includes('Flight') ? 'Enter Flight No.' : trackingType.includes('Ticket') ? 'Enter Ticket No.' : 'Enter IMO No.'}
                          value={pnrInput}
                          onChange={(e) => setPnrInput(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handlePnrSearch()}
                          style={{ border: '1px solid #cbd5e1', padding: '10px 16px', fontSize: '14px', width: '300px', outline: 'none', borderRadius: '8px', background: '#f8fafc' }}
                        />

                        <button
                          onClick={handlePnrSearch}
                          style={{ background: '#0f172a', color: 'white', border: 'none', padding: '10px 24px', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}
                        >
                          Check
                        </button>

                        <button
                          onClick={() => setPnrInput('')}
                          style={{ background: 'transparent', color: '#64748b', border: '1px solid #cbd5e1', padding: '10px 16px', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer', borderRadius: '8px' }}
                        >
                          <i className="fa-solid fa-rotate-right"></i>
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* MY BOOKINGS OVERVIEW */}
          <div style={{ maxWidth: '1400px', margin: '0 auto 40px auto', background: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 4px 10px rgba(0,0,0,0.03)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', marginBottom: '24px' }}>
              <div style={{ display: 'flex' }}>
                <button
                  onClick={() => { setOverviewTab('upcoming'); setShowAllBookings(false); }}
                  style={{ background: 'none', border: 'none', borderBottom: overviewTab === 'upcoming' ? '2px solid #6366f1' : '2px solid transparent', padding: '12px 24px', cursor: 'pointer', fontWeight: 'bold', color: overviewTab === 'upcoming' ? '#0f172a' : '#64748b' }}
                >
                  Upcoming
                </button>
                <button
                  onClick={() => { setOverviewTab('past'); setShowAllBookings(false); }}
                  style={{ background: 'none', border: 'none', borderBottom: overviewTab === 'past' ? '2px solid #6366f1' : '2px solid transparent', padding: '12px 24px', cursor: 'pointer', fontWeight: 'bold', color: overviewTab === 'past' ? '#0f172a' : '#64748b' }}
                >
                  Past Bookings
                </button>
                <button
                  onClick={() => { setOverviewTab('cancelled'); setShowAllBookings(false); }}
                  style={{ background: 'none', border: 'none', borderBottom: overviewTab === 'cancelled' ? '2px solid #6366f1' : '2px solid transparent', padding: '12px 24px', cursor: 'pointer', fontWeight: 'bold', color: overviewTab === 'cancelled' ? '#0f172a' : '#64748b' }}
                >
                  Cancellations
                </button>
                <button
                  onClick={() => { setOverviewTab('groups'); setShowAllBookings(false); }}
                  style={{ background: 'none', border: 'none', borderBottom: overviewTab === 'groups' ? '2px solid #2A1373' : '2px solid transparent', padding: '12px 24px', cursor: 'pointer', fontWeight: 'bold', color: overviewTab === 'groups' ? '#2A1373' : '#64748b', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <i className="fa-solid fa-users"></i>
                  <span>Group Trips</span>
                </button>
              </div>

              {overviewTab !== 'groups' && (
                <button
                  onClick={() => setShowAllBookings(!showAllBookings)}
                  style={{ padding: '8px 20px', background: 'transparent', border: '1px solid #0ea5e9', color: '#0ea5e9', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '6px', transition: 'all 0.2s ease' }}
                >
                  <span>{showAllBookings ? 'Show Less' : 'View All'}</span>
                  <i className={`fa-solid ${showAllBookings ? 'fa-chevron-up' : 'fa-chevron-down'}`} style={{ fontSize: '11px' }}></i>
                </button>
              )}
            </div>

            {overviewTab === 'groups' ? (
              <GroupTripsTab
                userId={getCurrentUserId() || 'guest'}
                userName={(() => {
                  try {
                    const s = localStorage.getItem('sart_user_session');
                    if (s) {
                      const p = JSON.parse(s);
                      const u = p?.user || p;
                      return (
                        u?.name ||
                        u?.fullName ||
                        u?.username ||
                        (typeof u?.email === 'string' && u.email.includes('@') ? u.email.split('@')[0] : '') ||
                        'Traveler'
                      );
                    }
                  } catch {}
                  return 'Traveler';
                })()}
                userBookings={allBookingsSource}
              />
            ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px' }}>
              {displayedOverviewBookings.map((booking, idx) => (
                <BookingCardItem
                  key={idx}
                  booking={booking}
                  overviewTab={overviewTab === 'cancelled' ? 'cancelled' : overviewTab === 'past' ? 'past' : 'upcoming'}
                  onViewDetails={(b) => {
                    if (overviewTab === 'cancelled' || b.isCancelled) {
                      setSelectedGlobalBooking({ ...b, isCancelled: true });
                      return;
                    }
                    if (b.coach === 'METRO' && b.extraData) {
                      try {
                        const parsed = typeof b.extraData === 'string' ? JSON.parse(b.extraData) : b.extraData;
                        setSelectedMetroTicket(parsed);
                        setMetroQrIndex(0);
                        return;
                      } catch {
                        // fallback
                      }
                    }
                    if (isFlightBooking(b)) {
                      setSelectedFlightTicket(formatFlightBoardingPass(b, false));
                    } else if (isTrainBooking(b)) {
                      // Open the Train e-ticket modal for train bookings
                      let extra: any = {};
                      try {
                        if (b.extraData) extra = typeof b.extraData === 'string' ? JSON.parse(b.extraData) : b.extraData;
                      } catch (e) { }

                      const paxList = b.passengers || extra.passengers || extra.allPassengers || [];
                      const coach = b.coach || extra.coach || 'C1';
                      const startBerth = Number(b.berthNo || extra.berthNo || 36);

                      const paxFormatted = paxList.length > 0
                        ? paxList.map((p: any, i: number) => ({
                          name: p.name || b.passengerName || 'PASSENGER',
                          age: p.age || 28,
                          gender: p.gender || 'Male',
                          bookingStatus: `CNF/${coach}/${startBerth + i * 2}/${p.berthPreference || 'NC'}`,
                          currentStatus: `CNF/${coach}/${startBerth + i * 2}/${p.berthPreference || 'NC'}`
                        }))
                        : [{
                          name: b.passengerName || 'PASSENGER',
                          age: 28,
                          gender: 'Male',
                          bookingStatus: `CNF/${coach}/${startBerth}/NC`,
                          currentStatus: `CNF/${coach}/${startBerth}/NC`
                        }];

                      setSelectedTicketForPdf({
                        pnr: b.pnr || extra.pnr || `${Math.floor(1000000000 + Math.random() * 9000000000)}`,
                        trainNumber: extra.trainNumber || b.number?.replace(/\D/g, '') || '12007',
                        trainName: extra.trainName || b.title?.replace(/\(\d+\)/, '').trim() || 'Mas Mys Shatabdi',
                        classCode: b.classCode || extra.classCode || b.subType || 'CC',
                        source: extra.source || b.source || 'Mgr Chennai Ctl (MAS)',
                        sourceCode: extra.sourceCode || b.sourceCode || 'MAS',
                        sourceTime: extra.sourceTime || b.sourceTime || '06:00 AM',
                        sourceDate: extra.dateOfJourney || b.sourceDate || '16 Nov, 2026',
                        destination: extra.destination || b.destination || 'Ksr Bengaluru (SBC)',
                        destinationCode: extra.destinationCode || b.destinationCode || 'SBC',
                        destinationTime: extra.destinationTime || b.destinationTime || '10:30 AM',
                        destinationDate: extra.destinationDate || b.destinationDate || b.sourceDate || '16 Nov, 2026',
                        boardingStation: extra.boardingStation || b.boardingStation || b.source || 'Mgr Chennai Ctl (MAS)',
                        departureTime: extra.departureTime || b.sourceTime || '06:00 AM',
                        departureDate: extra.dateOfJourney || b.sourceDate || '16 Nov, 2026',
                        bookingDate: extra.dateOfJourney ? `${extra.dateOfJourney} | 07:05PM` : `${b.sourceDate} 07:05 PM`,
                        transactionId: b.txnId || extra.txnId || extra.paymentDetails?.txnId || `${Date.now()}${Math.floor(10 + Math.random() * 90)}`,
                        passengers: paxFormatted,
                        fare: Number(extra.fare || (b.transactionAmount ? (b.transactionAmount - 12.7) : 1055)),
                        convenienceFee: 11.80,
                        insurancePremium: 0.90,
                        totalFare: Number(b.transactionAmount || extra.paymentDetails?.amount || 1067.25),
                        autoPrint: false
                      });
                    } else {
                      setSelectedGlobalBooking(b);
                    }
                  }}
                  onDownloadTicket={(b) => {
                    if (b.coach === 'METRO' && b.extraData) {
                      try {
                        const parsed = typeof b.extraData === 'string' ? JSON.parse(b.extraData) : b.extraData;
                        setSelectedMetroTicket(parsed);
                        setMetroQrIndex(0);
                        return;
                      } catch {
                        // fallback
                      }
                    }
                    if (isFlightBooking(b)) {
                      setSelectedFlightTicket(formatFlightBoardingPass(b, true));
                    } else if (isTrainBooking(b)) {
                      let extra: any = {};
                      try {
                        if (b.extraData) extra = typeof b.extraData === 'string' ? JSON.parse(b.extraData) : b.extraData;
                      } catch (e) { }

                      const paxList = b.passengers || extra.passengers || extra.allPassengers || [];
                      const coach = b.coach || extra.coach || 'C1';
                      const startBerth = Number(b.berthNo || extra.berthNo || 36);

                      const paxFormatted = paxList.length > 0
                        ? paxList.map((p: any, i: number) => ({
                          name: p.name || b.passengerName || 'PASSENGER',
                          age: p.age || 28,
                          gender: p.gender || 'Male',
                          bookingStatus: `CNF/${coach}/${startBerth + i * 2}/${p.berthPreference || 'NC'}`,
                          currentStatus: `CNF/${coach}/${startBerth + i * 2}/${p.berthPreference || 'NC'}`
                        }))
                        : [{
                          name: b.passengerName || 'PASSENGER',
                          age: 28,
                          gender: 'Male',
                          bookingStatus: `CNF/${coach}/${startBerth}/NC`,
                          currentStatus: `CNF/${coach}/${startBerth}/NC`
                        }];

                      setSelectedTicketForPdf({
                        pnr: b.pnr || extra.pnr || `${Math.floor(1000000000 + Math.random() * 9000000000)}`,
                        trainNumber: extra.trainNumber || b.number?.replace(/\D/g, '') || '12007',
                        trainName: extra.trainName || b.title?.replace(/\(\d+\)/, '').trim() || 'Mas Mys Shatabdi',
                        classCode: b.classCode || extra.classCode || b.subType || 'CC',
                        source: extra.source || b.source || 'Mgr Chennai Ctl (MAS)',
                        sourceCode: extra.sourceCode || b.sourceCode || 'MAS',
                        sourceTime: extra.sourceTime || b.sourceTime || '06:00 AM',
                        sourceDate: extra.dateOfJourney || b.sourceDate || '16 Nov, 2026',
                        destination: extra.destination || b.destination || 'Ksr Bengaluru (SBC)',
                        destinationCode: extra.destinationCode || b.destinationCode || 'SBC',
                        destinationTime: extra.destinationTime || b.destinationTime || '10:30 AM',
                        destinationDate: extra.destinationDate || b.destinationDate || b.sourceDate || '16 Nov, 2026',
                        boardingStation: extra.boardingStation || b.boardingStation || b.source || 'Mgr Chennai Ctl (MAS)',
                        departureTime: extra.departureTime || b.sourceTime || '06:00 AM',
                        departureDate: extra.dateOfJourney || b.sourceDate || '16 Nov, 2026',
                        bookingDate: extra.dateOfJourney ? `${extra.dateOfJourney} | 07:05PM` : `${b.sourceDate} 07:05 PM`,
                        transactionId: b.txnId || extra.txnId || extra.paymentDetails?.txnId || `${Date.now()}${Math.floor(10 + Math.random() * 90)}`,
                        passengers: paxFormatted,
                        fare: Number(extra.fare || (b.transactionAmount ? (b.transactionAmount - 12.7) : 1055)),
                        convenienceFee: 11.80,
                        insurancePremium: 0.90,
                        totalFare: Number(b.transactionAmount || extra.paymentDetails?.amount || 1067.25),
                        autoPrint: true
                      });
                    } else {
                      setSelectedGlobalBooking(b);
                    }
                  }}
                  onCancelBooking={handleCancelBooking}
                  onSwapBerth={(b) => setSwapTargetBooking(b)}
                  swapBadgeText={getSwapBadgeForBooking(booking)}
                />
              ))}
            </div>
            )}
          </div>

          {/* TOP ROUTES */}
          <div style={{ marginTop: '40px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
              <div>
                <h2 style={{ fontSize: '24px', fontWeight: '800', color: '#0f172a', margin: 0 }}>Your Rides</h2>
                <p style={{ margin: '4px 0 0 0', color: '#64748b', fontSize: '14px' }}>Your frequent journeys this year</p>
              </div>
              <button
                onClick={() => setShowMoreDestinations(!showMoreDestinations)}
                style={{ padding: '8px 24px', background: 'transparent', border: '1px solid #0ea5e9', color: '#0ea5e9', borderRadius: '4px', fontWeight: 'bold', cursor: 'pointer', whiteSpace: 'nowrap' }}
              >
                {showMoreDestinations ? 'View Less' : 'View All'}
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '40px' }}>
              {[
                { from: 'Bengaluru', to: 'Hyderabad', options: '170', img: 'https://images.unsplash.com/photo-1542296332-2e4473faf563?auto=format&fit=crop&w=500&q=80', mode: 'Flight' },
                { from: 'Indore', to: 'Bhopal', options: '215', img: 'https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&w=500&q=80', mode: 'Train' },
                { from: 'Mumbai Port', to: 'Goa Port', options: '170', img: 'https://images.unsplash.com/photo-1599640842225-85d111c60e6b?auto=format&fit=crop&w=500&q=80', mode: 'Ship' },
                { from: 'Mumbai', to: 'Chennai', options: '180', img: 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=500&q=80', mode: 'Car' },
                ...(showMoreDestinations ? [
                  { from: 'Chennai', to: 'Coimbatore', options: '145', img: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=500&q=80', mode: 'Bus' },
                  { from: 'Mumbai', to: 'Pune', options: '300', img: 'https://thumbs.dreamstime.com/b/passenger-airliner-flight-17934723.jpg', mode: 'Flight' },
                  { from: 'Kochi', to: 'Trivandrum', options: '120', img: 'https://images.unsplash.com/photo-1548574505-5e239809ee19?auto=format&fit=crop&w=500&q=80', mode: 'Ship' },
                  { from: 'Delhi', to: 'Agra', options: '250', img: 'https://imgd-ct.aeplcdn.com/370x208/n/cw/ec/200003/gravite-exterior-right-front-three-quarter-6.jpeg?isig=0&q=80', mode: 'Car' }
                ] : [])
              ].map((route, i) => (
                <div key={i} style={{ borderRadius: '12px', overflow: 'hidden', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', background: 'white', display: 'flex', flexDirection: 'column' }}>
                  <div style={{ height: '160px', position: 'relative' }}>
                    <img src={route.img} alt={route.mode} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <div style={{ position: 'absolute', top: '12px', right: '12px', background: 'rgba(0,0,0,0.6)', color: 'white', padding: '4px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase' }}>{route.mode}</div>
                  </div>
                  <div style={{ padding: '16px' }}>
                    <div style={{ fontWeight: 'bold', fontSize: '16px', color: '#0f172a', marginBottom: '8px' }}>{route.from} <i className="fa-solid fa-arrow-right" style={{ fontSize: '12px', margin: '0 8px', color: '#94a3b8' }}></i> {route.to}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontSize: '13px', color: '#64748b' }}>{route.options} Options</div>
                      <a href="#" style={{ color: '#0ea5e9', fontSize: '13px', fontWeight: 'bold', textDecoration: 'none' }}>View <i className="fa-solid fa-angle-right"></i></a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* EXCLUSIVE UPSELL OFFERS HEADER */}
          <div style={{ marginTop: '60px', marginBottom: '20px', padding: '32px', background: 'linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%)', borderRadius: '16px', border: '1px solid #fed7aa', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ maxWidth: '80%' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                <span style={{ background: '#f97316', color: 'white', padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px' }}>Special Offers</span>
                <h2 style={{ fontSize: '24px', fontWeight: '800', color: '#9a3412', margin: 0 }}>Explore New Ways to Travel!</h2>
              </div>
              <p style={{ margin: 0, color: '#7c2d12', fontSize: '15px', lineHeight: '1.6' }}>
                We noticed you travel frequently by train and bus. Why not upgrade your journey? Check out these exclusive, limited-time offers on flights, luxury cruises, and comfortable cabs curated just for you based on your favorite routes.
              </p>
            </div>
            <div style={{ fontSize: '40px', color: '#ea580c' }}>
              <i className="fa-solid fa-gift"></i>
            </div>
          </div>

          {/* DESTINATIONS / DIRECT FLIGHTS */}
          <div style={{ marginBottom: '40px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
              <div>
                <h2 style={{ fontSize: '24px', fontWeight: '800', color: '#b91c1c', margin: '0 0 8px 0', textTransform: 'uppercase' }}>Your Journey, Our Best Offers</h2>
                <p style={{ color: '#475569', margin: 0, maxWidth: '800px', lineHeight: '1.5' }}>Discover great travel offers that make more destinations affordable. Choose where you want to go, compare your travel options, and start your journey .</p>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
              {[
                { from: 'Dubai', to: 'Thiruvananthapuram', img: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=500&q=80', offer: '15% Off with SBI Card' },
                { from: 'Hyderabad', to: 'Chennai', img: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=500&q=80', offer: 'Festive Sale: 10% Off' },
                { from: 'Dubai', to: 'Hyderabad', img: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=500&q=80', offer: 'Flat ₹500 Cashback' },
                { from: 'Dubai', to: 'Lucknow', img: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=500&q=80', offer: 'Zero Cancellation Fee' },
                { from: 'Bangalore', to: 'Singapore', img: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&w=500&q=80', offer: 'Zero Cancellation Fee' },
                { from: 'Dubai', to: 'Amritsar', img: 'https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=500&q=80', offer: 'Flat ₹500 Cashback' },
                { from: 'Chennai', to: 'Mangalore', img: 'https://mangalore-tourism.com/wp-content/uploads/2025/07/golden-temple.jpg', offer: 'Flat ₹500 Cashback' },
                { from: 'Delhi', to: 'Singapore', img: 'https://images.unsplash.com/photo-1565967511849-76a60a516170?auto=format&fit=crop&w=500&q=80', offer: 'Zero Cancellation Fee' }
              ].map((route, i) => (
                <div key={i} style={{ background: 'white', borderRadius: '0', overflow: 'hidden', border: '1px solid #f1f5f9' }}>
                  <img src={route.img} alt={`${route.from} to ${route.to}`} style={{ width: '100%', height: '180px', objectFit: 'cover' }} />
                  <div style={{ padding: '24px 20px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', position: 'relative' }}>
                      {/* Dotted line connecting the locations */}
                      <div style={{ position: 'absolute', left: '7px', top: '16px', bottom: '16px', borderLeft: '2px dotted #cbd5e1' }}></div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ width: '16px', height: '16px', borderRadius: '50%', border: '3px solid #cbd5e1', background: 'white', zIndex: 1 }}></div>
                        <span style={{ fontSize: '15px', color: '#334155', fontWeight: '500' }}>{route.from}</span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ width: '16px', height: '16px', borderRadius: '50%', border: '3px solid #cbd5e1', background: 'white', zIndex: 1 }}></div>
                        <span style={{ fontSize: '15px', color: '#334155', fontWeight: '500' }}>{route.to}</span>
                      </div>
                    </div>

                    {route.offer && (
                      <div style={{ marginTop: '24px', display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '6px 12px', background: '#fef2f2', color: '#e11d48', fontSize: '11px', fontWeight: '800', borderRadius: '4px', textTransform: 'uppercase' }}>
                        <i className="fa-solid fa-tag"></i> {route.offer}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* SHIPS / RECOMMENDED FOR YOU */}
          <div style={{ marginBottom: '60px' }}>

            <h2 style={{ fontSize: '28px', fontWeight: '900', textTransform: 'uppercase', marginBottom: '24px', color: '#0f172a' }}>Recommended For You</h2>
            <div style={{ display: 'flex', gap: '24px', borderBottom: '1px solid #e2e8f0', marginBottom: '24px' }}>
              <span style={{ paddingBottom: '12px', borderBottom: '2px solid #2563eb', color: '#2563eb', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer' }}>Singapore</span>
              <span style={{ paddingBottom: '12px', color: '#64748b', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer' }}>Shanghai</span>
              <span style={{ paddingBottom: '12px', color: '#64748b', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer' }}>Europe</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px' }}>
              {[
                { title: '2 Nights Weekend Getaway Cruise', ship: 'Navigator of the Seas', loc: 'From Singapore, Singapore', price: '₹18,500 /person', img: 'https://images.unsplash.com/photo-1534008897995-27a23e859048?auto=format&fit=crop&w=400&q=80' },
                { title: '3 Nights Penang Cruise', ship: 'Navigator of the Seas', loc: 'From Singapore, Singapore', price: '₹19,900 /person', img: 'https://images.unsplash.com/photo-1548574505-5e239809ee19?auto=format&fit=crop&w=400&q=80' },
                { title: '3 Nights Penang Cruise', ship: 'Quantum of the Seas', loc: 'From Singapore, Singapore', price: '₹22,500 /person', img: 'https://www.melancong.my/wp-content/uploads/2021/11/Star-Pisces.jpg' },
                { title: '4 Nights Penang & Phuket Cruise', ship: 'Navigator of the Seas', loc: 'From Singapore, Singapore', price: '₹28,500 /person', img: 'https://gangwaze.supabase.co/storage/v1/render/image/public/system/ships/navigator-of-the-seas.jpg?resize=cover&width=1400&height=820&quality=80' }
              ].map((cruise, i) => (
                <div key={i}>
                  <img src={cruise.img} alt={cruise.title} style={{ width: '100%', height: '180px', objectFit: 'cover', borderRadius: '12px', marginBottom: '12px' }} />
                  <h4 style={{ margin: '0 0 8px 0', fontSize: '16px', color: '#0f172a', fontWeight: 'bold' }}>{cruise.title}</h4>
                  <div style={{ fontSize: '12px', color: '#64748b', display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '16px' }}>
                    <span><i className="fa-solid fa-ship" style={{ width: '16px' }}></i> {cruise.ship}</span>
                    <span><i className="fa-solid fa-location-dot" style={{ width: '16px' }}></i> {cruise.loc}</span>
                  </div>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>Starting from*</div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
                    <span style={{ fontSize: '20px', fontWeight: 'bold', color: '#0f172a' }}>{cruise.price}</span>
                    <span style={{ fontSize: '11px', color: '#64748b' }}>/person</span>
                  </div>
                  <a href="#" style={{ color: '#2563eb', fontSize: '13px', fontWeight: 'bold', display: 'inline-block', marginTop: '8px', textDecoration: 'none' }}>View dates <i className="fa-solid fa-angle-right"></i></a>
                </div>
              ))}
            </div>
          </div>

          {/* OFFERS SECTION */}
          <div className="offers-section" style={{ marginTop: '48px', marginBottom: '24px' }}>
            <h2 style={{ fontSize: '24px', fontWeight: '800', marginBottom: '24px', color: '#0f172a' }}>Special Offers</h2>
            <div className="offers-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>

              {/* Offer 1 */}
              <div className="offer-card" style={{ background: '#0f172a', borderRadius: '16px', overflow: 'hidden', color: 'white', display: 'flex', flexDirection: 'column', position: 'relative' }}>
                <div style={{ padding: '32px', flex: 1, position: 'relative', zIndex: 1 }}>
                  <p style={{ margin: '0 0 8px 0', fontSize: '15px' }}>Stand a chance to win</p>
                  <h4 style={{ fontSize: '36px', margin: '0 0 4px 0', fontWeight: '800' }}>2,00,000</h4>
                  <p style={{ fontSize: '15px', color: '#38bdf8', marginBottom: '32px' }}>IndiGo BluChips</p>

                  <p style={{ fontSize: '13px', margin: '0 0 4px 0' }}>Earn <strong style={{ fontSize: '18px' }}>2x</strong> IndiGo BluChips</p>
                  <p style={{ fontSize: '12px', color: '#94a3b8' }}>on IndiGoStretch, flights & partner spends</p>
                </div>
                <div style={{ position: 'absolute', top: '24px', left: '24px', border: '1px solid #38bdf8', padding: '12px', borderRadius: '8px', transform: 'rotate(-15deg)', opacity: 0.8 }}>
                  <h3 style={{ margin: 0, color: '#38bdf8', fontSize: '18px', textAlign: 'center', lineHeight: 1.2 }}>Blu<br />October<br />Festival</h3>
                </div>
                <p style={{ position: 'absolute', bottom: '16px', left: '24px', fontSize: '10px', color: '#64748b', margin: 0 }}>T&C apply.</p>
              </div>

              {/* Offer 2 */}
              <div className="offer-card" style={{ background: '#0a0a0a', borderRadius: '16px', overflow: 'hidden', color: 'white', display: 'flex', flexDirection: 'column', position: 'relative' }}>
                <div style={{ padding: '32px', flex: 1, zIndex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '16px' }}>
                    <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#94a3b8' }}>IndiGo BluChip</span>
                  </div>
                  <h3 style={{ fontSize: '22px', margin: '0 0 12px 0', lineHeight: 1.4, fontWeight: '600' }}>Earn 2x IndiGo Bluchips on every<br />Cab booking</h3>
                  <p style={{ fontSize: '16px', color: '#e2e8f0', marginBottom: '32px' }}>Reserve your ride for just ₹1*</p>
                  <button style={{ background: '#334155', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '24px', fontSize: '12px', cursor: 'pointer' }}>Limited-time offer</button>
                </div>
                <div style={{ position: 'absolute', bottom: '24px', right: '24px', border: '1px solid #38bdf8', padding: '12px', borderRadius: '8px', transform: 'rotate(15deg)', opacity: 0.8 }}>
                  <h3 style={{ margin: 0, color: '#38bdf8', fontSize: '14px', textAlign: 'center', lineHeight: 1.2 }}>Blu<br />October<br />Festival</h3>
                </div>
              </div>

              {/* Offer 3 */}
              <div className="offer-card" style={{ background: '#0284c7', borderRadius: '16px', overflow: 'hidden', color: 'white', display: 'flex', flexDirection: 'column', position: 'relative' }}>
                <div style={{ padding: '32px', flex: 1, zIndex: 1 }}>
                  <h3 style={{ fontSize: '28px', margin: '0 0 8px 0', fontWeight: '800' }}>Hotels on IndiGo</h3>
                  <p style={{ fontSize: '15px', margin: '0 0 24px 0', opacity: 0.9, lineHeight: 1.4 }}>Earn IndiGo BluChips on hotels and<br />redeem for flights.</p>

                  <div style={{ display: 'flex', gap: '8px', fontSize: '12px', flexWrap: 'wrap', marginBottom: '48px' }}>
                    <span style={{ border: '1px dashed rgba(255,255,255,0.6)', padding: '6px 10px', borderRadius: '4px' }}><i className="fa-solid fa-bed"></i> 7 lakh+ hotels</span>
                    <span style={{ border: '1px dashed rgba(255,255,255,0.6)', padding: '6px 10px', borderRadius: '4px' }}><i className="fa-regular fa-calendar-check"></i> Free cancellation</span>
                  </div>

                  <button style={{ background: 'transparent', color: 'white', border: '1px solid white', padding: '8px 16px', borderRadius: '24px', fontSize: '12px', cursor: 'pointer' }}>Book now on goIndiGo.in</button>
                </div>

                {/* Decorative background image simulation */}
                <div style={{ position: 'absolute', bottom: 0, right: 0, width: '100%', height: '50%', background: 'linear-gradient(to top, rgba(14,165,233,1) 0%, rgba(14,165,233,0) 100%)', zIndex: 0 }}></div>
              </div>

            </div>
          </div>
        </div>
      </section>
    );
  }

  const category = getCategory(selectedVehicleType);

  return (
    <section className={`tab-screen ${globalActiveTab === 'booking' ? 'active' : ''}`} id="tab-booking">

      {/* Global Booking Details Modal */}
      {selectedGlobalBooking && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15,23,42,0.8)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div style={{ width: '100%', maxWidth: '800px', background: 'white', borderRadius: '16px', display: 'flex', overflow: 'hidden', maxHeight: '90vh' }}>

            {/* Left: Details */}
            <div style={{ flex: 1, padding: '30px', overflowY: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
                <div>
                  <h2 style={{ margin: '0 0 4px 0', fontSize: '20px', color: '#0f172a' }}>{selectedGlobalBooking.title}</h2>
                  <div style={{ fontSize: '13px', color: '#64748b' }}>Booking ID: {selectedGlobalBooking.bookingId}</div>
                </div>
                <button onClick={() => setSelectedGlobalBooking(null)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#64748b' }}>
                  <i className="fa-solid fa-xmark"></i>
                </button>
              </div>

              <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '8px', marginBottom: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
                  <div>
                    <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 'bold' }}>FROM</div>
                    <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#0f172a' }}>{selectedGlobalBooking.source}</div>
                    <div style={{ fontSize: '13px', color: '#0f172a' }}>{selectedGlobalBooking.sourceTime}, {selectedGlobalBooking.sourceDate}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 'bold' }}>TO</div>
                    <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#0f172a' }}>{selectedGlobalBooking.destination}</div>
                    <div style={{ fontSize: '13px', color: '#0f172a' }}>{selectedGlobalBooking.destinationTime}, {selectedGlobalBooking.destinationDate}</div>
                  </div>
                </div>
                <div style={{ borderTop: '1px dashed #cbd5e1', paddingTop: '16px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                  <div>
                    <div style={{ fontSize: '11px', color: '#64748b' }}>Passenger Name</div>
                    <div style={{ fontSize: '14px', fontWeight: 'bold' }}>John Doe</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: '#64748b' }}>Contact Number</div>
                    <div style={{ fontSize: '14px', fontWeight: 'bold' }}>+91 9876543210</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: '#64748b' }}>Email Address</div>
                    <div style={{ fontSize: '14px', fontWeight: 'bold' }}>john.doe@example.com</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: '#64748b' }}>Address</div>
                    <div style={{ fontSize: '14px', fontWeight: 'bold' }}>123 Main St, Bangalore, India</div>
                  </div>
                </div>
              </div>

              {selectedGlobalBooking.isCancelled ? (
                <>
                  <h3 style={{ fontSize: '16px', margin: '0 0 16px 0', borderBottom: '1px solid #e2e8f0', paddingBottom: '8px', color: '#ef4444' }}>Cancellation & Refund Details</h3>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: '8px' }}>
                    <span style={{ color: '#64748b' }}>Base Fare Paid</span>
                    <span style={{ fontWeight: 'bold' }}>₹4,500</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: '8px' }}>
                    <span style={{ color: '#64748b' }}>Taxes & Fees Paid</span>
                    <span style={{ fontWeight: 'bold' }}>₹320</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: '8px', borderBottom: '1px dashed #cbd5e1', paddingBottom: '8px' }}>
                    <span style={{ color: '#64748b' }}>Total Amount Paid</span>
                    <span style={{ fontWeight: 'bold' }}>₹4,720</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: '8px', marginTop: '16px' }}>
                    <span style={{ color: '#64748b' }}>Cancellation Penalty</span>
                    <span style={{ fontWeight: 'bold', color: '#ef4444' }}>-₹1,200</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: '8px' }}>
                    <span style={{ color: '#64748b' }}>GST & Govt Taxes on Cancellation</span>
                    <span style={{ fontWeight: 'bold', color: '#ef4444' }}>-₹216</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: '8px', borderBottom: '1px dashed #cbd5e1', paddingBottom: '8px' }}>
                    <span style={{ color: '#64748b' }}>Platform Convenience Fee (Non-refundable)</span>
                    <span style={{ fontWeight: 'bold', color: '#ef4444' }}>-₹100</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '18px', marginBottom: '16px', marginTop: '16px' }}>
                    <span style={{ fontWeight: 'bold', color: '#10b981' }}>Total Refund Amount</span>
                    <span style={{ fontWeight: 'bold', color: '#10b981' }}>₹3,204</span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', fontSize: '12px', color: '#64748b' }}>
                    <span style={{ background: '#ecfdf5', color: '#10b981', padding: '4px 8px', borderRadius: '4px', fontWeight: 'bold' }}><i className="fa-solid fa-check-circle"></i> Refunded Successfully</span>
                    <span style={{ background: '#f1f5f9', padding: '4px 8px', borderRadius: '4px' }}>Ref: RFND987654321</span>
                  </div>
                  <p suppressHydrationWarning style={{ fontSize: '12px', color: '#64748b', marginTop: '16px', background: '#f8fafc', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <strong>Note:</strong> The refund of ₹3,204 has been successfully processed and credited to the original payment method (Credit Card **** 1234) on {new Date().toLocaleDateString('en-IN')}. It may take 3-5 business days to reflect in your bank statement.
                  </p>
                </>
              ) : (
                <>
                  <h3 style={{ fontSize: '16px', margin: '0 0 16px 0', borderBottom: '1px solid #e2e8f0', paddingBottom: '8px' }}>Transaction & Payment Details</h3>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: '8px' }}>
                    <span style={{ color: '#64748b' }}>Base Fare</span>
                    <span style={{ fontWeight: 'bold' }}>₹4,500</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: '8px' }}>
                    <span style={{ color: '#64748b' }}>Taxes & Fees</span>
                    <span style={{ fontWeight: 'bold' }}>₹320</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: '8px', borderBottom: '1px dashed #cbd5e1', paddingBottom: '8px' }}>
                    <span style={{ color: '#64748b' }}>Discount</span>
                    <span style={{ fontWeight: 'bold', color: '#10b981' }}>-₹100</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '16px', marginBottom: '16px' }}>
                    <span style={{ fontWeight: 'bold', color: '#0f172a' }}>Total Amount Paid</span>
                    <span style={{ fontWeight: 'bold', color: '#0f172a' }}>₹4,720</span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', fontSize: '12px', color: '#64748b' }}>
                    <span style={{ background: '#f1f5f9', padding: '4px 8px', borderRadius: '4px' }}>Paid via Credit Card **** 1234</span>
                    <span style={{ background: '#f1f5f9', padding: '4px 8px', borderRadius: '4px' }}>Txn ID: TXN987654321</span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {category === 'Road' && <RoadBooking selectedVehicleType={selectedVehicleType} handleBackToFleet={handleBackToFleet} />}
      {category === 'Sea' && <SeaBooking selectedVehicleType={selectedVehicleType} handleBackToFleet={handleBackToFleet} />}
      {category === 'Air' && <AirBooking selectedVehicleType={selectedVehicleType} handleBackToFleet={handleBackToFleet} />}
      {category === 'Train' && <TrainBooking selectedVehicleType={selectedVehicleType} handleBackToFleet={handleBackToFleet} />}

      {/* Full Laptop Electronic Reservation Slip (ERS) Printable Modal */}
      {selectedTicketForPdf && (
        <TrainTicketPdfModal
          ticket={selectedTicketForPdf}
          onClose={() => setSelectedTicketForPdf(null)}
        />
      )}

      {/* Flight Boarding Pass Printable Modal */}
      {selectedFlightTicket && (
        <FlightBoardingPassModal
          data={selectedFlightTicket}
          onClose={() => setSelectedFlightTicket(null)}
        />
      )}

      {/* Metro QR Ticket Popup Modal */}
      {selectedMetroTicket && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
          onClick={() => setSelectedMetroTicket(null)}
        >
          <div
            className="bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden w-full max-w-4xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-slate-50 border-b border-slate-200 px-6 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-sm font-extrabold text-[#2A1373]">
                  Ticket: {metroQrIndex + 1} / {Math.max(1, selectedMetroTicket.qrTickets?.length || 1)}
                </span>
                <span className="text-xs font-bold text-slate-500">
                  {selectedMetroTicket.cityName || 'Metro QR Ticket'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {Array.isArray(selectedMetroTicket.qrTickets) && selectedMetroTicket.qrTickets.length > 0 && (
                  <>
                    <button
                      type="button"
                      disabled={metroQrIndex === 0}
                      onClick={() => setMetroQrIndex((i) => Math.max(0, i - 1))}
                      className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-[#2A1373] font-bold disabled:opacity-30 cursor-pointer flex items-center justify-center"
                    >
                      ‹
                    </button>
                    <button
                      type="button"
                      disabled={metroQrIndex >= selectedMetroTicket.qrTickets.length - 1}
                      onClick={() =>
                        setMetroQrIndex((i) => Math.min(selectedMetroTicket.qrTickets.length - 1, i + 1))
                      }
                      className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-[#2A1373] font-bold disabled:opacity-30 cursor-pointer flex items-center justify-center"
                    >
                      ›
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedMetroTicket(null)}
                  className="ml-2 text-slate-600 hover:text-slate-900 text-xs font-bold px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12">
              {/* Left QR Stub */}
              <div className="md:col-span-4 p-6 text-center space-y-4 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r-2 border-dashed border-slate-200">
                <DeterministicQR
                  value={
                    selectedMetroTicket.qrTickets?.[metroQrIndex]?.qrPayload ||
                    selectedMetroTicket.ticketId ||
                    'SART-METRO'
                  }
                  size={176}
                />

                {Array.isArray(selectedMetroTicket.qrTickets) && selectedMetroTicket.qrTickets.length > 1 && (
                  <div className="flex items-center justify-center gap-2">
                    {selectedMetroTicket.qrTickets.map((_: unknown, idx: number) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setMetroQrIndex(idx)}
                        className={`h-2 rounded-full transition-all cursor-pointer ${idx === metroQrIndex ? 'w-6 bg-[#FF5201]' : 'w-2 bg-slate-300'
                          }`}
                        aria-label={`Ticket ${idx + 1}`}
                      />
                    ))}
                  </div>
                )}

                <div>
                  <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Ticket ID</div>
                  <div className="font-mono text-sm font-bold text-[#2A1373] mt-0.5">
                    {selectedMetroTicket.ticketId}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    Valid Upto: <strong className="text-slate-700">{selectedMetroTicket.validUpto}</strong>
                  </div>
                </div>
              </div>

              {/* Right Route & Details */}
              <div className="md:col-span-8 p-6 space-y-5 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold uppercase text-slate-400">From</div>
                    <div className="text-lg font-extrabold text-slate-900">
                      {selectedMetroTicket.route?.origin?.name}
                    </div>
                    <span className="inline-block mt-1.5 bg-[#2A1373] text-white text-[11px] font-bold px-2.5 py-0.5 rounded-md">
                      Platform No.: {selectedMetroTicket.route?.origin?.platformNo || 1}
                    </span>
                  </div>

                  <div className="w-9 h-9 rounded-full bg-orange-50 text-[#FF5201] flex items-center justify-center shrink-0 font-bold">
                    →
                  </div>

                  <div className="text-right">
                    <div className="text-[11px] font-bold uppercase text-slate-400">To</div>
                    <div className="text-lg font-extrabold text-slate-900">
                      {selectedMetroTicket.route?.destination?.name}
                    </div>
                    <span className="inline-block mt-1.5 bg-slate-100 text-slate-600 text-[11px] font-semibold px-2.5 py-0.5 rounded-md">
                      {selectedMetroTicket.route?.destination?.line}
                    </span>
                  </div>
                </div>

                {selectedMetroTicket.route?.requiresChange && selectedMetroTicket.route?.interchange && (
                  <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 text-xs text-amber-900">
                    <span className="font-bold">Interchange Station:</span> Change at{' '}
                    <strong>{selectedMetroTicket.route.interchange.stationName}</strong> → Switch to{' '}
                    <strong>{selectedMetroTicket.route.interchange.switchToLine}</strong> →{' '}
                    <strong>Platform {selectedMetroTicket.route.interchange.switchToPlatform}</strong>
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100 text-center">
                  <div>
                    <div className="text-[10px] font-bold uppercase text-slate-400">Type</div>
                    <div className="text-xs font-bold text-slate-800 mt-0.5">
                      {selectedMetroTicket.journeyType === 'ONE_WAY' ? 'One Way' : 'With Return'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase text-slate-400">Passengers</div>
                    <div className="text-xs font-bold text-slate-800 mt-0.5">
                      {selectedMetroTicket.passengers}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase text-slate-400">Booked On</div>
                    <div className="text-[11px] font-bold text-slate-800 mt-0.5">
                      {String(selectedMetroTicket.bookedAt || '').split(',')[0]}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase text-slate-400">Total Fare</div>
                    <div className="text-sm font-black text-[#2A1373] mt-0.5">
                      ₹{selectedMetroTicket.totalFare}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="py-3 px-4 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-[#2A1373] font-bold text-sm cursor-pointer transition"
                  >
                    Download
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(
                        `SART Metro Ticket ${selectedMetroTicket.ticketId}: ${selectedMetroTicket.route?.origin?.name} -> ${selectedMetroTicket.route?.destination?.name}`
                      );
                    }}
                    className="py-3 px-4 rounded-xl bg-orange-50 hover:bg-orange-100 text-[#FF5201] font-bold text-sm cursor-pointer transition"
                  >
                    Share Ticket
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
