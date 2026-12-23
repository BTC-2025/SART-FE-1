import { NextRequest, NextResponse } from 'next/server';
import { getStationLiveBoard } from '@/lib/trainMasterStore';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ stationCode: string }> }
) {
  const { stationCode } = await context.params;
  const board = getStationLiveBoard(stationCode);
  return NextResponse.json({
    success: true,
    ...board,
  });
}
