import { NextRequest, NextResponse } from "next/server";

const HELP_CENTER_URL =
  process.env.SART_HELP_CENTER_URL || "http://localhost:5000";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const upstream = await fetch(`${HELP_CENTER_URL}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await upstream.json().catch(() => ({}));
    return NextResponse.json(data, { status: upstream.status });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { error: "sart-help-center unreachable", details: message },
      { status: 502 }
    );
  }
}
