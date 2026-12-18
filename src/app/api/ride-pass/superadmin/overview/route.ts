import { NextResponse } from 'next/server';
import { getSuperAdminRidePassOverview } from '@/lib/ridePassStore';

export async function GET() {
  return NextResponse.json({ success: true, ...getSuperAdminRidePassOverview() });
}
