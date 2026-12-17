import { NextRequest, NextResponse } from 'next/server';
import { verifyBusPassScan } from '@/lib/busPassStore';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const passId = String(body?.passId || '').trim();
  const busId = String(body?.busId || '').trim();
  if (!passId || !busId) {
    return NextResponse.json(
      { valid: false, reason: 'passId and busId are required' },
      { status: 400 }
    );
  }
  const result = verifyBusPassScan({
    passId,
    busId,
    userId: body?.userId ? String(body.userId) : undefined,
    scanTimestamp: body?.scanTimestamp ? String(body.scanTimestamp) : undefined,
  });

  const { statusCode, ...payload } = result;
  return NextResponse.json(payload, { status: statusCode });
}
