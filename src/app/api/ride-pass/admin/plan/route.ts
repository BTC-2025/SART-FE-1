import { NextRequest, NextResponse } from 'next/server';
import { createRidePassPlan, normalizeDuration, normalizeVehicleType } from '@/lib/ridePassStore';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const vehicleType = normalizeVehicleType(body?.vehicleType);
    const duration = normalizeDuration(body?.duration);
    const name = String(body?.name || '').trim();
    const price = Number(body?.price);
    const discountPercent = Number(body?.discountPercent);

    if (!vehicleType || !duration || !name || Number.isNaN(price) || price < 0 || Number.isNaN(discountPercent) || discountPercent < 0 || discountPercent > 100) {
      return NextResponse.json(
        { success: false, message: 'Valid vehicleType, duration, name, price, and discountPercent (0-100) are required.' },
        { status: 400 }
      );
    }

    const plan = createRidePassPlan({
      vehicleType,
      duration,
      name,
      price,
      discountPercent,
      description: body?.description,
      isActive: body?.isActive !== false,
      createdBy: req.headers.get('x-portal-role') || 'ADMIN',
    });
    return NextResponse.json({ success: true, plan }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message || 'Failed to create plan.' }, { status: 500 });
  }
}
