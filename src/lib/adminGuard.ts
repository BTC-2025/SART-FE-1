import { NextRequest, NextResponse } from 'next/server';

/**
 * Admin routes need the `x-admin-key` header to equal ADMIN_API_KEY.
 * Without a configured key they are open in development and closed in production.
 */
export function denyUnlessAdmin(req: NextRequest): NextResponse | null {
  const key = process.env.ADMIN_API_KEY;
  const ok = key ? req.headers.get('x-admin-key') === key : process.env.NODE_ENV !== 'production';
  return ok ? null : NextResponse.json({ success: false, message: 'Not authorised.' }, { status: 403 });
}
