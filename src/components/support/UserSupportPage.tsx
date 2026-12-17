'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSartStore } from '@/store/useSartStore';

interface SupportMessage {
  sender: 'user' | 'agent' | 'bot';
  text: string;
  timestamp: string;
}

interface SupportTicket {
  _id: string;
  ticketId: string;
  userId: string;
  userName: string;
  phone: string;
  email: string;
  city: string;
  category: string;
  rideId: string | null;
  subject: string;
  description: string;
  status: 'Open' | 'In Progress' | 'Resolved' | 'Closed';
  priority: 'Low' | 'Medium' | 'High';
  messages: SupportMessage[];
  createdAt: string;
  updatedAt: string;
}

interface HelpCategory {
  id: string;
  title: string;
  icon: string;
  iconColor: string;
  bgColor: string;
  summary: string;
  faqs: { q: string; a: string }[];
}

const HELP_CATEGORIES: HelpCategory[] = [
  {
    id: 'bus-passes',
    title: 'Bus Passes',
    icon: 'fa-id-card',
    iconColor: '#b45309',
    bgColor: '#ffedd5',
    summary: 'Daily, weekly, and monthly city bus pass purchases, renewals, and QR validation.',
    faqs: [
      { q: 'How do I activate my Bus Pass after payment?', a: 'Open My Bookings -> Active Passes and tap Activate. Show the live QR code to the conductor when boarding.' },
      { q: 'Can I transfer a bus pass to another phone?', a: 'Passes are linked to your SART account and registered device for security. Raise a ticket if you changed devices.' },
    ],
  },
  {
    id: 'bus-tickets',
    title: 'Bus Tickets',
    icon: 'fa-bus',
    iconColor: '#1d4ed8',
    bgColor: '#dbeafe',
    summary: 'City bus ticket booking, live bus tracking, cancellations, and refunds.',
    faqs: [
      { q: 'How do I book a city bus ticket?', a: 'Select your route or bus number, choose boarding and destination stops, and pay via UPI, Card, or SART Money.' },
      { q: 'What if the bus is delayed or cancelled?', a: 'Unused single-journey tickets are automatically refunded to your original payment method within 24 hours.' },
    ],
  },
  {
    id: 'metro-tickets',
    title: 'Metro Tickets',
    icon: 'fa-train-subway',
    iconColor: '#be185d',
    bgColor: '#fce7f3',
    summary: 'QR metro tickets, station entry/exit scanning, and fare calculation.',
    faqs: [
      { q: 'How do I scan my Metro QR ticket at the AFC gate?', a: 'Increase your screen brightness and hold the QR code 3-4 inches above the gate scanner at entry and exit.' },
      { q: 'How long is a Metro QR ticket valid?', a: 'Single-journey QR tickets are valid until the end of service on the day of purchase.' },
    ],
  },
  {
    id: 'outstation-bus-tickets',
    title: 'Outstation Bus Tickets',
    icon: 'fa-suitcase-rolling',
    iconColor: '#1e40af',
    bgColor: '#e0e7ff',
    summary: 'Intercity AC/Non-AC coach bookings, seat selection, boarding points, and luggage rules.',
    faqs: [
      { q: 'Can I change my boarding point after booking?', a: 'Boarding points can be updated up to 4 hours before departure from My Bookings if alternate stops are available.' },
      { q: 'How do I download my e-ticket?', a: 'Go to My Bookings, select your outstation trip, and click Download Ticket PDF.' },
    ],
  },
  {
    id: 'direct-rides',
    title: 'Direct Rides',
    icon: 'fa-taxi',
    iconColor: '#0f766e',
    bgColor: '#ccfbf1',
    summary: 'Auto, bike taxi, cab rides, fare estimates, and live driver tracking.',
    faqs: [
      { q: 'How is the Direct Ride fare calculated?', a: 'Fares are calculated upfront based on distance, estimated travel time, and local city base rates.' },
      { q: 'How do I contact my assigned captain?', a: 'Once matched, tap the Call icon on the live ride card to reach your driver directly.' },
    ],
  },
  {
    id: 'referrals',
    title: 'Referrals',
    icon: 'fa-users',
    iconColor: '#a16207',
    bgColor: '#fef9c3',
    summary: 'Invite friends to SART and earn ride credits when they complete their first trip.',
    faqs: [
      { q: 'Where can I find my referral code?', a: 'Open your Profile drawer -> Refer & Earn to copy and share your unique referral link.' },
      { q: 'When are referral rewards credited?', a: 'Rewards are credited to SART Money immediately after your friend completes their first paid ride or pass.' },
    ],
  },
  {
    id: 'sart-money',
    title: 'SART Money',
    icon: 'fa-wallet',
    iconColor: '#92400e',
    bgColor: '#fef3c7',
    summary: 'Add money, instant refunds, wallet balance, and transaction history.',
    faqs: [
      { q: 'How do I add funds to SART Money?', a: 'Go to Wallet in the top navigation, enter the amount, and pay via UPI, Debit/Credit Card, or Netbanking.' },
      { q: 'Does SART Money balance expire?', a: 'Added wallet balance does not expire. Promotional cashback credits carry their individual validity dates.' },
    ],
  },
  {
    id: 'safety-security',
    title: 'Safety & Security',
    icon: 'fa-shield-halved',
    iconColor: '#1e3a8a',
    bgColor: '#dbeafe',
    summary: '24/7 SOS emergency support, live trip sharing, and verified driver checks.',
    faqs: [
      { q: 'How do I use the SOS button during a trip?', a: 'Tap the SOS shield on your active trip screen to alert our 24/7 safety desk and share your live GPS location.' },
      { q: 'Are fleet drivers verified?', a: 'Yes, all captains undergo Driving Licence, Aadhaar, PAN, and Police Clearance verification before onboarding.' },
    ],
  },
  {
    id: 'app-related',
    title: 'App Related',
    icon: 'fa-grip',
    iconColor: '#3f6212',
    bgColor: '#ecfccb',
    summary: 'Account login, OTP issues, location permissions, and notifications.',
    faqs: [
      { q: 'Not receiving OTP on my mobile number?', a: 'Wait 30 seconds and tap Resend OTP, or ensure your phone has network signal and DND is not blocking SMS.' },
      { q: 'How do I change my city?', a: 'Click the city selector in the top bar or Help & Support header to switch your active city.' },
    ],
  },
  {
    id: 'new-to-sart',
    title: 'New to SART',
    icon: 'fa-location-dot',
    iconColor: '#14b8a6',
    bgColor: '#0f292a',
    summary: 'Getting started with SART Universal Mobility, Store, and Tracks.',
    faqs: [
      { q: 'What can I do on SART?', a: 'Book rides, rentals, logistics carriers, drivers, parking yards, compare vehicles, and check live EV & fuel prices.' },
    ],
  },
  {
    id: 'all-in-one',
    title: 'All In One',
    icon: 'fa-ticket',
    iconColor: '#0f766e',
    bgColor: '#ccfbf1',
    summary: 'Combined multi-modal passes covering bus, metro, and last-mile rides.',
    faqs: [
      { q: 'What is included in an All In One pass?', a: 'All In One combines city bus rides, metro QR trips, and discounted first/last-mile rides in one monthly plan.' },
    ],
  },
  {
    id: 'plan-my-trip',
    title: 'Plan My Trip',
    icon: 'fa-calendar-days',
    iconColor: '#a16207',
    bgColor: '#fef9c3',
    summary: 'Multi-modal route planner with live ETAs, transfers, and total fare estimates.',
    faqs: [
      { q: 'How does Plan My Trip work?', a: 'Enter your origin and destination to compare the fastest and most affordable combinations of bus, metro, and rides.' },
    ],
  },
  {
    id: 'offers-rewards',
    title: 'Offers and Rewards',
    icon: 'fa-gift',
    iconColor: '#be185d',
    bgColor: '#fce7f3',
    summary: 'Promo codes, cashback offers, and festive discounts on tickets and rentals.',
    faqs: [
      { q: 'How do I apply a promo code?', a: 'Enter your coupon code on the checkout summary screen before completing payment.' },
    ],
  },
  {
    id: 'co2e-savings',
    title: 'CO₂e Savings',
    icon: 'fa-leaf',
    iconColor: '#15803d',
    bgColor: '#dcfce7',
    summary: 'Track your carbon footprint savings by choosing public transit and EV rides.',
    faqs: [
      { q: 'How is CO₂e Savings calculated?', a: 'We compare your shared transit and EV kilometres against equivalent single-occupancy fuel vehicle emissions.' },
    ],
  },
  {
    id: 'sart-business-profile',
    title: 'SART Business Profile',
    icon: 'fa-briefcase',
    iconColor: '#0369a1',
    bgColor: '#e0f2fe',
    summary: 'Corporate travel, GST invoices, fleet owner onboarding, and dealer subscriptions.',
    faqs: [
      { q: 'How do I get GST tax invoices for business trips?', a: 'Add your company GSTIN in Manage Account -> Personal Info to receive 18% ITC-compliant invoices automatically.' },
    ],
  },
];

