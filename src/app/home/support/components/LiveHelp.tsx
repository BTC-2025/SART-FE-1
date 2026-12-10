"use client";

import { useState } from "react";
import { Headset, Video, MessageSquare, Phone, Mail, Search, FileText, Smartphone, Car, ChevronDown } from "lucide-react";
import type { CallKind } from "./Dashboard";
import { bookings } from "@/lib/data";

export default function LiveHelp({ onCall }: { onCall: (k: CallKind) => void }) {
  const [id, setId] = useState("");
  const [mobile, setMobile] = useState("");
  const [type, setType] = useState("");
  const [result, setResult] = useState<string | null>(null);

  function check() {
    const found = bookings.find(
      (b) => (id && b.id.toLowerCase() === id.trim().toLowerCase()) || (mobile && b.mobile === mobile.replace(/\D/g, "").slice(-10))
    );
    setResult(
      found
        ? `${found.id}: ${found.route} is ${found.status.toLowerCase()}. ${found.driver ? `Driver ${found.driver.name}.` : "Driver not assigned yet."}`
        : "No booking found. Check the ID or mobile number and try again."
    );
  }

  return (
    <div className="col">
      <section className="panel" aria-label="Live help">
        <header className="panel-head"><Headset size={17} /><h2>Live Help &amp; Agent Status</h2></header>
        <div className="panel-body">
          <div className="hub">
            <span className="hub-dot" />
            <div>
              <strong>Live Support Hub</strong>
              <small>18 Agents Online • Wait Time &lt; 1 min</small>
            </div>
          </div>
          <button className="btn btn-blue wide" onClick={() => onCall("video_call")}><Video size={17} /> Start Live Video/Audio Call</button>
          <button className="btn btn-outline wide" onClick={() => onCall("human_agent")}><MessageSquare size={17} /> Chat with Agent</button>
          <p className="contact"><Phone size={15} /> <span>SOS Dispatcher: <b>+91-40-4200-XXXX</b></span></p>
          <p className="contact"><Mail size={15} /> <span>Cargo Helpline: <b>+91-40-4700-YYYY</b></span></p>
        </div>
      </section>

      <section className="panel" aria-label="Track booking">
        <header className="panel-head"><Search size={17} /><h2>Track Your Booking / Application</h2></header>
        <div className="panel-body form">
          <label className="field"><FileText size={15} /><input value={id} onChange={(e) => setId(e.target.value)} placeholder="Enter Booking / Application ID" /></label>
          <label className="field"><Smartphone size={15} /><input value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="Registered Mobile Number" inputMode="tel" /></label>
          <label className="field">
            <Car size={15} />
            <select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="">Select Booking Type</option>
              <option>Cargo / FTL</option><option>Cab</option><option>Bus</option>
            </select>
            <ChevronDown size={14} />
          </label>
          <button className="btn btn-green wide" onClick={check}>Check Status</button>
          {result && <p className="result" role="status">{result}</p>}
        </div>
      </section>
    </div>
  );
}
