import { NextRequest, NextResponse } from 'next/server';
import { recordTrainTelemetry } from '@/lib/trainMasterStore';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ trainNumber: string }> }
) {
  try {
    const { trainNumber } = await context.params;
    const body = await req.json();
    const result = recordTrainTelemetry({
      trainNumber,
      towerKey: body?.towerKey,
      estimatedStationCode: body?.estimatedStationCode,
      stopOrder: typeof body?.stopOrder === 'number' ? body.stopOrder : undefined,
      delayMinutes: typeof body?.delayMinutes === 'number' ? body.delayMinutes : undefined,
    });
    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Telemetry update failed' },
      { status: 500 }
    );
  }
}
