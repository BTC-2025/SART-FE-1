import { NextRequest, NextResponse } from 'next/server';
import { deleteLocalBus, updateLocalBus } from '@/lib/localBusStore';

export async function PUT(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const updated = updateLocalBus(decodeURIComponent(id), body || {});
    if (!updated) {
      return NextResponse.json({ success: false, message: 'Local bus not found.' }, { status: 404 });
    }
    return NextResponse.json({ success: true, bus: updated });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message || 'Failed to update local bus.' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const ok = deleteLocalBus(decodeURIComponent(id));
  if (!ok) {
    return NextResponse.json({ success: false, message: 'Local bus not found.' }, { status: 404 });
  }
  return NextResponse.json({ success: true, deletedId: id });
}
