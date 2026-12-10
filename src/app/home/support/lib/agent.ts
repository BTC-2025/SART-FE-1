import Anthropic from "@anthropic-ai/sdk";
import { bookings, tickets, CUSTOMER, type Ticket } from "./data";

export type ChatMessage = { role: "user" | "assistant"; content: string };
export type AgentReply = { reply: string; action?: "video_call" | "audio_call" | "human_agent" | "sos" };

/* ------------------------------------------------------------------ */
/* Tools the agent can call (these hit your real backend in production) */
/* ------------------------------------------------------------------ */
const findBooking = (id?: string, mobile?: string) => {
  if (id) return bookings.find((b) => b.id.toLowerCase() === id.trim().toLowerCase());
  const m = (mobile ?? CUSTOMER.mobile).replace(/\D/g, "").slice(-10);
  return bookings.filter((b) => b.mobile === m)[0];
};

export function runTool(name: string, input: Record<string, string | undefined>) {
  switch (name) {
    case "lookup_booking": {
      const b = findBooking(input.booking_id, input.mobile);
      return b ? b : { error: "No booking found for the details given." };
    }
    case "get_driver_details": {
      const b = findBooking(input.booking_id);
      if (!b) return { error: "Booking not found." };
      if (!b.driver)
        return {
          assigned: false,
          message: "Dispatch has not assigned a driver yet. Name and phone are shared as soon as dispatch confirms.",
        };
      return { assigned: true, ...b.driver };
    }
    case "request_refund": {
      const b = findBooking(input.booking_id);
      if (!b) return { error: "Booking not found." };
      if (b.status === "Cancelled")
        return { eligible: true, amount: b.fare, timeline: "5-7 business days to the original payment method", refund_ref: `RF-${b.id.slice(-5)}` };
      if (b.status === "Confirmed")
        return { eligible: true, amount: Math.round(b.fare * 0.9), note: "10% cancellation fee applies. The booking will be cancelled first.", timeline: "5-7 business days" };
      return { eligible: false, reason: `A ${b.status.toLowerCase()} booking is not eligible for a refund.` };
    }
    case "list_tickets":
      return tickets;
    case "create_ticket": {
      const t: Ticket = {
        id: `SRT-${10025 + Math.floor(Math.random() * 40)}`,
        issue: input.issue ?? "General issue",
        status: "Pending",
        updated: "10 Dec 2026",
      };
      return { created: true, ...t };
    }
    default:
      return { error: "Unknown tool" };
  }
}

const tools: Anthropic.Tool[] = [
  {
    name: "lookup_booking",
    description: "Find a booking by booking ID, or the customer's latest booking by mobile number.",
    input_schema: { type: "object", properties: { booking_id: { type: "string" }, mobile: { type: "string" } } },
  },
  {
    name: "get_driver_details",
    description: "Get driver name, phone and vehicle number for a booking.",
    input_schema: { type: "object", properties: { booking_id: { type: "string" } }, required: ["booking_id"] },
  },
  {
    name: "request_refund",
    description: "Check refund eligibility and amount for a booking and start the refund.",
    input_schema: { type: "object", properties: { booking_id: { type: "string" } }, required: ["booking_id"] },
  },
  { name: "list_tickets", description: "List the customer's support tickets.", input_schema: { type: "object", properties: {} } },
  {
    name: "create_ticket",
    description: "Raise a new support ticket.",
    input_schema: { type: "object", properties: { issue: { type: "string" } }, required: ["issue"] },
  },
];

const SYSTEM = `You are SART AI Smart Assistant, the support co-pilot for SART, a cargo, cab and bus booking service in India.
The signed-in customer is ${CUSTOMER.name}, mobile ${CUSTOMER.mobile}. "My latest trip" means their most recent booking.
Today is 10 Dec 2026.
Rules:
- Always use tools for booking, driver, refund and ticket facts. Never invent IDs, names, phone numbers or amounts.
- Reply in 1-3 short sentences, friendly and plain. Amounts in ₹.
- If no driver is assigned, say so and that details will be shared as soon as dispatch confirms.
- For emergencies (accident, unsafe, stranded, harassment), tell the customer to use the 24/7 Roadside & SOS button and start your reply with [SOS].
- If the customer wants a person or the issue is beyond your tools, start your reply with [HUMAN]. For a video call start with [VIDEO], for an audio call start with [AUDIO].`;

