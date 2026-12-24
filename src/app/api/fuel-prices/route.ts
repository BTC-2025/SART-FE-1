import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const backendBase =
    process.env.SART_BACKEND_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    'http://localhost:5000';

  const targetUrl = `${backendBase.replace(/\/$/, '')}/api/fuel-prices?${searchParams.toString()}`;

  try {
    const upstream = await fetch(targetUrl, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });
    const data = await upstream.json().catch(() => null);
    if (!upstream.ok || !data) {
      return NextResponse.json(
        { success: false, message: data?.message || `Fuel prices API returned ${upstream.status}` },
        { status: upstream.status || 502 }
      );
    }
    return NextResponse.json(data, { status: 200 });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Live fuel prices API unreachable' },
      { status: 502 }
    );
  }
}
