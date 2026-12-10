"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, Paperclip, Send, User, Video, Mic, Headphones } from "lucide-react";
import type { CallKind } from "./Dashboard";

type Msg = { id: number; role: "user" | "assistant"; content: string; time: string };

const now = () =>
  new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true }).toUpperCase();

const chips = ["Track My Booking", "Request Refund", "Call Driver", "Trip Delay"];

export default function AgentChat({
  onCall,
  externalPrompt,
}: {
  onCall: (k: CallKind) => void;
  externalPrompt: { text: string; n: number } | null;
}) {
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      id: 0,
      role: "assistant",
      content: "Hello! I'm SART AI Smart Assistant. Ask me anything about your bookings, refunds, driver details, or trip status.",
      time: now(),
    },
  ]);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const idRef = useRef(1);
  const msgsRef = useRef<Msg[]>(msgs);
  msgsRef.current = msgs;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, typing]);

  async function send(content: string) {
    const clean = content.trim();
    if (!clean || typing) return;
    const userMsg: Msg = { id: idRef.current++, role: "user", content: clean, time: now() };
    const history = [...msgsRef.current, userMsg];
    setMsgs(history);
    setText("");
    setTyping(true);
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.map(({ role, content }) => ({ role, content })) }),
      });
      const data = (await res.json()) as { reply: string; action?: CallKind };
      await new Promise((r) => setTimeout(r, 500)); // short pause so the typing dots feel natural
      setMsgs((m) => [...m, { id: idRef.current++, role: "assistant", content: data.reply, time: now() }]);
      if (data.action) onCall(data.action);
    } catch {
      setMsgs((m) => [
        ...m,
        { id: idRef.current++, role: "assistant", content: "I couldn't reach support right now. Please try again or use Call Support.", time: now() },
      ]);
    } finally {
      setTyping(false);
    }
  }

  // Quick-action tiles on the left can push a question into the chat.
  useEffect(() => {
    if (externalPrompt) send(externalPrompt.text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalPrompt?.n]);

  return (
    <section className="panel chat-panel" aria-label="AI Co-Pilot">
      <header className="panel-head">
        <Bot size={17} />
        <h2>AI Co-Pilot &amp; Live Ticket Timeline</h2>
        <span className="online"><i /> Online</span>
      </header>

      <div className="chat-body" aria-live="polite">
        {msgs.map((m) => (
          <div key={m.id} className={`row ${m.role}`}>
            {m.role === "assistant" && <span className="avatar bot"><Bot size={18} /></span>}
            <div className="bubble-wrap">
              <div className="bubble">{m.content}</div>
              <time>{m.time}</time>
            </div>
            {m.role === "user" && <span className="avatar user"><User size={18} /></span>}
          </div>
        ))}
        {typing && (
          <div className="row assistant">
            <span className="avatar bot"><Bot size={18} /></span>
            <div className="bubble typing" aria-label="Assistant is typing"><i /><i /><i /></div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="chips">
        {chips.map((c) => (
          <button key={c} className="chip" onClick={() => send(c)}>{c}</button>
        ))}
      </div>

      <form className="composer" onSubmit={(e) => { e.preventDefault(); send(text); }}>
        <Paperclip size={17} className="clip" />
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type your message..." aria-label="Message" />
        <button type="submit" className="send" aria-label="Send" disabled={!text.trim() || typing}>
          <Send size={17} />
        </button>
      </form>

      <div className="call-row">
        <button className="btn btn-blue" onClick={() => onCall("video_call")}><Video size={16} /> Start Video Call</button>
        <button className="btn btn-green" onClick={() => onCall("audio_call")}><Mic size={16} /> Start Audio Call</button>
        <button className="btn btn-orange" onClick={() => onCall("human_agent")}><Headphones size={16} /> Talk to Agent</button>
      </div>
    </section>
  );
}
