"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Search,
  Mic,
  Paperclip,
  Sparkles,
  PhoneCall,
  CreditCard,
  Navigation,
  Wrench,
  ShieldCheck,
  Building2,
  Bot,
  Send,
  Headphones,
  Video,
  MessageSquare,
  Plus,
  Activity,
  FileText,
} from "lucide-react";

interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  timestamp: string;
}

interface BookingSummary {
  id: string;
  vehicleName?: string;
  vehicleReg?: string;
  pickup?: string;
  dropLoc?: string;
  status?: string;
  totalPrice?: number;
  driverName?: string;
  driverPhone?: string;
}

export default function SupportPage() {
  const [query, setQuery] = useState("");
  const [chatInput, setChatInput] = useState("");
  const [bookings, setBookings] = useState<BookingSummary[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome-1",
      sender: "ai",
      text: "Hello! I'm SART AI Smart Assistant. Ask me anything about your bookings, refunds, driver details, or trip status.",
      timestamp: "Just now",
    },
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const [sessionId, setSessionId] = useState<string>("");
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const loadBookings = async () => {
      try {
        const res = await fetch("http://localhost:5000/api/carriers/bookings");
        if (res.ok) {
          const data = await res.json();
          const list = Array.isArray(data?.bookings)
            ? data.bookings
            : Array.isArray(data)
              ? data
              : [];
          setBookings(list);
        }
      } catch {
        // Backend may be offline; assistant still works with fallback
      }
    };
    loadBookings();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const generateAIReply = (userText: string): string => {
    const lower = userText.toLowerCase();
    const latest = bookings[0];

    if (/^(hi|hello|hey|good morning|good afternoon|good evening)\b/.test(lower)) {
      return `Hi there! I'm SART AI. I can help you check your bookings (${bookings.length} on record), track a trip, contact your driver, or request a refund. What can I help you with today?`;
    }

    if (lower.includes("sos") || lower.includes("emergency") || lower.includes("breakdown") || lower.includes("accident")) {
      return "I've flagged this as an urgent roadside/SOS request. Our 24/7 SOS Dispatch team is available right now at +91 40-4200-XXXX, and we've also shared your live GPS coordinates with the nearest support unit.";
    }

    if (lower.includes("insurance") || lower.includes("claim") || lower.includes("damage")) {
      return "For transit damage or insurance claims, please share your Trip ID and photos of the consignment. Claims are reviewed within 24 hours under SART Cargo Protection.";
    }

    if (lower.includes("booking") || lower.includes("trip") || lower.includes("status") || lower.includes("order") || lower.includes("ftl")) {
      if (bookings.length === 0) {
        return "I checked your account and didn't find any active bookings right now. If you'd like to book a vehicle or check an older Trip ID, just share the ID and I'll look it up.";
      }
      return `You have ${bookings.length} booking(s) on your account. Your latest is ${latest.vehicleName || "Carrier Vehicle"} (${latest.vehicleReg || latest.id}) from ${latest.pickup || "Origin"} to ${latest.dropLoc || "Destination"} — currently ${latest.status || "Booked"}.`;
    }

    if (lower.includes("driver") || lower.includes("call") || lower.includes("contact")) {
      if (latest?.driverName || latest?.driverPhone) {
        return `Your assigned driver for ${latest.vehicleName || "your trip"} is ${latest.driverName || "Assigned Driver"} (${latest.driverPhone || "contact via SOS Dispatch at +91 40-4200-XXXX"}).`;
      }
      return "A driver hasn't been assigned to your latest trip yet. As soon as dispatch confirms, their name and phone number will appear here. For urgent help, call +91 40-4200-XXXX.";
    }

    if (lower.includes("refund") || lower.includes("billing") || lower.includes("payment") || lower.includes("price") || lower.includes("money")) {
      if (latest?.totalPrice) {
        return `Your latest booking (${latest.id}) amount is ₹${Number(latest.totalPrice).toLocaleString("en-IN")}. Auto-refunds are enabled on your account and eligible cancellations are credited within 24–48 hours.`;
      }
      return "Auto-refunds are enabled on your account. Share your Trip ID (e.g. #FTL-4822) and I'll check the exact refund status for you.";
    }

    if (lower.includes("delay") || lower.includes("eta") || lower.includes("route") || lower.includes("where") || lower.includes("track")) {
      if (latest) {
        return `Your shipment ${latest.vehicleName || latest.id} (${latest.pickup || "Origin"} → ${latest.dropLoc || "Destination"}) is currently ${latest.status || "in transit"}. Live GPS tracking is active, and I can notify dispatch if you need an expedited ETA.`;
      }
      return "Live GPS tracking is active for all in-transit vehicles. Share your Trip ID and I'll check the latest route and ETA for you.";
    }

    if (lower.includes("ticket") || lower.includes("agent") || lower.includes("human") || lower.includes("support")) {
      return "You can raise a new support ticket right here, or connect with one of our 18 online agents in the Live Support Hub on the right (wait time < 1 min).";
    }

    return `Got it! Regarding "${userText}" — I'm here to help with your bookings (${bookings.length} on record), driver details, route tracking, refunds, or insurance claims. Could you share a bit more detail or a Trip ID so I can give you the exact answer?`;
  };

  const handleSendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: "user",
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setChatInput("");
    setQuery("");
    setIsTyping(true);

    let replyText = "";
    try {
      const res = await fetch("/api/support-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          session_id: sessionId || undefined,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.session_id) setSessionId(data.session_id);
        if (data.reply) replyText = data.reply;
      }
    } catch {
      // Fallback below if sart-help-center is offline
    }

    if (!replyText) {
      replyText = generateAIReply(trimmed);
    }

    const aiMsg: ChatMessage = {
      id: `ai-${Date.now()}`,
      sender: "ai",
      text: replyText,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setMessages((prev) => [...prev, aiMsg]);
    setIsTyping(false);
  };

  const quickActions = [
    {
      title: "Billing & Refunds",
      subtitle: "Auto-refunds enabled",
      icon: CreditCard,
      color: "text-blue-600 bg-blue-50",
      prompt: "Check my refund and billing status",
    },
    {
      title: "Live Trip & ETA Issues",
      subtitle: "Track route delays",
      icon: Navigation,
      color: "text-indigo-600 bg-indigo-50",
      prompt: "What is my live trip and ETA status?",
    },
    {
      title: "Driver & Vehicle Assistance",
      subtitle: "Mechanical support",
      icon: Wrench,
      color: "text-amber-600 bg-amber-50",
      prompt: "Share my driver contact details",
    },
    {
      title: "Carrier Verification",
      subtitle: "KYC & documents",
      icon: ShieldCheck,
      color: "text-emerald-600 bg-emerald-50",
      prompt: "How do I check carrier verification?",
    },
    {
      title: "Corporate / FTL Booking",
      subtitle: "Enterprise support",
      icon: Building2,
      color: "text-slate-700 bg-slate-100",
      prompt: "Tell me about my FTL bookings",
    },
    {
      title: "Insurance & Claims",
      subtitle: "Transit damage & claims",
      icon: FileText,
      color: "text-blue-600 bg-blue-50",
      prompt: "How do I file an insurance claim for transit damage?",
    },
  ];

  return (
    <div className="bg-slate-50 text-slate-900">
      {/* Customer Support Section */}
      <div className="bg-[#FAF8F5] border-b border-slate-200 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-800">
                Customer Support
              </p>
              <h2 className="text-3xl font-serif text-slate-900 mt-1">
                How can we <span className="italic">help you?</span>
              </h2>
            </div>
            <div className="text-xs text-slate-600 font-medium">
              ★★★★★ 4.9 · 2,400+ reviews
            </div>
          </div>

          {/* 3 Contact Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2 shadow-sm">
              <div className="font-semibold text-slate-900">Call Us</div>
              <div className="text-xs text-slate-500">
                +91 40-4200-XXXX · Mon–Fri, 9am–6pm IST
              </div>
              <a
                href="tel:+914042000000"
                className="inline-block text-xs font-semibold text-amber-700 hover:underline pt-1"
              >
                Call now →
              </a>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2 shadow-sm">
              <div className="font-semibold text-slate-900">Email Support</div>
              <div className="text-xs text-slate-500">
                support@sart.co · Reply within 24 hours
              </div>
              <a
                href="mailto:support@sart.co"
                className="inline-block text-xs font-semibold text-amber-700 hover:underline pt-1"
              >
                Send email →
              </a>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-900">Live Chat</span>
                <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-emerald-100 text-emerald-700">
                  Online
                </span>
              </div>
              <div className="text-xs text-slate-500">
                Chat with an agent · Average wait: under 2 mins
              </div>
              <button
                type="button"
                onClick={() => handleSendMessage("Start live chat with an agent")}
                className="inline-block text-xs font-semibold text-amber-700 hover:underline pt-1"
              >
                Start chat →
              </button>
            </div>
          </div>

          {/* Callback Form + Studio & Hours */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900">
                <span className="font-semibold">Your details are pre-filled</span> — We&apos;ve pulled your info from your recent booking.
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Full name
                  </label>
                  <input
                    type="text"
                    defaultValue="SART Customer"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    defaultValue="customer@sart.co"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Phone number
                  </label>
                  <input
                    type="tel"
                    defaultValue="+91 98765 43210"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Order reference
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      defaultValue={bookings[0]?.id || "ORD-20482"}
                      className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                    />
                    <span className="px-2 py-1 text-[11px] font-medium bg-amber-100 text-amber-800 rounded">
                      auto-linked
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleSendMessage("Schedule a callback for my booking")}
                className="px-5 py-2.5 bg-amber-700 hover:bg-amber-800 text-white text-sm font-medium rounded-lg transition"
              >
                Schedule My Callback →
              </button>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-2">
                <div className="font-semibold text-slate-900">Visit Our Office</div>
                <div className="text-xs text-slate-500">
                  SART Logistics Hub, Katpadi, Vellore, Tamil Nadu 632106
                </div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-2 text-xs text-slate-600">
                <div className="font-semibold text-sm text-slate-900">Support Hours</div>
                <div className="flex justify-between">
                  <span>Mon – Fri</span>
                  <span className="font-medium text-slate-800">9:00 AM – 6:00 PM IST</span>
                </div>
                <div className="flex justify-between">
                  <span>Saturday</span>
                  <span className="font-medium text-slate-800">10:00 AM – 4:00 PM IST</span>
                </div>
                <div className="flex justify-between">
                  <span>Sunday</span>
                  <span className="text-slate-400">Closed</span>
                </div>
                <div className="text-emerald-600 font-medium pt-1">
                  ● Support is open right now
                </div>
              </div>
            </div>
          </div>

          {/* Common Questions */}
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-800">
              Quick Answers
            </p>
            <h3 className="text-2xl font-serif text-slate-900">Common questions</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-1">
                <div className="font-semibold text-sm text-slate-900">How do I track my order?</div>
                <p className="text-xs text-slate-500">
                  Log in and visit My Bookings — every shipment is tracked in real-time with carrier updates.
                </p>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-1">
                <div className="font-semibold text-sm text-slate-900">What&apos;s your refund policy?</div>
                <p className="text-xs text-slate-500">
                  Auto-refunds are enabled for eligible cancellations and typically process within 24–48 hours.
                </p>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-1">
                <div className="font-semibold text-sm text-slate-900">Can I change or cancel my booking?</div>
                <p className="text-xs text-slate-500">
                  Bookings can be modified before dispatch. Contact our Live Support Hub for urgent changes.
                </p>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-1">
                <div className="font-semibold text-sm text-slate-900">Do you support interstate freight?</div>
                <p className="text-xs text-slate-500">
                  Yes — we operate across India with Road, Rail, Air, and Maritime carrier options.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>






    </div>
  );
}
