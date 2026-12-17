import { NextRequest, NextResponse } from 'next/server';
import { createBusPass, listBusPasses } from '@/lib/busPassStore';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 200, headers: corsHeaders });
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const state = searchParams.get('state') || undefined;
  const durationType = searchParams.get('durationType') || undefined;
  const approvalStatus = searchParams.get('approvalStatus') || undefined;
  const isActive = searchParams.get('isActive') || undefined;
  const passes = listBusPasses({ state, durationType, approvalStatus, isActive });
  return NextResponse.json({ success: true, passes }, { headers: corsHeaders });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body?.name || !body?.state || !body?.durationType || !body?.busType || body?.price === undefined) {
      return NextResponse.json({ success: false, message: 'Missing required pass fields' }, { status: 400, headers: corsHeaders });
    }
    const pass = createBusPass(body);
    return NextResponse.json({ success: true, pass }, { status: 201, headers: corsHeaders });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message || 'Failed to create pass' }, { status: 400, headers: corsHeaders });
  }
}
