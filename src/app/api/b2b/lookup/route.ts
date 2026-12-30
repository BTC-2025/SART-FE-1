import { NextRequest, NextResponse } from 'next/server';
import '../../../../server/env.mjs';
import { connectDatabase } from '../../../../server/db';
import BusinessUser from '../../../../server/backend/models/businessUser';

export const dynamic = 'force-dynamic';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function GET(req: NextRequest) {
  try {
    const q = String(req.nextUrl.searchParams.get('q') || '').trim();
    const excludeEmail = String(req.nextUrl.searchParams.get('excludeEmail') || '').trim().toLowerCase();

    await connectDatabase();

    const filter: any = { approvalStatus: 'approved' };
    if (excludeEmail) {
      filter.email = { $ne: excludeEmail };
    }
    if (q) {
      const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { email: regex },
        { gstin: regex },
        { phone: regex },
        { fullName: regex },
        { panNumber: regex },
      ];
    }

    const users = await BusinessUser.find(filter)
      .select('_id fullName email phone accountType panNumber gstin approvalStatus')
      .sort({ createdAt: -1 })
      .limit(15)
      .lean();

    const businesses = (users || []).map((u: any) => ({
      id: String(u._id),
      _id: String(u._id),
      accountType: String(u.accountType || 'primary').toUpperCase() === 'SECONDARY' ? 'SECONDARY' : 'PRIMARY',
      businessName: u.fullName || '',
      ownerName: u.fullName || '',
      email: String(u.email || '').toLowerCase(),
      mobile: u.phone || '',
      pan: String(u.panNumber || '').toUpperCase(),
      gstin: u.gstin ? String(u.gstin).toUpperCase() : '',
      approvalStatus: u.approvalStatus || 'approved',
    }));

    return NextResponse.json({ success: true, businesses }, { headers: corsHeaders });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, businesses: [], message: err?.message || 'Lookup failed' },
      { status: 500, headers: corsHeaders }
    );
  }
}
