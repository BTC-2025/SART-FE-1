import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

const DATA_DIR = path.join(process.cwd(), '.sart-data');
const PIPELINE_FILE = path.join(DATA_DIR, 'sales-pipeline.json');

function readStore() {
  try {
    if (fs.existsSync(PIPELINE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PIPELINE_FILE, 'utf-8'));
      return {
        records: Array.isArray(parsed.records) ? parsed.records : [],
      };
    }
  } catch {}
  return { records: [] };
}

function writeStore(data: { records: any[] }) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(PIPELINE_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch {}
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const status = String(searchParams.get('status') || 'ALL').toUpperCase();
  const serviceType = String(searchParams.get('serviceType') || 'ALL').toUpperCase();
  const delayedOnly = searchParams.get('delayedOnly') === 'true';
  const search = String(searchParams.get('search') || '').trim().toLowerCase();

  const { records } = readStore();
  const todayStr = new Date().toISOString().slice(0, 10);

  const deliveredList = records.filter((r) => r.orderStatus === 'DELIVERED');
  const onTimeCount = deliveredList.filter((r) => {
    if (!r.timestamps?.estimatedDeliveryAt || !r.timestamps?.actualDeliveryAt) return true;
    return new Date(r.timestamps.actualDeliveryAt).getTime() <= new Date(r.timestamps.estimatedDeliveryAt).getTime();
  }).length;

  const summary = {
    totalPipelineDeals: records.length,
    pipelineValueINR: records.reduce((sum, r) => sum + Number(r.dealInfo?.quoteValueINR || 0), 0),
    ordersShippedToday: records.filter((r) => String(r.timestamps?.shippedAt || '').startsWith(todayStr)).length,
    inTransitCount: records.filter((r) => ['SHIPPED', 'IN_TRANSIT', 'NEAR_DELIVERY', 'UNLOADING'].includes(r.orderStatus)).length,
    deliveredToday: deliveredList.filter((r) => String(r.timestamps?.actualDeliveryAt || '').startsWith(todayStr)).length,
    delayedAlerts: records.filter((r) => r.shipmentTracking?.isDelayed).length,
    onTimeDeliveryRatePercent: deliveredList.length > 0 ? Math.round((onTimeCount / deliveredList.length) * 1000) / 10 : 100,
  };

  const filtered = records.filter((r) => {
    if (status !== 'ALL' && String(r.orderStatus || '').toUpperCase() !== status) return false;
    if (serviceType !== 'ALL' && String(r.serviceType || '').toUpperCase() !== serviceType) return false;
    if (delayedOnly && !r.shipmentTracking?.isDelayed) return false;
    if (search) {
      const hay = `${r.recordId} ${r.dealInfo?.dealTitle || ''} ${r.dealInfo?.businessName || ''} ${r.dealInfo?.customerName || ''} ${r.shipmentTracking?.vehicleNumber || ''}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  return NextResponse.json({ success: true, summary, records: filtered });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = String(body.action || 'CREATE_DEAL').toUpperCase();
    const store = readStore();
    const now = new Date().toISOString();

    if (action === 'CREATE_DEAL') {
      const recordId =
        body.serviceType === 'VEHICLE_BUY'
          ? `ORD${new Date().toISOString().slice(2, 10).replace(/-/g, '')}${Math.floor(10000 + Math.random() * 90000)}`
          : `CRN${Math.floor(100000000 + Math.random() * 900000000)}`;

      const record = {
        recordId,
        serviceType: String(body.serviceType || 'CARRIER').toUpperCase(),
        pipelineStage: String(body.pipelineStage || 'QUOTED').toUpperCase(),
        orderStatus: String(body.orderStatus || 'PENDING').toUpperCase(),
        dealInfo: {
          dealTitle: String(body.dealTitle || '').trim(),
          businessName: String(body.businessName || '').trim(),
          businessTier: String(body.businessTier || 'PRIMARY').toUpperCase(),
          customerName: String(body.customerName || '').trim(),
          customerPhoneMasked: String(body.customerPhone || '91 xxxx xxxx 00'),
          assignedSalesAdmin: String(body.assignedSalesAdmin || 'Super Admin'),
          quoteValueINR: Number(body.quoteValueINR || 0),
          paymentMode: String(body.paymentMode || 'MANUAL_INVOICE').toUpperCase(),
          paymentStatus: String(body.paymentStatus || 'PENDING').toUpperCase(),
        },
        shipmentTracking: {
          originLocation: {
            hubName: String(body.originHub || 'Hyderabad Hub'),
            address: String(body.originHub || ''),
            lat: Number(body.originLat || 17.2403),
            lng: Number(body.originLng || 78.4294),
          },
          currentLocation: {
            hubName: String(body.originHub || 'Hyderabad Hub'),
            city: String(body.originHub || 'Hyderabad'),
            lat: Number(body.originLat || 17.2403),
            lng: Number(body.originLng || 78.4294),
            lastPingAt: now,
          },
          destinationLocation: {
            hubName: String(body.destinationHub || 'Bengaluru Hub'),
            address: String(body.destinationHub || ''),
            lat: Number(body.destLat || 12.8456),
            lng: Number(body.destLng || 77.6603),
          },
          distanceTotalKm: Number(body.distanceTotalKm || 100),
          distanceRemainingKm: Number(body.distanceTotalKm || 100),
          vehicleNumber: String(body.vehicleNumber || 'TS09UC0001').toUpperCase(),
          vehicleType: String(body.vehicleType || 'Commercial Carrier'),
          captainName: String(body.captainName || 'Assigned Captain'),
          captainPhoneMasked: '91 xxxx xxxx 88',
          isDelayed: false,
          delayReason: null,
        },
        timestamps: {
          orderPlacedAt: now,
          preShippedAt: null,
          loadingStartedAt: null,
          shippedAt: null,
          estimatedDeliveryAt: body.estimatedDeliveryAt || new Date(Date.now() + 24 * 3600000).toISOString(),
          actualDeliveryAt: null,
        },
        timelineLogs: [
          {
            status: 'PENDING',
            location: String(body.originHub || 'Origin Hub'),
            time: now,
            note: 'Deal created in Sales Pipeline',
          },
        ],
        deliveryVerification: {
          otpRequired: true,
          otpVerified: false,
          receiverName: String(body.customerName || ''),
          podPhotoUrl: null,
        },
      };

      if (!record.dealInfo.dealTitle) {
        return NextResponse.json({ success: false, message: 'Deal Title is required.' }, { status: 400 });
      }
      store.records.unshift(record);
      writeStore(store);
      return NextResponse.json({ success: true, record }, { status: 201 });
    }

    if (action === 'LOCATION_PING') {
      const idx = store.records.findIndex((r) => r.recordId === body.recordId);
      if (idx === -1) return NextResponse.json({ success: false, message: 'Record not found.' }, { status: 404 });
      store.records[idx].shipmentTracking.currentLocation = {
        hubName: String(body.hubName || store.records[idx].shipmentTracking.currentLocation.hubName),
        city: String(body.city || store.records[idx].shipmentTracking.currentLocation.city),
        lat: Number(body.lat ?? store.records[idx].shipmentTracking.currentLocation.lat),
        lng: Number(body.lng ?? store.records[idx].shipmentTracking.currentLocation.lng),
        lastPingAt: now,
      };
      if (body.distanceRemainingKm !== undefined) {
        store.records[idx].shipmentTracking.distanceRemainingKm = Number(body.distanceRemainingKm);
      }
      store.records[idx].timelineLogs.push({
        status: store.records[idx].orderStatus,
        location: store.records[idx].shipmentTracking.currentLocation.hubName,
        time: now,
        note: body.note || 'GPS checkpoint ping',
      });
      writeStore(store);
      return NextResponse.json({ success: true, record: store.records[idx] });
    }

    if (action === 'VERIFY_DELIVERY') {
      const idx = store.records.findIndex((r) => r.recordId === body.recordId);
      if (idx === -1) return NextResponse.json({ success: false, message: 'Record not found.' }, { status: 404 });
      store.records[idx].orderStatus = 'DELIVERED';
      store.records[idx].pipelineStage = 'DELIVERED';
      store.records[idx].shipmentTracking.distanceRemainingKm = 0;
      store.records[idx].timestamps.actualDeliveryAt = now;
      store.records[idx].deliveryVerification = {
        otpRequired: true,
        otpVerified: true,
        receiverName: body.receiverName || store.records[idx].dealInfo.customerName,
        podPhotoUrl: body.podPhotoUrl || null,
      };
      store.records[idx].timelineLogs.push({
        status: 'DELIVERED',
        location: store.records[idx].shipmentTracking.destinationLocation.hubName,
        time: now,
        note: `OTP verified (${body.otp || 'POD'})`,
      });
      writeStore(store);
      return NextResponse.json({ success: true, record: store.records[idx] });
    }

    return NextResponse.json({ success: false, message: 'Unsupported action.' }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, message: err instanceof Error ? err.message : 'Request failed' },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const recordId = String(body.recordId || '').trim();
    const nextStatus = String(body.status || '').toUpperCase();
    const store = readStore();
    const idx = store.records.findIndex((r) => r.recordId === recordId);
    if (idx === -1) return NextResponse.json({ success: false, message: 'Record not found.' }, { status: 404 });

    const now = body.timestamp || new Date().toISOString();
    const rec = store.records[idx];
    rec.orderStatus = nextStatus;
    if (nextStatus === 'DELIVERED') rec.pipelineStage = 'DELIVERED';
    else if (['SHIPPED', 'IN_TRANSIT', 'NEAR_DELIVERY', 'UNLOADING'].includes(nextStatus)) rec.pipelineStage = nextStatus;
    else rec.pipelineStage = 'FULFILLING';

    if (nextStatus === 'PRE_SHIPPED') rec.timestamps.preShippedAt = now;
    if (nextStatus === 'LOADING') rec.timestamps.loadingStartedAt = now;
    if (nextStatus === 'SHIPPED') rec.timestamps.shippedAt = now;
    if (nextStatus === 'DELIVERED') {
      rec.timestamps.actualDeliveryAt = now;
      rec.shipmentTracking.distanceRemainingKm = 0;
    }

    if (body.location?.hubName) {
      rec.shipmentTracking.currentLocation = {
        hubName: body.location.hubName,
        city: body.location.city || body.location.hubName,
        lat: Number(body.location.lat ?? rec.shipmentTracking.currentLocation.lat),
        lng: Number(body.location.lng ?? rec.shipmentTracking.currentLocation.lng),
        lastPingAt: now,
      };
    }

    rec.timelineLogs.push({
      status: nextStatus,
      location: body.location?.hubName || rec.shipmentTracking.currentLocation.hubName,
      time: now,
      note: body.note || `Updated to ${nextStatus}`,
    });

    writeStore(store);
    return NextResponse.json({ success: true, record: rec });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, message: err instanceof Error ? err.message : 'Update failed' },
      { status: 500 }
    );
  }
}
