import { NextRequest, NextResponse } from 'next/server';
import { listRidePassPlans } from '@/lib/ridePassStore';

export async function GET(req: NextRequest) {
  const vehicleType = req.nextUrl.searchParams.get('vehicleType');
  const plans = listRidePassPlans({ onlyActive: true, vehicleType });
  return NextResponse.json({ success: true, plans });
}
