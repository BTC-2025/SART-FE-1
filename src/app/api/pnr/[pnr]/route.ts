import { NextRequest, NextResponse } from 'next/server';
import { RailwayAdapter } from '@/lib/railwayAdapter';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ pnr: string }> }
) {
  const { pnr } = await context.params;
  const data = await RailwayAdapter.getPnrStatus(pnr);
  return NextResponse.json({ success: true, ...data });
}
