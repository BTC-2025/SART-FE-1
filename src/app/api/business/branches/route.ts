import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

const DATA_DIR = path.join(process.cwd(), '.sart-data');
const BRANCHES_FILE = path.join(DATA_DIR, 'business-branches.json');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function readStore() {
  try {
    if (fs.existsSync(BRANCHES_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(BRANCHES_FILE, 'utf-8'));
      return {
        branches: Array.isArray(parsed.branches) ? parsed.branches : [],
      };
    }
  } catch {}
  return { branches: [] };
}

function writeStore(data: { branches: any[] }) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(BRANCHES_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch {}
}

function generateBranchId(city: string, existing: any[]) {
  const code = String(city || 'LOC')
    .replace(/[^A-Za-z]/g, '')
    .toUpperCase()
    .slice(0, 3)
    .padEnd(3, 'X');
  const seq = String(existing.length + 1).padStart(3, '0');
  return `BR-${code}-${seq}`;
}

export async function OPTIONS() {
  return new Response(null, { status: 200, headers: corsHeaders });
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const businessUserId = String(searchParams.get('businessUserId') || '').trim();
  const parentBusinessId = String(searchParams.get('parentBusinessId') || '').trim();

  const { branches } = readStore();
  const filtered = branches.filter((b) => {
    if (businessUserId && b.businessUserId !== businessUserId) return false;
    if (parentBusinessId && b.parentBusinessId !== parentBusinessId) return false;
    return true;
  });

  // Group by parentBusinessId for Super Admin tenant tree
  const tenantMap: Record<string, any> = {};
  for (const b of filtered) {
    const key = b.parentBusinessId || b.businessUserId || 'DEFAULT';
    if (!tenantMap[key]) {
      tenantMap[key] = {
        parentBusinessId: key,
        businessUserId: b.businessUserId,
        ownerName: b.ownerName,
        accountTier: b.accountTier,
        branches: [],
      };
    }
    tenantMap[key].branches.push(b);
  }

  return NextResponse.json(
    {
      success: true,
      branches: filtered,
      tenants: Object.values(tenantMap),
      summary: {
        totalTenants: Object.keys(tenantMap).length,
        totalBranches: filtered.length,
        activeBranches: filtered.filter((b) => b.status === 'ACTIVE').length,
        pendingBranches: filtered.filter((b) => b.status === 'PENDING_APPROVAL').length,
      },
    },
    { headers: corsHeaders }
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const store = readStore();

    const businessUserId = String(body.businessUserId || '').trim();
    const parentBusinessId = String(body.parentBusinessId || businessUserId || '').trim();
    const branchName = String(body.branchName || body.shopName || '').trim();
    const loc = body.location || {};
    const city = String(loc.city || body.city || '').trim();
    const pincode = String(loc.pincode || body.pincode || '').trim();
    const addressLine1 = String(loc.addressLine1 || body.streetAddress || '').trim();

    if (!businessUserId || !branchName || !city) {
      return NextResponse.json(
        { success: false, message: 'businessUserId, branchName, and city are required.' },
        { status: 400, headers: corsHeaders }
      );
    }

    // Prevent exact duplicate branch at the same address & pincode for the same owner
    const duplicate = store.branches.find(
      (b) =>
        b.businessUserId === businessUserId &&
        b.branchName.toLowerCase() === branchName.toLowerCase() &&
        String(b.location?.pincode || '') === pincode &&
        String(b.location?.addressLine1 || '').toLowerCase() === addressLine1.toLowerCase()
    );
    if (duplicate) {
      return NextResponse.json(
        { success: false, message: 'A branch with this exact name, address, and pincode already exists.' },
        { status: 409, headers: corsHeaders }
      );
    }

    const branchId = generateBranchId(city, store.branches);
    const slug = `${branchName}-${city}-${branchId.slice(-3)}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');

    const newBranch = {
      branchId,
      slug,
      businessUserId,
      parentBusinessId,
      accountTier: String(body.accountTier || 'PRIMARY').toUpperCase(),
      branchName,
      branchImage: String(body.branchImage || body.logoUrl || ''),
      ownerName: String(body.ownerName || '').trim(),
      branchEmail: String(body.branchEmail || '').trim(),
      branchPhone: String(body.branchPhone || '').trim(),
      managerName: String(body.managerName || '').trim(),
      managerPhone: String(body.managerPhone || '').trim(),
      location: {
        addressLine1,
        area: String(loc.area || body.area || '').trim(),
        city,
        state: String(loc.state || body.state || '').trim(),
        pincode,
        lat: Number(loc.lat || body.lat || 0),
        lng: Number(loc.lng || body.lng || 0),
        serviceRadiusKm: Number(loc.serviceRadiusKm || body.serviceRadiusKm || 25),
      },
      taxCompliance: {
        gstin: body.accountTier === 'SECONDARY' ? null : String(body.taxCompliance?.gstin || body.gstin || '').trim() || null,
        pan: String(body.taxCompliance?.pan || body.pan || '').trim() || null,
        isGstExempt: body.accountTier === 'SECONDARY',
      },
      enabledModules: Array.isArray(body.enabledModules) ? body.enabledModules : ['RENTALS', 'CARRIERS'],
      operatingHours: String(body.operatingHours || '09:00 AM - 09:00 PM'),
      usePrimaryPayoutAccount: body.usePrimaryPayoutAccount !== false,
      isDefaultBranch: Boolean(body.isDefaultBranch),
      isIsolatedTenant: true,
      status: String(body.status || 'PENDING_APPROVAL').toUpperCase(),
      createdAt: new Date().toISOString(),
    };

    store.branches.unshift(newBranch);
    writeStore(store);

    return NextResponse.json({ success: true, branch: newBranch }, { status: 201, headers: corsHeaders });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, message: err instanceof Error ? err.message : 'Failed to create branch' },
      { status: 500, headers: corsHeaders }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const branchId = String(body.branchId || '').trim();
    const store = readStore();
    const idx = store.branches.findIndex((b) => b.branchId === branchId);
    if (idx === -1) {
      return NextResponse.json({ success: false, message: 'Branch not found.' }, { status: 404, headers: corsHeaders });
    }
    if (body.status) store.branches[idx].status = String(body.status).toUpperCase();
    if (Array.isArray(body.enabledModules)) store.branches[idx].enabledModules = body.enabledModules;
    store.branches[idx].updatedAt = new Date().toISOString();
    writeStore(store);
    return NextResponse.json({ success: true, branch: store.branches[idx] }, { headers: corsHeaders });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, message: err instanceof Error ? err.message : 'Failed to update branch' },
      { status: 500, headers: corsHeaders }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const branchId = String(searchParams.get('branchId') || '').trim();
  const store = readStore();
  store.branches = store.branches.filter((b) => b.branchId !== branchId);
  writeStore(store);
  return NextResponse.json({ success: true }, { headers: corsHeaders });
}
