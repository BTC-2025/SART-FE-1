import { NextResponse } from 'next/server';

export async function GET() {
  const backend = process.env.SART_BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL;
  if (backend) {
    try {
      const res = await fetch(`${backend.replace(/\/$/, '')}/api/rental/bookings`, {
        cache: 'no-store',
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const data = await res.json().catch(() => null);
        if (data) return NextResponse.json(data, { status: 200 });
      }
    } catch {
      // fallback
    }
  }
  return NextResponse.json({ success: true, bookings: [], data: [] }, { status: 200 });
}
