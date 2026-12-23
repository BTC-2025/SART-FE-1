import { NextRequest, NextResponse } from 'next/server';
import { getApprovedUsedVehicles } from '@/lib/usedVehicleStore';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const vehicleType = searchParams.get('vehicleType') || undefined;
  const brand = searchParams.get('brand') || undefined;
  const vehicles = getApprovedUsedVehicles({ vehicleType, brand });
  return NextResponse.json({ success: true, count: vehicles.length, data: vehicles });
}
