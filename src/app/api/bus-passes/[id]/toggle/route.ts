import { NextRequest, NextResponse } from 'next/server';
import { toggleBusPass } from '@/lib/busPassStore';

export async function PATCH(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const pass = toggleBusPass(decodeURIComponent(id));
  if (!pass) return NextResponse.json({ success: false, message: 'Bus pass not found' }, { status: 404 });
  return NextResponse.json({ success: true, pass });
}
