import { NextResponse } from 'next/server';
import { getPendingSuperAdminUsedVehicles } from '@/lib/usedVehicleStore';

export async function GET() {
  const vehicles = getPendingSuperAdminUsedVehicles();
  return NextResponse.json({ success: true, count: vehicles.length, data: vehicles });
}
