import { NextResponse } from "next/server";
import { runAgent, type ChatMessage } from "@/lib/agent";

export async function POST(req: Request) {
  const { messages } = (await req.json()) as { messages: ChatMessage[] };
  if (!Array.isArray(messages) || messages.length === 0)
    return NextResponse.json({ reply: "Say something and I'll help." }, { status: 400 });
  const result = await runAgent(messages.slice(-12));
  return NextResponse.json(result);
}
