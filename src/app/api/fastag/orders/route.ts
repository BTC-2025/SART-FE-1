import { NextRequest, NextResponse } from 'next/server';
import {
  createFastTagOrder,
  listAllFastTagOrders,
  listUserFastTagOrders,
} from '@/lib/fastagStore';

function extractUserId(req: NextRequest): string {
  const auth = req.headers.get('authorization');
  if (auth?.startsWith('Bearer ')) {
    try {
      const payloadPart = auth.slice(7).split('.')[1];
      if (payloadPart) {
        const decoded = JSON.parse(
          Buffer.from(payloadPart.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')
        );
        const uid = decoded?.id || decoded?._id || decoded?.userId || decoded?.email;
        if (uid) return String(uid);
      }
    } catch {
      /* ignore */
    }
  }
  return (req.headers.get('x-user-id') || req.nextUrl.searchParams.get('userId') || '').trim();
}

export async function GET(req: NextRequest) {
  const scope = req.nextUrl.searchParams.get('scope') || '';
  if (scope === 'all') {
    return NextResponse.json({
      success: true,
      orders: listAllFastTagOrders(),
    });
  }
  const userId = extractUserId(req);
  return NextResponse.json({
    success: true,
    orders: listUserFastTagOrders(userId),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const userId = extractUserId(req) || String(body?.userId || '').trim();
    if (!userId || userId === 'guest-user') {
      return NextResponse.json({ success: false, message: 'Login required to purchase FASTag.' }, { status: 401 });
    }
    const {
      userName,
      mobile,
      planId,
      planName,
      fastagClass,
      vehicleType,
      vehicleBrand,
      vehicleModel,
      rcNumber,
      plateNumber,
      bank,
      amountPaid,
      paymentMethod,
    } = body || {};

    if (!userName || !mobile || !vehicleType || !vehicleBrand || !vehicleModel || !rcNumber || !plateNumber) {
      return NextResponse.json(
        { success: false, message: 'All user and vehicle details (Name, Mobile, Type, Brand, Model, RC No, Plate No) are required.' },
        { status: 400 }
      );
    }

    const order = createFastTagOrder({
      userId,
      userName,
      mobile,
      planId: planId || 'custom',
      planName: planName || `Class ${fastagClass || '04'} FASTag`,
      fastagClass: fastagClass || '04',
      vehicleType,
      vehicleBrand,
      vehicleModel,
      rcNumber,
      plateNumber,
      bank: bank || 'NHAI / IHMCL FASTag',
      amountPaid: Number(amountPaid || 500),
      paymentMethod: paymentMethod || 'UPI',
    });

    return NextResponse.json({ success: true, order }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Failed to issue FASTag.' },
      { status: 500 }
    );
  }
}
