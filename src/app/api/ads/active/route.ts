import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

const DATA_DIR = path.join(process.cwd(), '.sart-data');
const ADS_FILE = path.join(DATA_DIR, 'ads-media.json');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function readStore() {
  try {
    if (fs.existsSync(ADS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(ADS_FILE, 'utf-8'));
      return {
        ads: Array.isArray(parsed.ads) ? parsed.ads : [],
        brandLogos: Array.isArray(parsed.brandLogos) ? parsed.brandLogos : [],
        subscriptions: Array.isArray(parsed.subscriptions) ? parsed.subscriptions : [],
      };
    }
  } catch {}
  return { ads: [], brandLogos: [], subscriptions: [] };
}

function writeStore(data: { ads: any[]; brandLogos: any[]; subscriptions: any[] }) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(ADS_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch {}
}

export async function OPTIONS() {
  return new Response(null, { status: 200, headers: corsHeaders });
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const portal = String(searchParams.get('portal') || '').toUpperCase();
  const slot = String(searchParams.get('slot') || '').toUpperCase();
  const store = readStore();

  let ads = store.ads;
  if (portal) {
    ads = ads.filter((a) => a.active !== false && (a.targetAudience === 'BOTH' || a.targetAudience === portal));
  }
  if (slot) {
    ads = ads.filter((a) => !a.slot || a.slot === slot);
  }

  return NextResponse.json(
    {
      success: true,
      ads,
      brandLogos: store.brandLogos,
      subscriptions: store.subscriptions,
    },
    { headers: corsHeaders }
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const kind = String(body.kind || 'AD').toUpperCase();
    const store = readStore();
    const now = new Date().toISOString();

    if (kind === 'BRAND_LOGO' || kind === 'LOGO') {
      const url = String(body.logoUrl || body.imageUrl || '').trim();
      const logo = {
        id: `LOGO-${Date.now().toString().slice(-6)}`,
        name: String(body.name || '').trim(),
        logoUrl: url,
        imageUrl: url,
        tier: String(body.tier || 'OEM').toUpperCase(),
        portal: String(body.portal || 'BOTH').toUpperCase(),
        active: true,
        createdAt: now,
      };
      if (!logo.name || !logo.logoUrl) {
        return NextResponse.json({ success: false, message: 'Brand name and logo image are required.' }, { status: 400, headers: corsHeaders });
      }
      store.brandLogos.unshift(logo);
      writeStore(store);
      return NextResponse.json({ success: true, data: logo }, { status: 201, headers: corsHeaders });
    }

    if (kind === 'SUBSCRIPTION') {
      const plan = {
        id: `SUB-${Date.now().toString().slice(-6)}`,
        name: String(body.name || '').trim(),
        audience: String(body.audience || body.tierType || 'USER').toUpperCase(),
        price: Number(body.price || 0),
        billingCycle: String(body.billingCycle || 'MONTHLY').toUpperCase(),
        perks: Array.isArray(body.perks) ? body.perks : String(body.perks || '').split(',').map((s) => s.trim()).filter(Boolean),
        active: true,
        createdAt: now,
      };
      if (!plan.name) {
        return NextResponse.json({ success: false, message: 'Plan name is required.' }, { status: 400, headers: corsHeaders });
      }
      store.subscriptions.unshift(plan);
      writeStore(store);
      return NextResponse.json({ success: true, data: plan }, { status: 201, headers: corsHeaders });
    }

    const ad = {
      id: `AD-${Date.now().toString().slice(-6)}`,
      title: String(body.title || '').trim(),
      mediaType: String(body.mediaType || 'IMAGE').toUpperCase(),
      mediaUrl: String(body.mediaUrl || '').trim(),
      targetAudience: String(body.targetAudience || 'BOTH').toUpperCase(),
      slot: String(body.slot || 'HOME_HERO').toUpperCase(),
      city: String(body.city || 'ALL'),
      impressions: 0,
      clicks: 0,
      active: true,
      createdAt: now,
    };
    if (!ad.title) {
      return NextResponse.json({ success: false, message: 'Ad title is required.' }, { status: 400, headers: corsHeaders });
    }
    store.ads.unshift(ad);
    writeStore(store);
    return NextResponse.json({ success: true, data: ad }, { status: 201, headers: corsHeaders });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, message: err instanceof Error ? err.message : 'Failed to save item' },
      { status: 500, headers: corsHeaders }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const id = String(body.id || '').trim();
    const store = readStore();
    const idx = store.brandLogos.findIndex((b) => b.id === id);
    if (idx === -1) {
      return NextResponse.json({ success: false, message: 'Brand logo not found.' }, { status: 404, headers: corsHeaders });
    }
    const existing = store.brandLogos[idx];
    const nextUrl = String(body.logoUrl || body.imageUrl || existing.logoUrl || '').trim();
    store.brandLogos[idx] = {
      ...existing,
      name: String(body.name || existing.name).trim(),
      logoUrl: nextUrl,
      imageUrl: nextUrl,
      tier: String(body.tier || existing.tier || 'OEM').toUpperCase(),
      updatedAt: new Date().toISOString(),
    };
    writeStore(store);
    return NextResponse.json({ success: true, data: store.brandLogos[idx] }, { headers: corsHeaders });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, message: err instanceof Error ? err.message : 'Failed to update logo' },
      { status: 500, headers: corsHeaders }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = String(searchParams.get('id') || '').trim();
  const store = readStore();
  store.ads = store.ads.filter((a) => a.id !== id);
  store.brandLogos = store.brandLogos.filter((b) => b.id !== id);
  store.subscriptions = store.subscriptions.filter((s) => s.id !== id);
  writeStore(store);
  return NextResponse.json({ success: true }, { headers: corsHeaders });
}
