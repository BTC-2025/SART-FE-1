import { NextRequest, NextResponse } from 'next/server';
import { approveBusPass } from '@/lib/busPassStore';

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const approvalStatus = body?.approvalStatus;
  if (approvalStatus !== 'Approved' && approvalStatus !== 'Rejected') {
    return NextResponse.json({ success: false, message: 'Invalid approvalStatus' }, { status: 400 });
  }
  const pass = approveBusPass(decodeURIComponent(id), {
    approvalStatus,
    approvedBy: body?.approvedBy,
    rejectionReason: body?.rejectionReason,
  });
  if (!pass) return NextResponse.json({ success: false, message: 'Bus pass not found' }, { status: 404 });
  return NextResponse.json({ success: true, pass });
}
