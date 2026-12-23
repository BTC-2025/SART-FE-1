import { NextRequest, NextResponse } from 'next/server';
import { reviewUsedVehicleBySuperAdmin } from '@/lib/usedVehicleStore';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ vehicleId: string }> }
) {
  const { vehicleId } = await context.params;
  const body = await req.json();
  const action = body?.action === 'APPROVE' ? 'APPROVE' : 'REJECT';
  const remarks = String(body?.remarks || '');

  const updated = reviewUsedVehicleBySuperAdmin(decodeURIComponent(vehicleId), action, remarks);
  if (!updated) {
    return NextResponse.json(
      { success: false, message: 'Vehicle not awaiting Super Admin approval.' },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true, status: updated.status, data: updated });
}
