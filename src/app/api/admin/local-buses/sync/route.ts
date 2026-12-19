import { NextResponse } from 'next/server';
import { syncLocalBusesFromActiveGovtApis } from '@/lib/localBusStore';

export async function POST() {
  const result = syncLocalBusesFromActiveGovtApis();
  return NextResponse.json({ success: true, ...result });
}
