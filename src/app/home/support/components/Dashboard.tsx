"use client";

import { useState } from "react";
import { PhoneCall, Video, X, Siren } from "lucide-react";
import AgentChat from "./AgentChat";
import QuickActions from "./QuickActions";
import LiveHelp from "./LiveHelp";
import BottomPanels from "./BottomPanels";

export type CallKind = "video_call" | "audio_call" | "human_agent" | "sos";

export default function Dashboard() {
  const [call, setCall] = useState<CallKind | null>(null);
  const [prompt, setPrompt] = useState<{ text: string; n: number } | null>(null);

  const askAgent = (text: string) => setPrompt((p) => ({ text, n: (p?.n ?? 0) + 1 }));

  return (
    <main className="page">
      <div className="grid">
        <QuickActions onCall={setCall} onAsk={askAgent} />
        <AgentChat onCall={setCall} externalPrompt={prompt} />
        <LiveHelp onCall={setCall} />
      </div>
      <BottomPanels onAsk={askAgent} />
      {call && <CallOverlay kind={call} onClose={() => setCall(null)} />}
    </main>
  );
}

const copy: Record<CallKind, { title: string; sub: string }> = {
  video_call: { title: "Starting video call", sub: "Connecting you to the next available agent" },
  audio_call: { title: "Starting audio call", sub: "An agent will call you in under 1 minute" },
  human_agent: { title: "Connecting to an agent", sub: "Your chat history is shared so you don't repeat yourself" },
  sos: { title: "SOS dispatch alerted", sub: "Sharing your live GPS location with the nearest response unit" },
};

function CallOverlay({ kind, onClose }: { kind: CallKind; onClose: () => void }) {
  const Icon = kind === "video_call" ? Video : kind === "sos" ? Siren : PhoneCall;
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={copy[kind].title}>
      <div className={`call-card ${kind === "sos" ? "call-sos" : ""}`}>
        <button className="icon-btn call-close" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
        <div className="pulse-ring"><Icon size={30} /></div>
        <h2>{copy[kind].title}</h2>
        <p>{copy[kind].sub}</p>
        <button className="btn btn-red" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}
