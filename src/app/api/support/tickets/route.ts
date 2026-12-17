import { NextRequest, NextResponse } from 'next/server';
import { createSupportTicket, listSupportTickets } from '@/lib/supportTicketStore';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status') || undefined;
  const city = searchParams.get('city') || undefined;
  const tickets = listSupportTickets({ status, city });
  return NextResponse.json({ success: true, tickets });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const ticket = createSupportTicket(body || {});
    return NextResponse.json({ success: true, ticket }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message || 'Failed to create ticket' }, { status: 400 });
  }
}
