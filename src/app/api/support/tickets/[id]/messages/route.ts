import { NextRequest, NextResponse } from 'next/server';
import { addSupportTicketMessage } from '@/lib/supportTicketStore';

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const text = String(body?.text || body?.message || '').trim();
  const sender = body?.sender === 'agent' || body?.sender === 'bot' ? body.sender : 'user';
  if (!text) {
    return NextResponse.json({ success: false, message: 'Message text is required' }, { status: 400 });
  }
  const ticket = addSupportTicketMessage(decodeURIComponent(id), sender, text);
  if (!ticket) {
    return NextResponse.json({ success: false, message: 'Ticket not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true, ticket });
}
