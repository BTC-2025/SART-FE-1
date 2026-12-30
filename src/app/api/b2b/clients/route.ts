import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-admin-role',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

const DATA_DIR = path.join(process.cwd(), '.sart-data');
const B2B_FILE = path.join(DATA_DIR, 'b2b-clients.json');

function readClients(): any[] {
  try {
    if (fs.existsSync(B2B_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(B2B_FILE, 'utf-8'));
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {}
  return [];
}

function writeClients(clients: any[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(B2B_FILE, JSON.stringify(clients, null, 2), 'utf-8');
  } catch {}
}

function maskValue(val: string | null | undefined, visibleEnd = 2, prefixLen = 0): string {
  const s = String(val || '').trim();
  if (!s) return '—';
  if (s.length <= visibleEnd + prefixLen) return s;
  const prefix = prefixLen > 0 ? s.slice(0, prefixLen) : '';
  const tail = s.slice(-visibleEnd);
  return `${prefix}${'*'.repeat(Math.max(4, s.length - prefixLen - visibleEnd))}${tail}`;
}

export async function GET(req: NextRequest) {
  const search = String(req.nextUrl.searchParams.get('search') || '').trim().toLowerCase();
  const callerRole = String(req.headers.get('x-admin-role') || '').toUpperCase();
  const isSuperAdmin = callerRole === 'SUPER_ADMIN';

  let list = readClients();
  if (search) {
    list = list.filter((c) =>
      `${c.accountType} ${c.businessName} ${c.ownerName} ${c.mobile} ${c.email} ${c.pan} ${c.gstin || ''} ${c.status}`
        .toLowerCase()
        .includes(search)
    );
  }

  const output = isSuperAdmin
    ? list
    : list.map((c) => ({
        ...c,
        mobile: maskValue(c.mobile, 2, 2),
        pan: maskValue(c.pan, 1, 5),
        gstin: c.gstin ? maskValue(c.gstin, 2, 7) : null,
      }));

  return NextResponse.json({ success: true, clients: output }, { headers: corsHeaders });
}

export async function POST(req: NextRequest) {
  try {
    const b = await req.json();
    const businessName = String(b.businessName || b.ownerName || '').trim();
    const ownerName = String(b.ownerName || b.fullName || businessName).trim();
    const mobile = String(b.mobile || b.phone || '').trim();
    const email = String(b.email || '').trim().toLowerCase();
    const pan = String(b.pan || b.panNumber || '').trim().toUpperCase();
    const gstin = b.gstin ? String(b.gstin).trim().toUpperCase() : null;
    const accountType = String(b.accountType || 'PRIMARY').toUpperCase() === 'SECONDARY' ? 'SECONDARY' : 'PRIMARY';

    if (!businessName || !email) {
      return NextResponse.json({ success: false, message: 'Business name and email are required.' }, { status: 400 });
    }

    const clients = readClients();
    const existingIdx = clients.findIndex(
      (c) => (email && c.email === email) || (pan && c.pan === pan) || (mobile && c.mobile === mobile)
    );
    if (existingIdx >= 0) {
      return NextResponse.json({ success: true, client: clients[existingIdx] });
    }

    const now = new Date().toISOString();
    const newId = String(b.id || b._id || `B2B-${Date.now().toString().slice(-6)}`);
    const discount = Number(b.discountPercent || 0);
    const newClient = {
      id: newId,
      _id: newId,
      accountType,
      businessName,
      ownerName,
      mobile,
      email,
      pan,
      gstin,
      city: String(b.city || ''),
      status: ['PENDING', 'APPROVED', 'SUSPENDED', 'REJECTED'].includes(String(b.status || '').toUpperCase())
        ? String(b.status).toUpperCase()
        : 'PENDING',
      creditLimit: Number(b.creditLimit || 0),
      creditUsed: Number(b.creditUsed || 0),
      billingCycle: ['PREPAID', 'NET-15', 'NET-30'].includes(String(b.billingCycle || '').toUpperCase())
        ? String(b.billingCycle).toUpperCase()
        : 'PREPAID',
      rateCardName: String(b.rateCardName || (discount > 0 ? `Custom -${discount}%` : 'Standard')),
      discountPercent: discount,
      providerBusinessId: b.providerBusinessId ? String(b.providerBusinessId) : undefined,
      providerBusinessName: b.providerBusinessName ? String(b.providerBusinessName) : undefined,
      providerEmail: b.providerEmail ? String(b.providerEmail).toLowerCase() : undefined,
      clientBusinessId: b.clientBusinessId ? String(b.clientBusinessId) : undefined,
      paymentHistory: [],
      createdAt: now,
      updatedAt: now,
    };

    clients.unshift(newClient);
    writeClients(clients);
    return NextResponse.json({ success: true, client: newClient }, { status: 201, headers: corsHeaders });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message || 'Failed' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const b = await req.json();
    const id = String(b.id || '');
    const action = String(b.action || '').toUpperCase();
    const clients = readClients();
    const client = clients.find((c) => c.id === id || c._id === id);
    if (!client) return NextResponse.json({ success: false, message: 'Client not found' }, { status: 404 });

    if (action === 'STATUS' && b.status) {
      client.status = String(b.status).toUpperCase();
    } else if (action === 'TERMS') {
      if (b.creditLimit !== undefined) client.creditLimit = Number(b.creditLimit) || 0;
      if (b.creditUsed !== undefined) client.creditUsed = Number(b.creditUsed) || 0;
      if (b.billingCycle) client.billingCycle = String(b.billingCycle).toUpperCase();
      if (b.discountPercent !== undefined) {
        client.discountPercent = Number(b.discountPercent) || 0;
        client.rateCardName = client.discountPercent > 0 ? `Custom -${client.discountPercent}%` : 'Standard';
      }
    } else if (action === 'MANUAL_PAYMENT') {
      const amt = Number(b.amount ?? client.creditUsed) || 0;
      client.creditUsed = Math.max(0, Number(client.creditUsed || 0) - amt);
      client.paymentHistory = [
        { utrNumber: String(b.utrNumber || ''), amount: amt, recordedAt: new Date().toISOString() },
        ...(client.paymentHistory || []),
      ];
    }

    client.updatedAt = new Date().toISOString();
    writeClients(clients);
    return NextResponse.json({ success: true, client });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message || 'Failed' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id') || '';
  if (!id) return NextResponse.json({ success: false, message: 'id required' }, { status: 400, headers: corsHeaders });
  const next = readClients().filter((c) => c.id !== id && c._id !== id);
  writeClients(next);
  return NextResponse.json({ success: true }, { headers: corsHeaders });
}
