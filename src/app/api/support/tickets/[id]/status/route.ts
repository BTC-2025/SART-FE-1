import { NextRequest, NextResponse } from 'next/server';
import { updateSupportTicketStatus } from '@/lib/supportTicketStore';

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const status = body?.status;
  if (!['Open', 'In Progress', 'Resolved', 'Closed'].includes(status)) {
    return NextResponse.json({ success: false, message: 'Invalid status' }, { status: 400 });
  }
  const ticket = updateSupportTicketStatus(decodeURIComponent(id), status);
  if (!ticket) {
    return NextResponse.json({ success: false, message: 'Ticket not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true, ticket });
}
