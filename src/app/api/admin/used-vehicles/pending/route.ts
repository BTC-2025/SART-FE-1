import { NextResponse } from 'next/server';
import { getPendingAdminUsedVehicles } from '@/lib/usedVehicleStore';

export async function GET() {
  const vehicles = getPendingAdminUsedVehicles();
  return NextResponse.json({ success: true, count: vehicles.length, data: vehicles });
}
