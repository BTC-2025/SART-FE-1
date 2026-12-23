import { NextRequest, NextResponse } from 'next/server';
import {
  getTatkalMonitorSnapshot,
  resetInventoryBucketForSimulation,
  updateTatkalConfig,
} from '@/lib/tatkalLockStore';

export async function GET() {
  return NextResponse.json({
    success: true,
    ...getTatkalMonitorSnapshot(),
  });
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const portalRole = String(body?.portalRole || req.headers.get('x-portal-role') || '').toUpperCase();
    if (portalRole !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { success: false, message: 'Only Super Admin can update Tatkal lock & rate-limit settings.' },
        { status: 403 }
      );
    }
    const config = updateTatkalConfig(body);
    return NextResponse.json({ success: true, config });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message || 'Update failed.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (body?.action === 'reset_sim') {
      const bucket = resetInventoryBucketForSimulation(
        String(body?.trainNo || '12675'),
        String(body?.journeyDate || new Date().toISOString().slice(0, 10)),
        String(body?.travelClass || '3A'),
        Number(body?.totalSeats || 1)
      );
      return NextResponse.json({ success: true, inventory: bucket });
    }
    return NextResponse.json({ success: false, message: 'Unknown action.' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message || 'Action failed.' }, { status: 500 });
  }
}
