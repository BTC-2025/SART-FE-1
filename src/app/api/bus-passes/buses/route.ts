import { NextRequest, NextResponse } from 'next/server';
import { createBus, deleteBus, listBuses, toggleBusActive, updateBus } from '@/lib/busPassStore';

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const buses = listBuses({
    state: sp.get('state') || undefined,
    isActive: sp.get('isActive') || undefined,
  });
  return NextResponse.json({ success: true, buses });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const { bus, error } = createBus({
    busId: body?.busId,
    busNumber: body?.busNumber,
    state: body?.state || 'Karnataka',
    isLocal: body?.isLocal !== false,
    isAC: Boolean(body?.isAC),
    isAirportBus: Boolean(body?.isAirportBus),
  });
  if (error || !bus) {
    return NextResponse.json({ success: false, message: error || 'Failed to register bus' }, { status: 400 });
  }
  return NextResponse.json({ success: true, bus }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const id = String(body?.busId || body?.id || '').trim();
  if (!id) {
    return NextResponse.json({ success: false, message: 'busId is required' }, { status: 400 });
  }
  const bus = toggleBusActive(id);
  if (!bus) {
    return NextResponse.json({ success: false, message: 'Bus not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true, bus });
}

export async function PUT(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const id = String(body?.busId || body?.id || '').trim();
  if (!id) {
    return NextResponse.json({ success: false, message: 'busId is required' }, { status: 400 });
  }
  const bus = updateBus(id, body);
  if (!bus) {
    return NextResponse.json({ success: false, message: 'Bus not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true, bus });
}

export async function DELETE(req: NextRequest) {
  const busId = req.nextUrl.searchParams.get('busId') || req.nextUrl.searchParams.get('id') || '';
  if (!busId.trim()) {
    return NextResponse.json({ success: false, message: 'busId query param is required' }, { status: 400 });
  }
  const deleted = deleteBus(busId.trim());
  if (!deleted) {
    return NextResponse.json({ success: false, message: 'Bus not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true, message: 'Bus deleted' });
}
