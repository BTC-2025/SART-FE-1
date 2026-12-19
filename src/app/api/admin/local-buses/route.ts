import { NextRequest, NextResponse } from 'next/server';
import {
  createLocalBus,
  isStateGovtApiLocked,
  listAllLocalBuses,
  listGovtBusApis,
} from '@/lib/localBusStore';

export async function GET() {
  return NextResponse.json({
    success: true,
    buses: listAllLocalBuses(),
    govtApis: listGovtBusApis(),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const busNumber = String(body?.busNumber || '').trim();
    const operatorName = String(body?.operatorName || '').trim();
    const state = String(body?.state || '').trim();
    const city = String(body?.city || '').trim();
    const routeFrom = String(body?.routeFrom || '').trim();
    const routeTo = String(body?.routeTo || '').trim();

    if (!busNumber || !operatorName || !state || !routeFrom || !routeTo) {
      return NextResponse.json(
        { success: false, message: 'busNumber, operatorName, state, routeFrom, and routeTo are required.' },
        { status: 400 }
      );
    }

    const portalRole = String(body?.portalRole || req.headers.get('x-portal-role') || 'ADMIN').toUpperCase();
    if (portalRole !== 'SUPER_ADMIN' && isStateGovtApiLocked(state)) {
      return NextResponse.json(
        {
          success: false,
          message: `Government API is active for ${state}. Manual Admin vehicle entry is locked.`,
        },
        { status: 403 }
      );
    }

    const stops = Array.isArray(body?.stops)
      ? body.stops.map((s: any) => String(s).trim()).filter(Boolean)
      : String(body?.stops || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

    const timings = Array.isArray(body?.timings)
      ? body.timings.map((t: any) => String(t).trim()).filter(Boolean)
      : String(body?.timings || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);

    const bus = createLocalBus({
      busNumber,
      operatorName,
      state,
      city: city || state,
      isGovernmentBus: body?.sourceType ? body.sourceType === 'government' : body?.isGovernmentBus !== false,
      busClass: body?.busClass === 'AC' ? 'AC' : 'Non-AC',
      routeFrom,
      routeTo,
      stops,
      timings,
      durationMinutes: body?.durationMinutes ? Number(body.durationMinutes) : 60,
      fare: body?.fare ? Number(body.fare) : undefined,
      source: 'admin',
      approvalStatus: body?.approvalStatus || 'approved',
    });

    return NextResponse.json({ success: true, bus }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message || 'Failed to add local bus.' }, { status: 500 });
  }
}
