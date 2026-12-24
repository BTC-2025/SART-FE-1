import { NextRequest, NextResponse } from 'next/server';

const FUEL_API_BASE =
  process.env.FUEL_INDIA_API_URL || 'https://fuelprice-api-india.herokuapp.com';

export async function GET(req: NextRequest) {
  const path = req.nextUrl.searchParams.get('path') || '/states';
  const cleanPath = path.startsWith('/') ? path : `/${path}`;

  try {
    const upstream = await fetch(`${FUEL_API_BASE.replace(/\/$/, '')}${cleanPath}`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(6000),
    });
    const data = await upstream.json().catch(() => null);
    if (!upstream.ok || !data) {
      return NextResponse.json(
        { success: false, message: `Upstream fuel API returned ${upstream.status}` },
        { status: upstream.status || 502 }
      );
    }
    return NextResponse.json(data, { status: 200 });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Live fuel API unreachable' },
      { status: 502 }
    );
  }
}
