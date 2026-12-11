'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  Headphones,
  Mail,
  MessageSquare,
  ClipboardList,
  Bookmark,
  HelpCircle,
  Paperclip,
  Send,
  ChevronDown,
  Globe,
} from 'lucide-react';
import Navbar from '@/components/Navbar';
import SubNavbar from '@/components/SubNavbar';
import Footer from '@/components/Footer';
import UserSideBitTool from '@/components/UserSideBitTool';
import { useSartStore } from '@/store/useSartStore';
import './SupportPage.css';

interface SupportTicket {
  id: string;
  subject: string;
  priority: string;
  explanation: string;
  attachmentName?: string;
  status: 'OPEN' | 'IN REVIEW' | 'RESOLVED';
  createdAt: string;
}

interface FaqItem {
  id: string;
  category: string;
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-1',
    category: 'ACCOUNT & SECURITY',
    question: 'How do I reset my password?',
    answer:
      'Go to the Login screen, click "Forgot Password", enter your registered email or mobile number, and verify with the OTP sent to your account.',
  },
  {
    id: 'faq-2',
    category: 'ACCOUNT & SECURITY',
    question: 'How do I enable Two-Factor Authentication (2FA)?',
    answer:
      'Open Profile → Security Settings and enable Mobile OTP verification for every new device sign-in.',
  },
  {
    id: 'faq-3',
    category: 'ACCOUNT & SECURITY',
    question: 'Is my data and trip information secure?',
    answer:
      'Yes. Sensitive fields like mobile numbers, PAN, GSTIN, and Aadhaar are masked across partner and admin views, and API calls use signed JWT tokens.',
  },
  {
    id: 'faq-4',
    category: 'ACCOUNT & SECURITY',
    question: "Why does it say 'This mobile number is already registered'?",
    answer:
      'Each mobile number can only be linked to one active user or captain account. Sign in with your existing credentials or contact support to update your number.',
  },
  {
    id: 'faq-5',
    category: 'RIDES & CAPTAINS',
    question: 'How do I track my booked Ride, Carrier, or Rental?',
    answer:
      'Open the Tracks / Bookings tab from the navigation bar to view live GPS location, OTP, assigned captain or vehicle, and real-time status.',
  },
  {
    id: 'faq-6',
    category: 'CARRIERS & PARCELS',
    question: 'How can I track a Carrier parcel and E-Way bill?',
    answer:
      'Check your booking confirmation in My Bookings for your Tracking ID / E-Way bill number and live status updates (Confirmed → Shipped → Delivered).',
  },
  {
    id: 'faq-7',
    category: 'PAYMENTS & REFUNDS',
    question: 'How do refunds work for cancelled bookings?',
    answer:
      'Eligible cancellations trigger automatic refunds to your SART Wallet or original payment method within 24–48 hours.',
  },
  {
    id: 'faq-8',
    category: 'RENTALS & PARKING',
    question: 'What documents are required for Self-Drive Rentals?',
    answer:
      'You need a valid Driving License and an ID proof during handover. Upload or verify them directly inside the Rental booking checkout flow.',
  },
  {
    id: 'faq-9',
    category: 'CUSTOMER SUPPORT',
    question: 'What is the maximum attachment file size for tickets?',
    answer:
      'You can attach screenshots, receipts, or PDFs up to 10 MB when raising a support ticket.',
  },
  {
    id: 'faq-10',
    category: 'CUSTOMER SUPPORT',
    question: 'How can I track the status of my support requests?',
    answer:
      'All tickets you submit appear immediately in the My Support Log panel on the left with their live status and timestamp.',
  },
];

const QUICK_SEARCHES = [
  'Reset password',
  'Ride booking',
  'Carrier parcel',
  'Refund status',
];

const TICKETS_STORAGE_KEY = 'sart_support_tickets_v1';

