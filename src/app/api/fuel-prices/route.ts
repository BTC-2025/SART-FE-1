import { NextResponse } from 'next/server';

const BACKEND_BASE =
  process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const queryString = searchParams.toString();
    const targetUrl = `${BACKEND_BASE}/api/fuel-prices${queryString ? `?${queryString}` : ''}`;

    const res = await fetch(targetUrl, {
      cache: 'no-store',
      headers: {
        Accept: 'application/json'
      },
      signal: AbortSignal.timeout(18000)
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return NextResponse.json(
        {
          success: false,
          message: `Backend returned status ${res.status}${errText ? `: ${errText}` : ''}`
        },
        { status: res.status }
      );
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (err: any) {
    console.error('[Next.js API /api/fuel-prices] Backend proxy error:', err?.message);
    return NextResponse.json(
      {
        success: false,
        message: 'Backend fuel price service (port 5000) is currently unreachable. Please ensure SART-BE-1-main backend is running.'
      },
      { status: 503 }
    );
  }
}
