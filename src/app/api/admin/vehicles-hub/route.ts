import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import {
  getApprovedUsedVehicles,
  getPendingAdminUsedVehicles,
  getPendingSuperAdminUsedVehicles,
} from '@/lib/usedVehicleStore';

export const dynamic = 'force-dynamic';

const DATA_DIR = path.join(process.cwd(), '.sart-data');
const HUB_FILE = path.join(DATA_DIR, 'vehicles-hub.json');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export interface HubVehicle {
  id: string;
  sourceType: 'USER_USED' | 'DEALER_NEW' | 'ADMIN_NEW';
  vehicleType: string;
  brand: string;
  model: string;
  year: number;
  price: number;
  kmDriven?: number;
  ownership?: string;
  location?: string;
  image?: string;
  fuel: string;
  transmission: string;
  launchTag?: string;
  dealerName?: string;
  dealerId?: string;
  addedByRole: 'USER' | 'PRIMARY_BUSINESS' | 'ADMIN' | 'SUPER_ADMIN';
  status: 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';
  createdAt: string;
}

function readHub(): HubVehicle[] {
  try {
    if (fs.existsSync(HUB_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(HUB_FILE, 'utf-8'));
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

function writeHub(items: HubVehicle[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(HUB_FILE, JSON.stringify(items, null, 2), 'utf-8');
  } catch {}
}

export async function OPTIONS() {
  return new Response(null, { status: 200, headers: corsHeaders });
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const viewer = String(searchParams.get('viewer') || 'ADMIN').toUpperCase();
  const dealerId = String(searchParams.get('dealerId') || '').trim();
  const sourceFilter = String(searchParams.get('sourceType') || '').toUpperCase();

  const hubItems = readHub();

  // Business / Primary Dealer view: ONLY dealer-added newly launched vehicles (NEVER ADMIN_NEW)
  if (viewer === 'BUSINESS') {
    let dealerItems = hubItems.filter((v) => v.sourceType === 'DEALER_NEW');
    if (dealerId) {
      dealerItems = dealerItems.filter((v) => !v.dealerId || v.dealerId === dealerId);
    }
    return NextResponse.json(
      { success: true, count: dealerItems.length, data: dealerItems },
      { headers: corsHeaders }
    );
  }

  // Admin / SuperAdmin view: ALL vehicles (User Used + Dealer Newly Launched + Admin New)
  let userUsed: HubVehicle[] = [];
  try {
    const rawUsed = [
      ...getPendingAdminUsedVehicles(),
      ...getPendingSuperAdminUsedVehicles(),
      ...getApprovedUsedVehicles(),
    ];
    userUsed = rawUsed.map((u: any) => ({
      id: u.vehicleId || u.id,
      sourceType: 'USER_USED' as const,
      vehicleType: u.vehicleType || 'Car',
      brand: u.brand || '',
      model: u.model || '',
      year: Number(u.year || 2024),
      price: Number(u.expectedPrice || u.price || 0),
      kmDriven: Number(u.kmDriven || u.kms || 0),
      ownership: u.ownership || '1st Owner',
      location: u.city || u.location || '',
      image: u.image || (Array.isArray(u.images) && u.images[0]) || '',
      fuel: u.fuel || 'Petrol',
      transmission: u.transmission || 'Manual',
      dealerName: u.sellerName || 'User Seller',
      addedByRole: 'USER' as const,
      status:
        u.status === 'APPROVED'
          ? 'APPROVED'
          : u.status === 'REJECTED'
            ? 'REJECTED'
            : 'PENDING_APPROVAL',
      createdAt: u.createdAt || new Date().toISOString(),
    }));
  } catch {}

  const seenIds = new Set(hubItems.map((h) => h.id));
  let all: HubVehicle[] = [...hubItems, ...userUsed.filter((u) => !seenIds.has(u.id))];

  // User portal view: only APPROVED vehicles, deduplicated by brand + model so duplicates never show twice
  if (viewer === 'USER') {
    const seenModelKeys = new Set<string>();
    const deduped = all.filter((v) => {
      if (v.status !== 'APPROVED') return false;
      const key = `${v.brand.trim().toLowerCase()}::${v.model.trim().toLowerCase()}`;
      if (seenModelKeys.has(key)) return false;
      seenModelKeys.add(key);
      return true;
    });
    return NextResponse.json(
      { success: true, count: deduped.length, data: deduped },
      { headers: corsHeaders }
    );
  }

  if (sourceFilter && ['USER_USED', 'DEALER_NEW', 'ADMIN_NEW'].includes(sourceFilter)) {
    all = all.filter((v) => v.sourceType === sourceFilter);
  }

  return NextResponse.json(
    { success: true, count: all.length, data: all },
    { headers: corsHeaders }
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const sourceType = (['USER_USED', 'DEALER_NEW', 'ADMIN_NEW'].includes(body.sourceType)
      ? body.sourceType
      : 'ADMIN_NEW') as HubVehicle['sourceType'];

    const brand = String(body.brand || '').trim();
    const model = String(body.model || '').trim();
    const price = Number(body.price || 0);
    if (!brand || !model) {
      return NextResponse.json(
        { success: false, message: 'Brand and model are required.' },
        { status: 400, headers: corsHeaders }
      );
    }

    const item: HubVehicle = {
      id: `${sourceType === 'DEALER_NEW' ? 'DLR' : sourceType === 'ADMIN_NEW' ? 'ADM' : 'USR'}-${Date.now().toString().slice(-6)}`,
      sourceType,
      vehicleType: String(body.vehicleType || 'Car'),
      brand,
      model,
      year: Number(body.year || new Date().getFullYear()),
      price,
      kmDriven: Number(body.kmDriven || 0),
      ownership: String(body.ownership || (sourceType === 'USER_USED' ? '1st Owner' : 'Brand New')),
      location: String(body.location || ''),
      image: String(body.image || ''),
      fuel: String(body.fuel || 'Petrol'),
      transmission: String(body.transmission || 'Automatic'),
      launchTag: String(body.launchTag || (sourceType === 'DEALER_NEW' ? 'Newly Launched' : 'New Launch')),
      dealerName: String(body.dealerName || (sourceType === 'ADMIN_NEW' ? 'SART Admin' : 'Primary Business Dealer')),
      dealerId: body.dealerId ? String(body.dealerId) : undefined,
      addedByRole:
        sourceType === 'DEALER_NEW'
          ? 'PRIMARY_BUSINESS'
          : sourceType === 'USER_USED'
            ? 'USER'
            : 'ADMIN',
      status: sourceType === 'ADMIN_NEW' ? 'APPROVED' : 'PENDING_APPROVAL',
      createdAt: new Date().toISOString(),
    };

    const items = readHub();
    items.unshift(item);
    writeHub(items);

    return NextResponse.json({ success: true, data: item }, { status: 201, headers: corsHeaders });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, message: err instanceof Error ? err.message : 'Failed to add vehicle' },
      { status: 500, headers: corsHeaders }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const id = String(body.id || '').trim();
    const status = String(body.status || '').toUpperCase() as HubVehicle['status'];
    if (!id || !['PENDING_APPROVAL', 'APPROVED', 'REJECTED'].includes(status)) {
      return NextResponse.json(
        { success: false, message: 'Valid id and status are required.' },
        { status: 400, headers: corsHeaders }
      );
    }

    const items = readHub();
    const target = items.find((v) => v.id === id);
    if (!target) {
      return NextResponse.json(
        { success: false, message: 'Vehicle not found.' },
        { status: 404, headers: corsHeaders }
      );
    }
    target.status = status;
    writeHub(items);

    return NextResponse.json({ success: true, data: target }, { headers: corsHeaders });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, message: err instanceof Error ? err.message : 'Update failed' },
      { status: 500, headers: corsHeaders }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = String(searchParams.get('id') || '').trim();
  if (!id) {
    return NextResponse.json({ success: false, message: 'id is required.' }, { status: 400, headers: corsHeaders });
  }
  const items = readHub();
  const next = items.filter((v) => v.id !== id);
  writeHub(next);
  return NextResponse.json({ success: true }, { headers: corsHeaders });
}