export default function SupportPage() {
  const { isBitToolOpen } = useSartStore();
  const [activeBitToolPanel, setActiveBitToolPanel] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [subject, setSubject] = useState('');
  const [priority, setPriority] = useState('Medium - Performance/Glitch');
  const [explanation, setExplanation] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [openFaqId, setOpenFaqId] = useState<string | null>('faq-1');
  const [showAllFaqs, setShowAllFaqs] = useState(true);
  const [submitNotice, setSubmitNotice] = useState('');

  // Compose Email Modal + Schedule Send states (Images 1, 2, 4)
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailTab, setEmailTab] = useState<'Mail' | 'Casbox'>('Mail');
  const [emailTo, setEmailTo] = useState('support@sartmobility.com');
  const [emailSubject, setEmailSubject] = useState('SART Support Inquiry');
  const [emailBody, setEmailBody] = useState('');
  const [showScheduleMenu, setShowScheduleMenu] = useState(false);
  const [scheduleStep, setScheduleStep] = useState<'presets' | 'custom'>('presets');
  const [customScheduleDateTime, setCustomScheduleDateTime] = useState('2026-12-11T15:36');
  const [emailNotice, setEmailNotice] = useState('');

  const ticketFormRef = useRef<HTMLDivElement | null>(null);
  const ticketLogRef = useRef<HTMLDivElement | null>(null);
  const faqSectionRef = useRef<HTMLDivElement | null>(null);
  const subjectInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(TICKETS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setTickets(parsed);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const filteredFaqs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? FAQ_ITEMS.filter(
          (f) =>
            f.question.toLowerCase().includes(q) ||
            f.category.toLowerCase().includes(q) ||
            f.answer.toLowerCase().includes(q),
        )
      : FAQ_ITEMS;
    return showAllFaqs ? list : list.slice(0, 6);
  }, [searchQuery, showAllFaqs]);

  const scrollToSection = (ref: React.RefObject<HTMLDivElement | null>, focusSubject = false) => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (focusSubject) {
      window.setTimeout(() => subjectInputRef.current?.focus(), 250);
    }
  };

  const handleSubmitTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !explanation.trim()) return;

    const newTicket: SupportTicket = {
      id: `TKT-${String(Date.now()).slice(-6)}`,
      subject: subject.trim(),
      priority,
      explanation: explanation.trim(),
      attachmentName: attachmentName || undefined,
      status: 'OPEN',
      createdAt: new Date().toLocaleString('en-IN'),
    };

    const nextTickets = [newTicket, ...tickets];
    setTickets(nextTickets);
    try {
      localStorage.setItem(TICKETS_STORAGE_KEY, JSON.stringify(nextTickets));
    } catch {
      /* ignore */
    }

    setSubject('');
    setExplanation('');
    setAttachmentName('');
    setSubmitNotice(`Ticket ${newTicket.id} submitted to Support Team.`);
    window.setTimeout(() => setSubmitNotice(''), 4000);
  };

  return (
    <div className="web-app-layout" style={{ minHeight: '100vh' }}>
      <Navbar />
      <SubNavbar />
      <UserSideBitTool
        isOpen={isBitToolOpen}
        onActivePanelChange={(panel) => setActiveBitToolPanel(panel)}
      />

      <div
        className={`web-main-content ${
          isBitToolOpen
            ? activeBitToolPanel
              ? 'has-bittool-panel'
              : 'has-bittool-strip'
            : ''
        }`}
      >
        <div className="sart-support-shell">
          {/* Help Center Top Bar (Image 1) */}
          <div className="sart-support-topbar">
            <div className="sart-support-topbar-inner">
              <div className="sart-support-brand">
                <div className="sart-support-logo-badge">
                  <Send size={15} />
                </div>
                <strong style={{ fontSize: '15px', color: '#2A1373' }}>SART Support</strong>
                <span className="sart-support-divider" />
                <span style={{ fontSize: '14px', color: '#5f5580', fontWeight: 600 }}>
                  Help Center
                </span>
              </div>

              <div className="sart-support-topsearch">
                <input
                  type="text"
                  placeholder="Search articles, topics or keywords..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <Search
                  size={15}
                  style={{
                    position: 'absolute',
                    right: '14px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: '#7c6fa3',
                  }}
                />
              </div>

              <button
                type="button"
                className="sart-support-btn-primary"
                onClick={() => scrollToSection(ticketFormRef, true)}
              >
                <Headphones size={15} />
                <span>Contact Support</span>
              </button>
            </div>
          </div>

          <div className="sart-support-container">
            {/* Hero Banner (Image 1) */}
            <section className="sart-support-hero">
              <div className="sart-hero-visual" aria-hidden="true">
                <div className="sart-hero-orb-top" />
                <div className="sart-hero-envelope-card">
                  <Mail size={34} strokeWidth={2} />
                </div>
                <div className="sart-hero-orb-bottom" />
              </div>

              <div style={{ flex: 1, minWidth: '260px' }}>
                <h1
                  style={{
                    margin: 0,
                    fontSize: '30px',
                    fontWeight: 800,
                    color: '#2A1373',
                    letterSpacing: '-0.02em',
                  }}
                >
                  How can we help you today? 👋
                </h1>
                <p
                  style={{
                    margin: '8px 0 18px',
                    fontSize: '14.5px',
                    color: '#5a4e80',
                  }}
                >
                  Search our knowledge base or raise a ticket directly to our support team.
                </p>

                <div className="sart-hero-searchbar">
                  <input
                    type="text"
                    placeholder="Search for help articles, guides or topics..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  <button
                    type="button"
                    aria-label="Search help articles"
                    className="sart-hero-search-btn"
                    onClick={() => scrollToSection(faqSectionRef)}
                  >
                    <Search size={16} />
                  </button>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    flexWrap: 'wrap',
                    marginTop: '14px',
                  }}
                >
                  <span style={{ fontSize: '12px', color: '#6b6090', fontWeight: 600 }}>
                    Quick searches:
                  </span>
                  {QUICK_SEARCHES.map((term) => (
                    <button
                      key={term}
                      type="button"
                      className="sart-quick-pill"
                      onClick={() => {
                        setSearchQuery(term);
                        scrollToSection(faqSectionRef);
                      }}
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* 3 Quick Navigation Cards (Image 1) */}
            <section className="sart-action-cards-row">
              <button
                type="button"
                className="sart-action-card"
                onClick={() => scrollToSection(ticketFormRef, true)}
              >
                <div
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '50%',
                    background: '#F1ECFC',
                    color: '#2A1373',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <MessageSquare size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '14.5px', fontWeight: 700, color: '#1d1538' }}>
                    Raise a Ticket
                  </div>
                  <div style={{ fontSize: '12.5px', color: '#6b618a', marginTop: '2px' }}>
                    Report an issue or get help
                  </div>
                </div>
              </button>

              <button
                type="button"
                className="sart-action-card"
                onClick={() => scrollToSection(ticketLogRef)}
              >
                <div
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '50%',
                    background: '#EAE4FA',
                    color: '#3D2291',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <ClipboardList size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '14.5px', fontWeight: 700, color: '#1d1538' }}>
                    My Tickets
                  </div>
                  <div style={{ fontSize: '12.5px', color: '#6b618a', marginTop: '2px' }}>
                    View your support requests ({tickets.length})
                  </div>
                </div>
              </button>

              <button
                type="button"
                className="sart-action-card"
                onClick={() => scrollToSection(faqSectionRef)}
              >
                <div
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '50%',
                    background: '#EBF7F2',
                    color: '#1D7A58',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Bookmark size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '14.5px', fontWeight: 700, color: '#1d1538' }}>
                    Browse FAQs
                  </div>
                  <div style={{ fontSize: '12.5px', color: '#6b618a', marginTop: '2px' }}>
                    Find quick answers ({FAQ_ITEMS.length} topics)
                  </div>
                </div>
              </button>
            </section>

            {/* 2-Column Main Grid (Images 2, 3, 4, 5) */}
            <section className="sart-main-grid">
              {/* LEFT COLUMN: Raise a Support Ticket + My Support Log */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
                <div ref={ticketFormRef} className="sart-card">
                  <div className="sart-card-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div
                        style={{
                          width: '38px',
                          height: '38px',
                          borderRadius: '11px',
                          background: '#F1ECFC',
                          color: '#2A1373',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <MessageSquare size={18} />
                      </div>
                      <div>
                        <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#1d1538' }}>
                          Raise a Support Ticket
                        </h2>
                        <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: '#6b618a' }}>
                          Fill in the details and we&apos;ll get back to you.
                        </p>
                      </div>
                    </div>
                  </div>

                  {submitNotice && (
                    <div
                      style={{
                        background: '#f0fdf4',
                        border: '1px solid #bbf7d0',
                        color: '#166534',
                        borderRadius: '12px',
                        padding: '10px 14px',
                        fontSize: '12.5px',
                        fontWeight: 600,
                        marginBottom: '14px',
                      }}
                    >
                      {submitNotice}
                    </div>
                  )}

                  <form
                    onSubmit={handleSubmitTicket}
                    style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
                  >
                    <div>
                      <label className="sart-field-label">ISSUE SUBJECT</label>
                      <input
                        ref={subjectInputRef}
                        type="text"
                        className="sart-input"
                        placeholder="e.g. Unable to track ride or carrier booking"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        required
                      />
                    </div>

                    <div>
                      <label className="sart-field-label">PRIORITY</label>
                      <select
                        className="sart-input"
                        value={priority}
                        onChange={(e) => setPriority(e.target.value)}
                      >
                        <option value="Low - General Inquiry">Low - General Inquiry</option>
                        <option value="Medium - Performance/Glitch">
                          Medium - Performance/Glitch
                        </option>
                        <option value="High - Urgent Trip/Payment Issue">
                          High - Urgent Trip/Payment Issue
                        </option>
                      </select>
                    </div>

                    <div>
                      <label className="sart-field-label">DETAILED EXPLANATION</label>
                      <textarea
                        rows={4}
                        className="sart-input"
                        style={{ resize: 'vertical' }}
                        placeholder="Please describe exactly what you were doing, what went wrong, and how our support specialists can assist you."
                        value={explanation}
                        onChange={(e) => setExplanation(e.target.value)}
                        required
                      />
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        flexWrap: 'wrap',
                        paddingTop: '4px',
                      }}
                    >
                      <div>
                        <input
                          ref={fileInputRef}
                          type="file"
                          style={{ display: 'none' }}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            setAttachmentName(f ? f.name : '');
                          }}
                        />
                        <button
                          type="button"
                          className="sart-attach-btn"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          <Paperclip size={14} />
                          <span>
                            {attachmentName ? attachmentName : 'Attach file (optional)'}
                          </span>
                        </button>
                      </div>

                      <button type="submit" className="sart-support-btn-primary">
                        <Send size={14} />
                        <span>Submit Ticket</span>
                      </button>
                    </div>
                  </form>
                </div>

                {/* My Support Log (Image 3) */}
                <div ref={ticketLogRef} className="sart-card">
                  <div className="sart-card-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div
                        style={{
                          width: '38px',
                          height: '38px',
                          borderRadius: '11px',
                          background: '#F1ECFC',
                          color: '#2A1373',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <ClipboardList size={18} />
                      </div>
                      <div>
                        <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#1d1538' }}>
                          My Support Log
                        </h2>
                        <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: '#6b618a' }}>
                          Track the status of your submitted tickets.
                        </p>
                      </div>
                    </div>
                    <span
                      style={{
                        background: '#EFEAF9',
                        color: '#2A1373',
                        fontSize: '11px',
                        fontWeight: 700,
                        padding: '4px 10px',
                        borderRadius: '999px',
                      }}
                    >
                      {tickets.length} LOGGED
                    </span>
                  </div>

                  {tickets.length === 0 ? (
                    <div className="sart-empty-log">
                      <div
                        style={{
                          width: '48px',
                          height: '48px',
                          borderRadius: '50%',
                          background: '#F1ECFC',
                          color: '#7c6fa3',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          margin: '0 auto 12px',
                        }}
                      >
                        <Mail size={20} />
                      </div>
                      <p
                        style={{
                          margin: '0 0 14px',
                          fontSize: '13.5px',
                          fontWeight: 600,
                          color: '#6b618a',
                        }}
                      >
                        No filed tickets detected in your system history.
                      </p>
                      <button
                        type="button"
                        className="sart-attach-btn"
                        onClick={() => scrollToSection(ticketFormRef, true)}
                      >
                        Create a Support Ticket
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {tickets.map((t) => {
                        const priorityLabel = t.priority.split(' ')[0].toUpperCase();
                        return (
                          <div
                            key={t.id}
                            style={{
                              border: '1px solid #ece6fa',
                              borderLeft: '4px solid #2A1373',
                              borderRadius: '14px',
                              padding: '14px 16px',
                              background: '#ffffff',
                              boxShadow: '0 2px 8px rgba(42, 19, 115, 0.04)',
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: '8px',
                              }}
                            >
                              <strong style={{ fontSize: '14px', color: '#1d1538' }}>
                                {t.subject}
                              </strong>
                              <span
                                style={{
                                  background: '#fef3c7',
                                  color: '#b45309',
                                  fontSize: '10.5px',
                                  fontWeight: 700,
                                  padding: '3px 10px',
                                  borderRadius: '999px',
                                }}
                              >
                                {priorityLabel}
                              </span>
                            </div>
                            <p style={{ margin: '6px 0 12px', fontSize: '13px', color: '#4c436b' }}>
                              {t.explanation}
                            </p>
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                fontSize: '11.5px',
                                color: '#8a80a8',
                                borderTop: '1px solid #f5f1fd',
                                paddingTop: '8px',
                              }}
                            >
                              <span>{t.id.toLowerCase()}</span>
                              <span>{t.createdAt}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT COLUMN: Frequently Asked Questions + Direct Support Channels */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
                <div ref={faqSectionRef} className="sart-card">
                  <div className="sart-card-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div
                        style={{
                          width: '38px',
                          height: '38px',
                          borderRadius: '11px',
                          background: '#F1ECFC',
                          color: '#2A1373',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <HelpCircle size={18} />
                      </div>
                      <div>
                        <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#1d1538' }}>
                          Frequently Asked Questions
                        </h2>
                        <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: '#6b618a' }}>
                          Find quick answers
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowAllFaqs((prev) => !prev)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#2A1373',
                        fontSize: '13px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {showAllFaqs ? `View all (${FAQ_ITEMS.length})` : `Show all (${FAQ_ITEMS.length})`}
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {filteredFaqs.length === 0 ? (
                      <p style={{ textAlign: 'center', color: '#6b618a', padding: '20px 0', fontSize: '13px' }}>
                        No matching FAQ topics found. Try raising a support ticket on the left.
                      </p>
                    ) : (
                      filteredFaqs.map((faq) => {
                        const isOpen = openFaqId === faq.id;
                        return (
                          <div key={faq.id} className={`sart-faq-item ${isOpen ? 'open' : ''}`}>
                            <button
                              type="button"
                              onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                              style={{
                                width: '100%',
                                background: 'none',
                                border: 'none',
                                padding: 0,
                                textAlign: 'left',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '12px',
                              }}
                            >
                              <div>
                                <div
                                  style={{
                                    fontSize: '10.5px',
                                    fontWeight: 700,
                                    letterSpacing: '0.06em',
                                    color: '#5738C6',
                                    marginBottom: '3px',
                                  }}
                                >
                                  {faq.category}
                                </div>
                                <div
                                  style={{
                                    fontSize: '14.5px',
                                    fontWeight: 700,
                                    color: isOpen ? '#2A1373' : '#1d1538',
                                  }}
                                >
                                  {faq.question}
                                </div>
                              </div>
                              <ChevronDown
                                size={16}
                                style={{
                                  color: '#6b618a',
                                  flexShrink: 0,
                                  transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                                  transition: 'transform 0.2s',
                                }}
                              />
                            </button>

                            {isOpen && (
                              <p
                                style={{
                                  margin: '10px 0 0',
                                  fontSize: '13px',
                                  lineHeight: 1.55,
                                  color: '#4e456e',
                                }}
                              >
                                {faq.answer}
                              </p>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Direct Support Channels (Images 4 & 5, light #2A1373 palette) */}
                <div className="sart-direct-channels-card">
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      paddingBottom: '14px',
                      borderBottom: '1px solid #d7caf5',
                      marginBottom: '14px',
                    }}
                  >
                    <div
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '11px',
                        background: '#ffffff',
                        color: '#2A1373',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        border: '1px solid #d7caf5',
                      }}
                    >
                      <Headphones size={18} />
                    </div>
                    <div>
                      <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#2A1373' }}>
                        Direct Support Channels
                      </h2>
                      <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: '#58478f' }}>
                        Get in touch directly via our channels below.
                      </p>
                    </div>
                  </div>

                  <p style={{ margin: '0 0 16px', fontSize: '13.5px', color: '#3b2585', lineHeight: 1.5 }}>
                    Need instant answers or have specialized account queries? Get in touch directly via our channels below.
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div className="sart-channel-row">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div
                          style={{
                            width: '38px',
                            height: '38px',
                            borderRadius: '11px',
                            background: '#EFE9FC',
                            color: '#2A1373',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Mail size={17} />
                        </div>
                        <div>
                          <div
                            style={{
                              fontSize: '10.5px',
                              fontWeight: 700,
                              letterSpacing: '0.06em',
                              color: '#5738C6',
                            }}
                          >
                            EMAIL SUPPORT
                          </div>
                          <div style={{ fontSize: '14px', fontWeight: 800, color: '#2A1373' }}>
                            support@sartmobility.com
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setShowEmailModal(true);
                          setShowScheduleMenu(false);
                          setScheduleStep('presets');
                        }}
                        style={{
                          padding: '6px 14px',
                          borderRadius: '999px',
                          background: '#EFE9FC',
                          border: '1px solid #CBB9F2',
                          color: '#2A1373',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        24/7 Support
                      </button>
                    </div>

                    <div className="sart-channel-row">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div
                          style={{
                            width: '38px',
                            height: '38px',
                            borderRadius: '11px',
                            background: '#EFE9FC',
                            color: '#2A1373',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Globe size={17} />
                        </div>
                        <div>
                          <div
                            style={{
                              fontSize: '10.5px',
                              fontWeight: 700,
                              letterSpacing: '0.06em',
                              color: '#5738C6',
                            }}
                          >
                            OFFICIAL PORTAL
                          </div>
                          <div style={{ fontSize: '14px', fontWeight: 800, color: '#2A1373' }}>
                            sartmobility.com
                          </div>
                        </div>
                      </div>
                      <Link
                        href="/home"
                        style={{
                          padding: '6px 14px',
                          borderRadius: '999px',
                          background: '#E9F7F1',
                          border: '1px solid #9EE0C5',
                          color: '#176E4E',
                          fontSize: '12px',
                          fontWeight: 700,
                          textDecoration: 'none',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        Visit Portal
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
        <Footer />
      </div>

      {/* Compose Email Docked Window (Right End) */}
      {showEmailModal && (
        <div
          style={{
            position: 'fixed',
            bottom: '8px',
            right: '8px',
            zIndex: 9999,
            width: 'min(580px, calc(100vw - 16px))',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '18px',
              border: '1px solid #e2daf5',
              boxShadow: '0 24px 48px rgba(42, 19, 115, 0.22)',
              width: '100%',
              overflow: 'visible',
              position: 'relative',
            }}
          >
            {/* Modal Top Bar */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '14px 18px',
                borderBottom: '1px solid #f0ebfa',
              }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  background: '#f3effd',
                  borderRadius: '10px',
                  padding: '3px',
                  gap: '2px',
                }}
              >
                {(['Mail', 'Casbox'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setEmailTab(t)}
                    style={{
                      border: 'none',
                      borderRadius: '8px',
                      padding: '5px 14px',
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      background: emailTab === t ? '#ffffff' : 'transparent',
                      color: emailTab === t ? '#2A1373' : '#6b618a',
                      boxShadow: emailTab === t ? '0 1px 4px rgba(42,19,115,0.1)' : 'none',
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setShowEmailModal(false)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  fontSize: '18px',
                  color: '#6b618a',
                  cursor: 'pointer',
                }}
              >
                &times;
              </button>
            </div>

            {/* To & Subject */}
            <div style={{ padding: '0 18px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 0',
                  borderBottom: '1px solid #f0ebfa',
                  fontSize: '13.5px',
                }}
              >
                <span style={{ color: '#8a80a8', fontWeight: 600 }}>To</span>
                {emailTo && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: '#f3effd',
                      border: '1px solid #d5c8f5',
                      color: '#2A1373',
                      borderRadius: '999px',
                      padding: '3px 10px',
                      fontSize: '12.5px',
                      fontWeight: 600,
                    }}
                  >
                    {emailTo}
                    <button
                      type="button"
                      onClick={() => setEmailTo('')}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: '#2A1373',
                        cursor: 'pointer',
                        padding: 0,
                        fontSize: '13px',
                      }}
                    >
                      &times;
                    </button>
                  </span>
                )}
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 0',
                  borderBottom: '1px solid #f0ebfa',
                  fontSize: '13.5px',
                }}
              >
                <span style={{ color: '#8a80a8', fontWeight: 600 }}>Subject:</span>
                <input
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  style={{
                    flex: 1,
                    border: 'none',
                    outline: 'none',
                    fontSize: '13.5px',
                    fontWeight: 600,
                    color: '#1d1538',
                  }}
                />
              </div>

              {emailNotice && (
                <div
                  style={{
                    marginTop: '10px',
                    background: '#f0fdf4',
                    border: '1px solid #bbf7d0',
                    color: '#166534',
                    borderRadius: '10px',
                    padding: '8px 12px',
                    fontSize: '12.5px',
                    fontWeight: 600,
                  }}
                >
                  {emailNotice}
                </div>
              )}

              <textarea
                rows={6}
                placeholder="Type your message here..."
                value={emailBody}
                onChange={(e) => setEmailBody(e.target.value)}
                style={{
                  width: '100%',
                  border: 'none',
                  outline: 'none',
                  padding: '14px 0',
                  fontSize: '14px',
                  color: '#1d1538',
                  resize: 'none',
                }}
              />
            </div>

            {/* Bottom Actions with Split Send Email + Schedule Send Popover */}
            <div
              style={{
                padding: '12px 18px 16px',
                borderTop: '1px solid #f0ebfa',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                position: 'relative',
              }}
            >
              <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'stretch' }}>
                <button
                  type="button"
                  onClick={() => {
                    setEmailNotice(`Email sent to ${emailTo || 'support@sartmobility.com'}!`);
                    window.setTimeout(() => {
                      setEmailNotice('');
                      setShowEmailModal(false);
                      setEmailBody('');
                    }, 1200);
                  }}
                  style={{
                    background: '#2A1373',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '999px 0 0 999px',
                    height: '38px',
                    padding: '0 16px',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <span>Send Email</span>
                  <Send size={13} />
                </button>
                <button
                  type="button"
                  aria-label="Schedule send options"
                  onClick={() => {
                    setShowScheduleMenu((prev) => !prev);
                    setScheduleStep('presets');
                  }}
                  style={{
                    background: '#3B1E96',
                    color: '#ffffff',
                    border: 'none',
                    borderLeft: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: '0 999px 999px 0',
                    height: '38px',
                    padding: '0 12px',
                    fontSize: '13px',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                  }}
                >
                  <ChevronDown size={15} />
                </button>

                {/* Schedule Send Popover (Images 1 & 2) */}
                {showScheduleMenu && (
                  <div
                    style={{
                      position: 'absolute',
                      bottom: '48px',
                      left: 0,
                      width: '300px',
                      background: '#ffffff',
                      borderRadius: '16px',
                      border: '1px solid #e2daf5',
                      boxShadow: '0 16px 36px rgba(42, 19, 115, 0.2)',
                      padding: '14px',
                      zIndex: 10000,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingBottom: '10px',
                        borderBottom: '1px solid #f0ebfa',
                        marginBottom: '10px',
                      }}
                    >
                      <strong style={{ fontSize: '14px', color: '#1d1538' }}>Schedule send</strong>
                      <button
                        type="button"
                        onClick={() => setShowScheduleMenu(false)}
                        style={{
                          border: 'none',
                          background: 'transparent',
                          color: '#6b618a',
                          cursor: 'pointer',
                          fontSize: '16px',
                        }}
                      >
                        &times;
                      </button>
                    </div>

                    {scheduleStep === 'presets' ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {[
                          { label: 'Later today', time: 'Fri, 6:00 PM' },
                          { label: 'Tomorrow morning', time: 'Sat, 8:00 AM' },
                          { label: 'Monday morning', time: 'Mon, 8:00 AM' },
                        ].map((opt) => (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() => {
                              setShowScheduleMenu(false);
                              setEmailNotice(`Scheduled for ${opt.label} (${opt.time})`);
                            }}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              background: 'transparent',
                              border: 'none',
                              padding: '7px 6px',
                              borderRadius: '8px',
                              cursor: 'pointer',
                              fontSize: '13px',
                              color: '#1d1538',
                            }}
                          >
                            <span style={{ fontWeight: 600 }}>{opt.label}</span>
                            <span style={{ fontSize: '12px', color: '#8a80a8' }}>{opt.time}</span>
                          </button>
                        ))}

                        <button
                          type="button"
                          onClick={() => setScheduleStep('custom')}
                          style={{
                            marginTop: '4px',
                            background: '#f3effd',
                            border: '1px solid #dfd6f5',
                            borderRadius: '999px',
                            padding: '8px 12px',
                            color: '#2A1373',
                            fontSize: '13px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            textAlign: 'left',
                          }}
                        >
                          Select date &amp; time
                        </button>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <div>
                          <div style={{ fontSize: '12px', color: '#6b618a', fontWeight: 600, marginBottom: '6px' }}>
                            Select Date &amp; Time
                          </div>
                          <input
                            type="datetime-local"
                            value={customScheduleDateTime}
                            onChange={(e) => setCustomScheduleDateTime(e.target.value)}
                            className="sart-input"
                          />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                          <button
                            type="button"
                            onClick={() => setScheduleStep('presets')}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: '#4c436b',
                              fontSize: '13px',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            Back
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowScheduleMenu(false);
                              setEmailNotice(`Scheduled for ${customScheduleDateTime.replace('T', ' ')}`);
                            }}
                            style={{
                              background: '#2A1373',
                              color: '#ffffff',
                              border: 'none',
                              borderRadius: '999px',
                              padding: '7px 16px',
                              fontSize: '13px',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            Schedule
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowEmailModal(false)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: '#dc2626',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Discard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
