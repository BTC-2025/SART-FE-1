import { NextRequest, NextResponse } from 'next/server';
import { listSupportTickets } from '@/lib/supportTicketStore';

export async function GET(_req: NextRequest, context: { params: Promise<{ userId: string }> }) {
  const { userId } = await context.params;
  const tickets = listSupportTickets({ userId: decodeURIComponent(userId) });
  return NextResponse.json({ success: true, tickets });
}
