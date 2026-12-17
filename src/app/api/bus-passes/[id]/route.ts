import { NextRequest, NextResponse } from 'next/server';
import { deleteBusPass, getBusPassById, updateBusPass } from '@/lib/busPassStore';

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const pass = getBusPassById(decodeURIComponent(id));
  if (!pass) {
    return NextResponse.json({ success: false, message: 'Bus pass not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true, pass });
}

export async function PUT(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const pass = updateBusPass(decodeURIComponent(id), body || {});
  if (!pass) {
    return NextResponse.json({ success: false, message: 'Bus pass not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true, pass });
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return PUT(req, context);
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const deleted = deleteBusPass(decodeURIComponent(id));
  if (!deleted) {
    return NextResponse.json({ success: false, message: 'Bus pass not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true, message: 'Bus pass deleted' });
}