const RECENT_RIDES = [
  { rideId: 'RIDE-9041', date: 'Today, 09:15 AM', route: 'Katpadi Junction -> VIT Main Gate', fare: '₹145', mode: 'Direct Ride (Auto)' },
  { rideId: 'RIDE-8994', date: 'Yesterday, 06:40 PM', route: 'CMC Hospital -> Vellore Bus Stand', fare: '₹80', mode: 'Bus Ticket' },
  { rideId: 'RIDE-8912', date: '3 days ago', route: 'Vellore -> Bengaluru Majestic', fare: '₹620', mode: 'Outstation Bus' },
];

const RECOMMENDED_ARTICLES = [
  {
    id: 'rec-1',
    title: 'Everything You Need To Know About Booking Bus Tickets/Passes...',
    excerpt: 'Planning a daily commute or intercity trip? Learn how digital passes, live tracking, and instant QR boarding work on SART.',
    categoryId: 'bus-passes',
    badge: 'GUIDE',
  },
  {
    id: 'rec-2',
    title: 'How SART Money Instant Refunds & Wallet Credits Work',
    excerpt: 'Cancelled a booking or overcharged on a trip? See how instant refunds reflect in your wallet within minutes.',
    categoryId: 'sart-money',
    badge: 'WALLET',
  },
  {
    id: 'rec-3',
    title: 'Safety Checklist: Live SOS, Driver Verification & Trip Sharing',
    excerpt: 'Every SART ride and fleet booking includes real-time GPS sharing and verified driver credentials.',
    categoryId: 'safety-security',
    badge: 'SAFETY',
  },
];

