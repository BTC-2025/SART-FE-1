import { NextRequest, NextResponse } from 'next/server';
import { listGovtBusApis, upsertGovtBusApi } from '@/lib/localBusStore';

export async function GET() {
  return NextResponse.json({ success: true, apis: listGovtBusApis() });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const state = String(body?.state || '').trim();
    const operatorName = String(body?.operatorName || '').trim();
    const apiBaseUrl = String(body?.apiBaseUrl || '').trim();
    if (!state || !operatorName || !apiBaseUrl) {
      return NextResponse.json(
        { success: false, message: 'state, operatorName, and apiBaseUrl are required.' },
        { status: 400 }
      );
    }
    const api = upsertGovtBusApi({
      id: body?.id,
      state,
      operatorName,
      apiBaseUrl,
      apiKey: body?.apiKey,
      syncInterval: body?.syncInterval,
      isActive: body?.isActive !== false,
    });
    return NextResponse.json({ success: true, api }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message || 'Failed to save Govt Bus API.' }, { status: 500 });
  }
}
