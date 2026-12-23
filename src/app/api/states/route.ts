import { NextResponse } from 'next/server';
import { listStatesWithCounts } from '@/lib/trainMasterStore';

export async function GET() {
  return NextResponse.json({
    success: true,
    states: listStatesWithCounts(),
  });
}