/* ------------------------------------------------------------------ */
/* Claude-powered agent with tool loop                                  */
/* ------------------------------------------------------------------ */
function parseAction(text: string): AgentReply {
  const map: Record<string, AgentReply["action"]> = {
    "[SOS]": "sos", "[HUMAN]": "human_agent", "[VIDEO]": "video_call", "[AUDIO]": "audio_call",
  };
  for (const tag of Object.keys(map)) {
    if (text.startsWith(tag)) return { reply: text.slice(tag.length).trim(), action: map[tag] };
  }
  return { reply: text };
}

async function runClaude(history: ChatMessage[]): Promise<AgentReply> {
  const client = new Anthropic();
  const model = process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5";
  const msgs: Anthropic.MessageParam[] = history.map((m) => ({ role: m.role, content: m.content }));

  for (let i = 0; i < 5; i++) {
    const res = await client.messages.create({ model, max_tokens: 600, system: SYSTEM, tools, messages: msgs });
    if (res.stop_reason !== "tool_use") {
      const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
      return parseAction(text || "Sorry, I couldn't get that. Could you rephrase?");
    }
    msgs.push({ role: "assistant", content: res.content });
    const results: Anthropic.ToolResultBlockParam[] = res.content
      .filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use")
      .map((b) => ({
        type: "tool_result",
        tool_use_id: b.id,
        content: JSON.stringify(runTool(b.name, b.input as Record<string, string>)),
      }));
    msgs.push({ role: "user", content: results });
  }
  return { reply: "This is taking longer than expected. Let me connect you with a support agent.", action: "human_agent" };
}

/* ------------------------------------------------------------------ */
/* Offline fallback so the demo works without an API key               */
/* ------------------------------------------------------------------ */
function runRules(text: string): AgentReply {
  const t = text.toLowerCase();
  const idMatch = text.match(/SART-\d{5}/i)?.[0];
  const b = findBooking(idMatch);

  if (/(accident|unsafe|sos|emergency|stranded|breakdown|harass)/.test(t))
    return { reply: "I'm sorry you're in this situation. Please tap 24/7 Roadside & SOS Assistance now so dispatch can track your live location.", action: "sos" };
  if (/video/.test(t)) return { reply: "Starting a video call with the next available agent.", action: "video_call" };
  if (/(audio|voice|call me|callback)/.test(t)) return { reply: "Connecting you on an audio call. Wait time is under 1 minute.", action: "audio_call" };
  if (/(agent|human|person|talk to)/.test(t)) return { reply: "Sure, I'm passing this chat to a live agent now.", action: "human_agent" };
  if (/(driver|delay|late|where)/.test(t)) {
    const d = runTool("get_driver_details", { booking_id: b?.id }) as { assigned?: boolean; name?: string; phone?: string; vehicleNo?: string };
    return d.assigned
      ? { reply: `Your driver is ${d.name} (${d.phone}) in vehicle ${d.vehicleNo}.` }
      : { reply: "A driver hasn't been assigned to your latest trip yet. As soon as dispatch confirms, their name and phone number will be updated here." };
  }
  if (/refund/.test(t)) {
    const r = runTool("request_refund", { booking_id: b?.id ?? "SART-88105" }) as { eligible?: boolean; amount?: number; timeline?: string; reason?: string; refund_ref?: string };
    return r.eligible
      ? { reply: `Refund of ₹${r.amount} is initiated${r.refund_ref ? ` (ref ${r.refund_ref})` : ""}. It reaches you in ${r.timeline}.` }
      : { reply: r.reason ?? "That booking isn't eligible for a refund." };
  }
  if (/ticket/.test(t) && /(raise|create|new|issue)/.test(t)) {
    const c = runTool("create_ticket", { issue: text }) as Ticket;
    return { reply: `Ticket ${c.id} is raised. Our team will update you within 2 hours.` };
  }
  if (/ticket/.test(t)) return { reply: "You have 3 tickets: SRT-10024 is in progress, SRT-10023 is resolved and SRT-10022 is pending." };
  if (/(booking|status|track|trip)/.test(t) && b)
    return { reply: `${b.id} (${b.route}, ${b.type}) is ${b.status.toLowerCase()}. Pickup: ${b.pickup}. ${b.driver ? "" : "Driver not assigned yet."}` };
  return { reply: "I can check bookings, refunds, driver details and tickets. What do you need help with?" };
}

export async function runAgent(history: ChatMessage[]): Promise<AgentReply> {
  const last = history[history.length - 1]?.content ?? "";
  if (!process.env.ANTHROPIC_API_KEY) return runRules(last);
  try {
    return await runClaude(history);
  } catch (e) {
    console.error("Claude call failed, using rules:", e);
    return runRules(last);
  }
}
