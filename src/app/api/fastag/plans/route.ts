import { NextRequest, NextResponse } from 'next/server';
import {
  deleteFastTagPlan,
  FASTAG_CLASSES,
  getFastTagDataSource,
  listFastTagPlans,
  setFastTagDataSource,
  upsertFastTagPlan,
} from '@/lib/fastagStore';

export async function GET() {
  return NextResponse.json({
    success: true,
    dataSource: getFastTagDataSource(),
    classes: FASTAG_CLASSES,
    plans: listFastTagPlans(),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const portalRole = String(body?.portalRole || req.headers.get('x-portal-role') || 'ADMIN').toUpperCase();
    const dataSource = getFastTagDataSource();

    if (dataSource === 'GOV_API' && portalRole !== 'SUPER_ADMIN') {
      return NextResponse.json(
        {
          success: false,
          message: 'Government FASTag API is active. Admin price/plan editing is locked (read-only).',
        },
        { status: 403 }
      );
    }

    const plan = upsertFastTagPlan(body);
    return NextResponse.json({ success: true, plan }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message || 'Failed to save FASTag plan.' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  return POST(req);
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const portalRole = String(body?.portalRole || req.headers.get('x-portal-role') || '').toUpperCase();
    if (portalRole !== 'SUPER_ADMIN') {
      return NextResponse.json({ success: false, message: 'Only Super Admin can toggle Government API mode.' }, { status: 403 });
    }
    const next = setFastTagDataSource(body?.dataSource === 'GOV_API' ? 'GOV_API' : 'MANUAL');
    return NextResponse.json({ success: true, dataSource: next });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message || 'Failed to toggle mode.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const portalRole = String(req.headers.get('x-portal-role') || req.nextUrl.searchParams.get('portalRole') || 'ADMIN').toUpperCase();
  if (getFastTagDataSource() === 'GOV_API' && portalRole !== 'SUPER_ADMIN') {
    return NextResponse.json(
      { success: false, message: 'Government FASTag API is active. Admin delete is locked.' },
      { status: 403 }
    );
  }
  const id = req.nextUrl.searchParams.get('id') || '';
  if (!id) return NextResponse.json({ success: false, message: 'id required' }, { status: 400 });
  const ok = deleteFastTagPlan(id);
  return NextResponse.json({ success: ok });
}
