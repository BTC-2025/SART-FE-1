import { NextRequest, NextResponse } from 'next/server';
import { getTourByShareToken } from '@/lib/tourStore';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ shareToken: string }> }
) {
  const { shareToken } = await context.params;
  const tour = getTourByShareToken(decodeURIComponent(shareToken));
  if (!tour) {
    return NextResponse.json({ success: false, message: 'Shared tour not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true, data: tour });
}
