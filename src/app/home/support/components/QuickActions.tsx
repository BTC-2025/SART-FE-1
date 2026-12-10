"use client";

import { Zap, Siren, MessageCircle, Phone, Ticket, Timer, Building2, ShieldCheck, ChevronRight } from "lucide-react";
import type { CallKind } from "./Dashboard";

const tiles = [
  { key: "chat", title: "Live Chat", sub: "Chat with Support", icon: MessageCircle, tone: "blue" },
  { key: "call", title: "Call Support", sub: "Request a Callback", icon: Phone, tone: "green" },
  { key: "ticket", title: "Raise Ticket", sub: "Report an Issue", icon: Ticket, tone: "orange" },
  { key: "track", title: "Track Booking", sub: "Check Your Booking", icon: Timer, tone: "teal" },
  { key: "corp", title: "Corporate / FTL", sub: "Enterprise Support", icon: Building2, tone: "purple" },
  { key: "ins", title: "Insurance & Claims", sub: "Claim Assistance", icon: ShieldCheck, tone: "green" },
] as const;

export default function QuickActions({ onCall, onAsk }: { onCall: (k: CallKind) => void; onAsk: (t: string) => void }) {
  const run = (key: string) => {
    if (key === "call") return onCall("audio_call");
    const prompts: Record<string, string> = {
      chat: "I'd like to chat with support",
      ticket: "I want to raise a ticket for an issue",
      track: "Track my latest booking",
      corp: "I need enterprise support for a corporate FTL booking",
      ins: "I want to file an insurance claim",
    };
    onAsk(prompts[key]);
  };

  return (
    <section className="panel" aria-label="Quick actions">
      <header className="panel-head"><Zap size={17} /><h2>Quick Emergency &amp; Self-Service Actions</h2></header>
      <div className="panel-body">
        <button className="sos" onClick={() => onCall("sos")}>
          <span className="sos-icon"><Siren size={22} /></span>
          <span>
            <strong>24/7 Roadside &amp; SOS Assistance</strong>
            <small>Tap for Emergency Dispatch • Live GPS Tracking</small>
          </span>
          <ChevronRight size={16} />
        </button>
        <div className="tiles">
          {tiles.map(({ key, title, sub, icon: Icon, tone }) => (
            <button key={key} className="tile" onClick={() => run(key)}>
              <span className={`tile-icon ${tone}`}><Icon size={22} /></span>
              <strong>{title}</strong>
              <small>{sub}</small>
              <ChevronRight size={14} className="tile-arrow" />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
