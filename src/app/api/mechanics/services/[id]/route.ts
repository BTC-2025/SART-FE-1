import { NextResponse } from 'next/server';

const BACKEND_BASE =
  process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000';

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const auth = request.headers.get('authorization') || '';
    const res = await fetch(`${BACKEND_BASE}/api/mechanics/services/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(auth ? { Authorization: auth } : {})
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000)
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      { success: false, message: 'Backend mechanics service (port 5000) is unreachable.' },
      { status: 503 }
    );
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const auth = request.headers.get('authorization') || '';
    const res = await fetch(`${BACKEND_BASE}/api/mechanics/services/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: {
        Accept: 'application/json',
        ...(auth ? { Authorization: auth } : {})
      },
      signal: AbortSignal.timeout(10000)
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      { success: false, message: 'Backend mechanics service (port 5000) is unreachable.' },
      { status: 503 }
    );
  }
}
