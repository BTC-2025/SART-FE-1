import { NextRequest, NextResponse } from 'next/server';
import { toggleGovtBusApi } from '@/lib/localBusStore';

export async function PUT(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const api = toggleGovtBusApi(decodeURIComponent(id));
  if (!api) {
    return NextResponse.json({ success: false, message: 'Government Bus API config not found.' }, { status: 404 });
  }
  return NextResponse.json({ success: true, api });
}
