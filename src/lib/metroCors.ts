import { NextRequest, NextResponse } from 'next/server';

export const metroCorsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export function metroOptionsResponse() {
  return new NextResponse(null, { status: 200, headers: metroCorsHeaders });
}

export function metroJson(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: metroCorsHeaders });
}

export function getMetroUserIdFromRequest(req: NextRequest, fallback?: string): string {
  const auth = req.headers.get('authorization') || '';
  if (auth.toLowerCase().startsWith('bearer ')) {
    const token = auth.slice(7).trim();
    if (token && token.includes('.')) {
      try {
        const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
        const uid = payload?.id || payload?._id || payload?.userId || payload?.email;
        if (uid) return String(uid);
      } catch {
        // ignore
      }
    }
  }
  return String(fallback || '').trim();
}
