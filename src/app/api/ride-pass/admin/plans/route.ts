import { NextResponse } from 'next/server';
import { listRidePassPlans } from '@/lib/ridePassStore';

export async function GET() {
  return NextResponse.json({ success: true, plans: listRidePassPlans() });
}
