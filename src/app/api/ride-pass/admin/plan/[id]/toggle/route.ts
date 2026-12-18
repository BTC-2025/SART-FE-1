import { NextRequest, NextResponse } from 'next/server';
import { toggleRidePassPlan } from '@/lib/ridePassStore';

export async function PATCH(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const plan = toggleRidePassPlan(decodeURIComponent(id));
  if (!plan) return NextResponse.json({ success: false, message: 'Ride pass plan not found.' }, { status: 404 });
  return NextResponse.json({ success: true, plan });
}