const CITIES = ['Vellore', 'Bengaluru', 'Chennai', 'Hyderabad', 'Delhi', 'Mumbai'];

export default function UserSupportPage() {
  const router = useRouter();
  const { setActiveTab } = useSartStore();

  const [userInfo, setUserInfo] = useState({
    userId: 'user-demo-1',
    userName: 'SAI kumar',
    phone: '+91 9876543210',
    email: 'saikumar@sart.in',
  });

  useEffect(() => {
    try {
      const raw =
        localStorage.getItem('sart_user_session') ||
        localStorage.getItem('user') ||
        localStorage.getItem('sart_user');
      if (raw) {
        const u = JSON.parse(raw);
        setUserInfo({
          userId: String(u._id || u.id || u.email || 'user-demo-1'),
          userName: String(u.fullName || u.name || 'SART User'),
          phone: String(u.phone || u.mobile || ''),
          email: String(u.email || ''),
        });
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('Vellore');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('bus-passes');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [rightPanelMode, setRightPanelMode] = useState<'faqs' | 'rides' | 'report' | 'buddi'>('faqs');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Report an Issue Form
  const [issueCategory, setIssueCategory] = useState('Bus Passes');
  const [issueRideId, setIssueRideId] = useState('');
  const [issueSubject, setIssueSubject] = useState('');
  const [issueMessage, setIssueMessage] = useState('');
  const [issuePriority, setIssuePriority] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [submitting, setSubmitting] = useState(false);
  const [submitNotice, setSubmitNotice] = useState('');

  // My Tickets Modal
  const [ticketsModalOpen, setTicketsModalOpen] = useState(false);
  const [myTickets, setMyTickets] = useState<SupportTicket[]>([]);
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  // Assist Buddi quick chat
  const [buddiMessages, setBuddiMessages] = useState<{ from: 'bot' | 'user'; text: string }[]>([
    { from: 'bot', text: 'Hi! I am Assist Buddi. Choose a quick topic below or ask me anything, or escalate directly to a live support agent.' },
  ]);
  const [buddiInput, setBuddiInput] = useState('');

  const fetchMyTickets = async () => {
    try {
      const res = await fetch(`/api/support/tickets/user/${encodeURIComponent(userInfo.userId)}`, {
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.tickets)) {
          setMyTickets(data.tickets);
          if (!activeTicketId && data.tickets.length > 0) {
            setActiveTicketId(data.tickets[0]._id);
          }
        }
      }
    } catch {
      // ignore network error
    }
  };

  useEffect(() => {
    fetchMyTickets();
    const timer = setInterval(fetchMyTickets, 3000);
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel('sart_support_sync');
      bc.onmessage = () => fetchMyTickets();
    } catch {
      // ignore
    }
    return () => {
      clearInterval(timer);
      if (bc) bc.close();
    };
  }, [userInfo.userId]);

  const notifySupportSync = () => {
    try {
      const bc = new BroadcastChannel('sart_support_sync');
      bc.postMessage({ type: 'sync', ts: Date.now() });
      bc.close();
    } catch {
      // ignore
    }
  };

  const handleRaiseTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueSubject.trim() || !issueMessage.trim()) return;
    setSubmitting(true);
    setSubmitNotice('');
    try {
      const res = await fetch('/api/support/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...userInfo,
          city: selectedCity,
          category: issueCategory,
          rideId: issueRideId.trim() || null,
          subject: issueSubject.trim(),
          description: issueMessage.trim(),
          priority: issuePriority,
        }),
      });
      const data = await res.json();
      if (res.ok && data.ticket) {
        setSubmitNotice(`Ticket ${data.ticket.ticketId} created! View it in My Tickets.`);
        setIssueSubject('');
        setIssueMessage('');
        setIssueRideId('');
        setActiveTicketId(data.ticket._id);
        await fetchMyTickets();
        notifySupportSync();
        setTicketsModalOpen(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendUserReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicketId || !replyText.trim()) return;
    const text = replyText.trim();
    setReplyText('');
    await fetch(`/api/support/tickets/${encodeURIComponent(activeTicketId)}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sender: 'user', text }),
    });
    await fetchMyTickets();
    notifySupportSync();
  };

  const handleBuddiSend = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setBuddiInput('');
    const lower = clean.toLowerCase();
    let reply = 'Got it! Would you like to raise a live support ticket so an agent on /support can assist you directly?';
    if (lower.includes('refund')) reply = 'Refunds for cancelled tickets are processed to SART Money or your original payment method within 24 hours.';
    else if (lower.includes('pass')) reply = 'Open My Bookings -> Active Passes to activate or view your QR bus pass.';
    else if (lower.includes('safety') || lower.includes('sos')) reply = 'For urgent safety assistance, tap SOS on your active trip or raise a High-priority Safety ticket now.';

    setBuddiMessages((prev) => [...prev, { from: 'user', text: clean }, { from: 'bot', text: reply }]);
  };

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return HELP_CATEGORIES;
    return HELP_CATEGORIES.filter(
      (cat) =>
        cat.title.toLowerCase().includes(q) ||
        cat.summary.toLowerCase().includes(q) ||
        cat.faqs.some((f) => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q))
    );
  }, [searchQuery]);

  const activeCategory =
    filteredCategories.find((c) => c.id === selectedCategoryId) ||
    filteredCategories[0] ||
    HELP_CATEGORIES[0];

  const activeTicket = myTickets.find((t) => t._id === activeTicketId) || myTickets[0] || null;

  return (
    <div style={{ background: '#f8fafc', minHeight: 'calc(100vh - 120px)', padding: '20px 16px 48px' }}>
      <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
        {/* Top Help & Support Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '14px',
            padding: '14px 20px',
            marginBottom: '16px',
            boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              type="button"
              onClick={() => {
                setActiveTab('home');
                router.push('/home');
              }}
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '9999px',
                border: '1px solid #e2e8f0',
                background: '#f8fafc',
                color: '#0f172a',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              aria-label="Back to Home"
            >
              <i className="fa-solid fa-arrow-left" />
            </button>
            <div>
              <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: '#0f172a' }}>
                Help &amp; Support
              </h1>
              <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>
                Signed in as {userInfo.userName} ({userInfo.email})
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <button
              type="button"
              onClick={() => setRightPanelMode('rides')}
              style={{
                border: '1px solid #cbd5e1',
                borderRadius: '9999px',
                padding: '6px 13px',
                fontSize: '12.5px',
                fontWeight: 600,
                background: rightPanelMode === 'rides' ? '#0f172a' : '#ffffff',
                color: rightPanelMode === 'rides' ? '#ffffff' : '#334155',
                cursor: 'pointer',
              }}
            >
              Ride History
            </button>
            <button
              type="button"
              onClick={() => setRightPanelMode('buddi')}
              style={{
                border: '1px solid #cbd5e1',
                borderRadius: '9999px',
                padding: '6px 13px',
                fontSize: '12.5px',
                fontWeight: 600,
                background: rightPanelMode === 'buddi' ? '#0f766e' : '#ffffff',
                color: rightPanelMode === 'buddi' ? '#ffffff' : '#0f766e',
                cursor: 'pointer',
              }}
            >
              Assist Buddi Chat
            </button>
            <button
              type="button"
              onClick={() => {
                setIssueCategory(activeCategory?.title || 'Bus Passes');
                setRightPanelMode('report');
              }}
              style={{
                border: 'none',
                borderRadius: '9999px',
                padding: '7px 14px',
                fontSize: '12.5px',
                fontWeight: 700,
                background: '#640101',
                color: '#ffffff',
                cursor: 'pointer',
              }}
            >
              + Report Issue
            </button>
            <button
              type="button"
              onClick={() => {
                fetchMyTickets();
                setTicketsModalOpen(true);
              }}
              style={{
                border: '1px solid #4f46e5',
                borderRadius: '9999px',
                padding: '6px 14px',
                fontSize: '12.5px',
                fontWeight: 700,
                background: '#eef2ff',
                color: '#4338ca',
                cursor: 'pointer',
              }}
            >
              My Tickets ({myTickets.length})
            </button>
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              aria-label="Select city"
              style={{
                border: '1px solid #cbd5e1',
                borderRadius: '9999px',
                padding: '6px 14px',
                fontSize: '13px',
                fontWeight: 600,
                color: '#0f766e',
                background: '#f0fdfa',
                cursor: 'pointer',
                outline: 'none',
              }}
            >
              {CITIES.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Search Box */}
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '14px',
            padding: '12px 16px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
          }}
        >
          <i className="fa-solid fa-magnifying-glass" style={{ color: '#94a3b8', fontSize: '15px' }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="How can we help you today?"
            style={{
              border: 'none',
              outline: 'none',
              width: '100%',
              fontSize: '14.5px',
              color: '#0f172a',
              background: 'transparent',
            }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              style={{ border: 'none', background: 'transparent', color: '#64748b', cursor: 'pointer', fontSize: '13px' }}
            >
              Clear
            </button>
          )}
        </div>

        {/* Laptop-Responsive 2-Column Layout: Collapsible Icon Rail on Left + Content on Right */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '20px',
          }}
        >
          {/* Left Sidebar: Categories (Icons only until hamburger is clicked) */}
          <aside
            style={{
              width: isSidebarOpen ? '320px' : '72px',
              flexShrink: 0,
              transition: 'width 0.2s ease',
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '16px',
              overflow: 'hidden',
              boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
            }}
          >
            <div
              style={{
                padding: isSidebarOpen ? '14px 18px 10px' : '12px 0',
                borderBottom: '1px solid #f1f5f9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: isSidebarOpen ? 'space-between' : 'center',
                gap: '10px',
              }}
            >
              {isSidebarOpen && (
                <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0f172a' }}>
                  Categories
                </h2>
              )}
              <button
                type="button"
                onClick={() => setIsSidebarOpen((v) => !v)}
                aria-label={isSidebarOpen ? 'Collapse categories' : 'Expand categories'}
                title={isSidebarOpen ? 'Collapse categories' : 'Expand categories'}
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  border: '1px solid #e2e8f0',
                  background: isSidebarOpen ? '#f0fdfa' : '#f8fafc',
                  color: isSidebarOpen ? '#0f766e' : '#0f172a',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '15px',
                }}
              >
                <i className="fa-solid fa-bars" />
              </button>
            </div>

            {filteredCategories.length === 0 ? (
              isSidebarOpen ? (
                <div style={{ padding: '24px 18px', textAlign: 'center', color: '#64748b', fontSize: '13.5px' }}>
                  No matching help categories found.
                </div>
              ) : null
            ) : (
              <div>
                {filteredCategories.map((cat) => {
                  const isActive = activeCategory?.id === cat.id && rightPanelMode === 'faqs';
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      title={cat.title}
                      aria-label={cat.title}
                      onClick={() => {
                        setSelectedCategoryId(cat.id);
                        setIssueCategory(cat.title);
                        setRightPanelMode('faqs');
                        setOpenFaqIdx(0);
                      }}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: isSidebarOpen ? 'space-between' : 'center',
                        gap: '12px',
                        padding: isSidebarOpen ? '12px 16px' : '10px 0',
                        border: 'none',
                        borderBottom: '1px solid #f1f5f9',
                        background: isActive ? '#f0fdfa' : '#ffffff',
                        borderLeft: isActive ? '4px solid #0f766e' : '4px solid transparent',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <span
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '9999px',
                            background: cat.bgColor,
                            color: cat.iconColor,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '15px',
                            flexShrink: 0,
                          }}
                        >
                          <i className={`fa-solid ${cat.icon}`} />
                        </span>
                        {isSidebarOpen && (
                          <span
                            style={{
                              fontSize: '14px',
                              fontWeight: isActive ? 700 : 500,
                              color: isActive ? '#0f766e' : '#1e293b',
                            }}
                          >
                            {cat.title}
                          </span>
                        )}
                      </div>
                      {isSidebarOpen && (
                        <i
                          className="fa-solid fa-chevron-right"
                          style={{ fontSize: '12px', color: isActive ? '#0f766e' : '#94a3b8' }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          {/* Right Content Panel */}
          <main style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {rightPanelMode === 'faqs' && activeCategory && (
              <section
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '16px',
                  padding: '22px',
                  boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <span
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '9999px',
                        background: activeCategory.bgColor,
                        color: activeCategory.iconColor,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '18px',
                        flexShrink: 0,
                      }}
                    >
                      <i className={`fa-solid ${activeCategory.icon}`} />
                    </span>
                    <div>
                      <h2 style={{ margin: 0, fontSize: '19px', fontWeight: 700, color: '#0f172a' }}>
                        {activeCategory.title}
                      </h2>
                      <p style={{ margin: '2px 0 0', fontSize: '13.5px', color: '#64748b' }}>
                        {activeCategory.summary} ({selectedCity})
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIssueCategory(activeCategory.title);
                      setRightPanelMode('report');
                    }}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '10px',
                      border: '1px solid #cbd5e1',
                      background: '#f8fafc',
                      color: '#0f172a',
                      fontSize: '12.5px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Need help with {activeCategory.title}?
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '16px' }}>
                  {activeCategory.faqs.map((faq, idx) => {
                    const isOpen = openFaqIdx === idx;
                    return (
                      <div key={faq.q} style={{ border: '1px solid #e2e8f0', borderRadius: '12px', overflow: 'hidden' }}>
                        <button
                          type="button"
                          onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                          style={{
                            width: '100%',
                            padding: '13px 16px',
                            background: isOpen ? '#f8fafc' : '#ffffff',
                            border: 'none',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '12px',
                            textAlign: 'left',
                            fontSize: '14px',
                            fontWeight: 600,
                            color: '#0f172a',
                            cursor: 'pointer',
                          }}
                        >
                          <span>{faq.q}</span>
                          <i className={`fa-solid ${isOpen ? 'fa-chevron-up' : 'fa-chevron-down'}`} style={{ color: '#64748b', fontSize: '12px' }} />
                        </button>
                        {isOpen && (
                          <div style={{ padding: '12px 16px 14px', borderTop: '1px solid #f1f5f9', fontSize: '13.5px', color: '#475569', lineHeight: 1.6 }}>
                            {faq.a}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {rightPanelMode === 'rides' && (
              <section style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '22px' }}>
                <h2 style={{ margin: '0 0 12px', fontSize: '18px', fontWeight: 700, color: '#0f172a' }}>
                  90-Day Ride &amp; Ticket History
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {RECENT_RIDES.map((ride) => (
                    <div
                      key={ride.rideId}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '10px',
                        padding: '12px 14px',
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0f172a' }}>
                          {ride.route} ({ride.fare})
                        </div>
                        <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                          {ride.rideId} • {ride.mode} • {ride.date}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setIssueRideId(ride.rideId);
                          setIssueCategory('Ride Fare');
                          setIssueSubject(`Issue with ${ride.rideId} (${ride.route})`);
                          setRightPanelMode('report');
                        }}
                        style={{
                          padding: '7px 12px',
                          borderRadius: '8px',
                          border: 'none',
                          background: '#640101',
                          color: '#ffffff',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        Report Issue
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {rightPanelMode === 'buddi' && (
              <section style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '22px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#0f172a' }}>Assist Buddi Chat</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setIssueSubject('Escalated from Assist Buddi');
                      setRightPanelMode('report');
                    }}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: '1px solid #0f766e',
                      background: '#f0fdfa',
                      color: '#0f766e',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Escalate to Live Agent
                  </button>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
                  {['Refund status', 'Bus Pass QR help', 'Safety SOS'].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => handleBuddiSend(q)}
                      style={{
                        padding: '5px 12px',
                        borderRadius: '9999px',
                        border: '1px solid #cbd5e1',
                        background: '#f8fafc',
                        fontSize: '12px',
                        cursor: 'pointer',
                      }}
                    >
                      {q}
                    </button>
                  ))}
                </div>

                <div style={{ maxHeight: '260px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', padding: '10px', background: '#f8fafc', borderRadius: '12px', marginBottom: '12px' }}>
                  {buddiMessages.map((m, idx) => (
                    <div
                      key={idx}
                      style={{
                        alignSelf: m.from === 'user' ? 'flex-end' : 'flex-start',
                        maxWidth: '80%',
                        padding: '9px 12px',
                        borderRadius: '12px',
                        background: m.from === 'user' ? '#0f766e' : '#ffffff',
                        color: m.from === 'user' ? '#ffffff' : '#0f172a',
                        border: m.from === 'user' ? 'none' : '1px solid #e2e8f0',
                        fontSize: '13px',
                      }}
                    >
                      {m.text}
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleBuddiSend(buddiInput);
                  }}
                  style={{ display: 'flex', gap: '8px' }}
                >
                  <input
                    type="text"
                    value={buddiInput}
                    onChange={(e) => setBuddiInput(e.target.value)}
                    placeholder="Ask Assist Buddi..."
                    style={{ flex: 1, border: '1px solid #cbd5e1', borderRadius: '10px', padding: '9px 12px', fontSize: '13.5px' }}
                  />
                  <button
                    type="submit"
                    style={{ padding: '9px 16px', borderRadius: '10px', border: 'none', background: '#0f766e', color: '#ffffff', fontWeight: 700, cursor: 'pointer' }}
                  >
                    Send
                  </button>
                </form>
              </section>
            )}

            {rightPanelMode === 'report' && (
              <section style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '22px' }}>
                <h2 style={{ margin: '0 0 12px', fontSize: '18px', fontWeight: 700, color: '#0f172a' }}>
                  Report an Issue
                </h2>
                {submitNotice && (
                  <div style={{ marginBottom: '12px', padding: '10px 14px', borderRadius: '10px', background: '#ecfdf5', color: '#065f46', fontSize: '13px', fontWeight: 600 }}>
                    {submitNotice}
                  </div>
                )}
                <form onSubmit={handleRaiseTicket} style={{ display: 'grid', gap: '12px' }}>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>Category</label>
                      <select
                        value={issueCategory}
                        onChange={(e) => setIssueCategory(e.target.value)}
                        style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '9px 10px', fontSize: '13px' }}
                      >
                        {HELP_CATEGORIES.map((c) => (
                          <option key={c.id} value={c.title}>{c.title}</option>
                        ))}
                        <option value="Ride Fare">Ride Fare</option>
                        <option value="Parcel">Parcel</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>Priority</label>
                      <select
                        value={issuePriority}
                        onChange={(e) => setIssuePriority(e.target.value as 'Low' | 'Medium' | 'High')}
                        style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '9px 10px', fontSize: '13px' }}
                      >
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>Ride / Order ID (Optional)</label>
                      <input
                        type="text"
                        value={issueRideId}
                        onChange={(e) => setIssueRideId(e.target.value)}
                        placeholder="e.g., RIDE-9041"
                        style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '9px 10px', fontSize: '13px' }}
                      />
                    </div>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>Subject *</label>
                    <input
                      type="text"
                      required
                      value={issueSubject}
                      onChange={(e) => setIssueSubject(e.target.value)}
                      placeholder="Brief summary of your issue"
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '9px 12px', fontSize: '13.5px' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>Description *</label>
                    <textarea
                      required
                      rows={4}
                      value={issueMessage}
                      onChange={(e) => setIssueMessage(e.target.value)}
                      placeholder="Describe what happened so our support team can resolve it..."
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '9px 12px', fontSize: '13.5px' }}
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      type="submit"
                      disabled={submitting}
                      style={{
                        padding: '10px 20px',
                        borderRadius: '10px',
                        border: 'none',
                        background: '#640101',
                        color: '#ffffff',
                        fontSize: '13.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {submitting ? 'Submitting...' : 'Submit Ticket'}
                    </button>
                  </div>
                </form>
              </section>
            )}

            {/* Recommended for you */}
            <section
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '16px',
                padding: '22px',
                boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
              }}
            >
              <h3 style={{ margin: '0 0 14px', fontSize: '17px', fontWeight: 700, color: '#0f172a' }}>
                Recommended for you
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {RECOMMENDED_ARTICLES.map((art) => (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategoryId(art.categoryId);
                      setRightPanelMode('faqs');
                      setOpenFaqIdx(0);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '14px',
                      padding: '12px',
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      background: '#ffffff',
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <div
                      style={{
                        width: '92px',
                        height: '64px',
                        borderRadius: '10px',
                        background: 'linear-gradient(135deg, #0f292a 0%, #0f766e 100%)',
                        color: '#ffffff',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '10px',
                        fontWeight: 800,
                        letterSpacing: '0.06em',
                        flexShrink: 0,
                        padding: '6px',
                        textAlign: 'center',
                      }}
                    >
                      <span>SART</span>
                      <span style={{ color: '#5eead4', marginTop: '2px' }}>{art.badge}</span>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                        {art.title}
                      </div>
                      <div style={{ fontSize: '12.5px', color: '#64748b', lineHeight: 1.45 }}>
                        {art.excerpt}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          </main>
        </div>
      </div>

      {/* My Tickets Modal (Two-way Live Sync with /support) */}
      {ticketsModalOpen && (
        <div
          onClick={() => setTicketsModalOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '900px',
              maxHeight: '85vh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.25)',
            }}
          >
            <div style={{ padding: '14px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: '#0f172a' }}>
                My Support Tickets ({myTickets.length})
              </h3>
              <button
                type="button"
                onClick={() => setTicketsModalOpen(false)}
                style={{ border: 'none', background: 'transparent', fontSize: '18px', cursor: 'pointer', color: '#64748b' }}
              >
                ×
              </button>
            </div>

            {myTickets.length === 0 ? (
              <div style={{ padding: '36px', textAlign: 'center', color: '#64748b', fontSize: '14px' }}>
                No tickets raised yet. Click <strong>+ Report Issue</strong> to create one.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-[280px_1fr]" style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
                <div style={{ borderRight: '1px solid #e2e8f0', overflowY: 'auto', maxHeight: '65vh' }}>
                  {myTickets.map((t) => (
                    <button
                      key={t._id}
                      type="button"
                      onClick={() => setActiveTicketId(t._id)}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '12px 14px',
                        border: 'none',
                        borderBottom: '1px solid #f1f5f9',
                        background: activeTicket?._id === t._id ? '#f0fdfa' : '#ffffff',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <span style={{ fontSize: '12px', fontWeight: 700, color: '#4338ca' }}>{t.ticketId}</span>
                        <span style={{ fontSize: '11px', fontWeight: 700, padding: '2px 8px', borderRadius: '9999px', background: t.status === 'Resolved' ? '#dcfce7' : t.status === 'In Progress' ? '#fef3c7' : '#dbeafe', color: '#0f172a' }}>
                          {t.status}
                        </span>
                      </div>
                      <div style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a' }}>{t.subject}</div>
                      <div style={{ fontSize: '11.5px', color: '#64748b' }}>{t.category} • {t.city}</div>
                    </button>
                  ))}
                </div>

                {activeTicket && (
                  <div style={{ display: 'flex', flexDirection: 'column', maxHeight: '65vh' }}>
                    <div style={{ padding: '14px 18px', borderBottom: '1px solid #f1f5f9' }}>
                      <div style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>{activeTicket.subject}</div>
                      <div style={{ fontSize: '12px', color: '#64748b' }}>
                        {activeTicket.ticketId} • Status: <strong>{activeTicket.status}</strong>
                        {activeTicket.rideId ? ` • Ride: ${activeTicket.rideId}` : ''}
                      </div>
                    </div>

                    <div style={{ flex: 1, overflowY: 'auto', padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: '8px', background: '#f8fafc' }}>
                      {activeTicket.messages.map((m, idx) => (
                        <div
                          key={idx}
                          style={{
                            alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
                            maxWidth: '80%',
                            padding: '9px 12px',
                            borderRadius: '12px',
                            background: m.sender === 'user' ? '#4338ca' : m.sender === 'agent' ? '#0f766e' : '#ffffff',
                            color: m.sender === 'bot' ? '#0f172a' : '#ffffff',
                            border: m.sender === 'bot' ? '1px solid #e2e8f0' : 'none',
                            fontSize: '13px',
                          }}
                        >
                          <div style={{ fontSize: '10px', opacity: 0.8, marginBottom: '2px', textTransform: 'uppercase' }}>
                            {m.sender}
                          </div>
                          {m.text}
                        </div>
                      ))}
                    </div>

                    {activeTicket.status === 'Resolved' || activeTicket.status === 'Closed' ? (
                      <div
                        style={{
                          padding: '12px 16px',
                          borderTop: '1px solid #e2e8f0',
                          textAlign: 'center',
                          fontSize: '13px',
                          fontWeight: 600,
                          color: '#065f46',
                          background: '#ecfdf5',
                        }}
                      >
                        This ticket has been marked {activeTicket.status}.
                      </div>
                    ) : (
                      <form onSubmit={handleSendUserReply} style={{ padding: '12px 16px', borderTop: '1px solid #e2e8f0', display: 'flex', gap: '8px' }}>
                        <input
                          type="text"
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Reply to support agent..."
                          style={{ flex: 1, border: '1px solid #cbd5e1', borderRadius: '10px', padding: '8px 12px', fontSize: '13px' }}
                        />
                        <button
                          type="submit"
                          style={{ padding: '8px 16px', borderRadius: '10px', border: 'none', background: '#4338ca', color: '#ffffff', fontWeight: 700, cursor: 'pointer', fontSize: '13px' }}
                        >
                          Send
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
