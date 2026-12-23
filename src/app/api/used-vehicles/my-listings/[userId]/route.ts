import { NextRequest, NextResponse } from 'next/server';
import { getUserUsedVehicles } from '@/lib/usedVehicleStore';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ userId: string }> }
) {
  const { userId } = await context.params;
  const listings = getUserUsedVehicles(decodeURIComponent(userId));
  return NextResponse.json({ success: true, count: listings.length, data: listings });
}
