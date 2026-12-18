import { NextRequest, NextResponse } from 'next/server';
import { deleteRidePassPlan, updateRidePassPlan } from '@/lib/ridePassStore';

export async function PUT(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const plan = updateRidePassPlan(decodeURIComponent(id), body || {});
    if (!plan) return NextResponse.json({ success: false, message: 'Ride pass plan not found.' }, { status: 404 });
    return NextResponse.json({ success: true, plan });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message || 'Failed to update plan.' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const ok = deleteRidePassPlan(decodeURIComponent(id));
  if (!ok) return NextResponse.json({ success: false, message: 'Ride pass plan not found.' }, { status: 404 });
  return NextResponse.json({ success: true, deletedId: id });
}
