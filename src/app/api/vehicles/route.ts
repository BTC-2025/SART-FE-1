import { NextResponse } from 'next/server';

const BACKEND_BASE = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const endpoint = searchParams.get('endpoint');
    const forwarded = new URLSearchParams(searchParams);
    forwarded.delete('endpoint');

    const subPath =
      endpoint === 'brands'
        ? '/brands'
        : endpoint === 'categories'
          ? '/categories'
          : '';
    const qs = forwarded.toString();
    const targetUrl = `${BACKEND_BASE}/api/vehicles${subPath}${qs ? `?${qs}` : ''}`;

    const res = await fetch(targetUrl, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(12000)
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return NextResponse.json(
        {
          success: false,
          message: `Backend /api/vehicles returned status ${res.status}${errText ? `: ${errText}` : ''}`
        },
        { status: res.status }
      );
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (err: any) {
    console.error('[Next.js API /api/vehicles] Backend proxy error:', err?.message);
    return NextResponse.json(
      {
        success: false,
        message: 'Backend vehicle catalog service (port 5000) is currently unreachable.'
      },
      { status: 503 }
    );
  }
}
