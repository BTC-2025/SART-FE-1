import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

const DATA_DIR = path.join(process.cwd(), '.sart-data');
const B2B_FILE = path.join(DATA_DIR, 'b2b-passes.json');

function readStore() {
  try {
    if (fs.existsSync(B2B_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(B2B_FILE, 'utf-8'));
      return {
        batches: Array.isArray(parsed.batches) ? parsed.batches : [],
        rules: Array.isArray(parsed.rules) ? parsed.rules : [],
      };
    }
  } catch {}
  return { batches: [], rules: [] };
}

function writeStore(data: { batches: any[]; rules: any[] }) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(B2B_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch {}
}

function yymmdd() {
  const d = new Date();
  return `${String(d.getFullYear()).slice(-2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const status = String(searchParams.get('status') || 'ALL').toUpperCase();
  const passType = String(searchParams.get('passType') || 'ALL').toUpperCase();
  const search = String(searchParams.get('search') || '').trim().toLowerCase();

  const store = readStore();
  const allBatches = store.batches;

  const uniqueCompanies = new Set(allBatches.map((b) => String(b.companyName || '').toLowerCase()).filter(Boolean));
  const summary = {
    totalCorporateAccounts: uniqueCompanies.size,
    activeBulkOrders: allBatches.filter((b) => b.status === 'ACTIVE').length,
    totalPassesIssued: allBatches.reduce((sum, b) => sum + Number(b.employeeCount || 0), 0),
    totalActivePasses: allBatches
      .filter((b) => b.status === 'ACTIVE')
      .reduce((sum, b) => sum + Number(b.employeeCount || 0), 0),
    totalRevenueINR: allBatches
      .filter((b) => b.paymentStatus === 'PAID' || b.status === 'ACTIVE')
      .reduce((sum, b) => sum + Number(b.totalAmountINR || 0), 0),
    pendingApprovals: allBatches.filter((b) => b.status === 'PENDING_APPROVAL').length,
  };

  const bulkOrders = allBatches.filter((b) => {
    if (status !== 'ALL' && String(b.status).toUpperCase() !== status) return false;
    if (passType !== 'ALL' && String(b.passType).toUpperCase() !== passType) return false;
    if (search) {
      const hay = `${b.batchId} ${b.companyName} ${b.gstNumber || ''} ${b.vehicleScope}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  return NextResponse.json({ success: true, summary, bulkOrders, rules: store.rules });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = String(body.action || 'CREATE_BATCH').toUpperCase();
    const store = readStore();

    if (action === 'CREATE_BATCH') {
      const employeeCount = Math.max(1, Number(body.employeeCount || 1));
      const unitPriceINR = Math.max(0, Number(body.unitPriceINR || 0));
      const discountPercent = Math.min(90, Math.max(0, Number(body.discountPercent || 0)));
      const gross = employeeCount * unitPriceINR;
      const totalAmountINR = Math.round(gross * (1 - discountPercent / 100));

      const batch = {
        batchId: `B2B-${yymmdd()}-${Math.floor(1000 + Math.random() * 9000)}`,
        companyName: String(body.companyName || '').trim(),
        businessTier: String(body.businessTier || 'PRIMARY').toUpperCase(),
        gstNumber: body.businessTier === 'PRIMARY' ? String(body.gstNumber || '').trim() || null : null,
        passType: String(body.passType || 'METRO_PASS').toUpperCase(),
        vehicleScope: String(body.vehicleScope || 'HYD_METRO').toUpperCase(),
        cycle: String(body.cycle || 'MONTHLY').toUpperCase(),
        employeeCount,
        unitPriceINR,
        discountPercent,
        totalAmountINR,
        billingMode: String(body.billingMode || 'MANUAL_INVOICE').toUpperCase(),
        paymentStatus: 'PENDING_VERIFICATION',
        utrNumber: null,
        status: 'PENDING_APPROVAL',
        validFrom: body.validFrom || new Date().toISOString(),
        validTill: body.validTill || new Date(Date.now() + 30 * 86400000).toISOString(),
        employees: [],
        approvedBy: null,
        createdAt: new Date().toISOString(),
      };

      if (!batch.companyName) {
        return NextResponse.json({ success: false, message: 'Company Name is required.' }, { status: 400 });
      }

      store.batches.unshift(batch);
      writeStore(store);
      return NextResponse.json({ success: true, batch }, { status: 201 });
    }

    if (action === 'ASSIGN_EMPLOYEES') {
      const batchId = String(body.batchId || '').trim();
      const employees = Array.isArray(body.employees) ? body.employees : [];
      const idx = store.batches.findIndex((b) => b.batchId === batchId);
      if (idx === -1) {
        return NextResponse.json({ success: false, message: 'Batch not found.' }, { status: 404 });
      }
      const assigned = employees.map((emp: any) => ({
        passId: `PSS-${yymmdd()}-${Math.floor(10000 + Math.random() * 90000)}`,
        empCode: String(emp.empCode || '').trim(),
        name: String(emp.name || '').trim(),
        phone: String(emp.phone || '').trim(),
        email: String(emp.email || '').trim(),
        status: store.batches[idx].status === 'ACTIVE' ? 'ACTIVE' : 'PENDING',
      }));
      store.batches[idx].employees = [...(store.batches[idx].employees || []), ...assigned];
      writeStore(store);
      return NextResponse.json({
        success: true,
        batchId,
        assignedCount: assigned.length,
        samplePass: assigned[0] || null,
      }, { status: 201 });
    }

    if (action === 'SAVE_RULES') {
      const rule = {
        id: `RULE-${Date.now().toString().slice(-6)}`,
        passType: String(body.passType || 'RIDE_PASS').toUpperCase(),
        vehicleScope: String(body.vehicleScope || 'BIKE').toUpperCase(),
        cycle: String(body.cycle || 'MONTHLY').toUpperCase(),
        basePriceINR: Number(body.basePriceINR || 200),
        corporateTiers: Array.isArray(body.corporateTiers) ? body.corporateTiers : [],
        updatedAt: new Date().toISOString(),
      };
      const existingIdx = store.rules.findIndex(
        (r) => r.passType === rule.passType && r.vehicleScope === rule.vehicleScope && r.cycle === rule.cycle
      );
      if (existingIdx >= 0) store.rules[existingIdx] = rule;
      else store.rules.unshift(rule);
      writeStore(store);
      return NextResponse.json({ success: true, rule });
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
    const batchId = String(body.batchId || '').trim();
    const action = String(body.action || 'APPROVE_BATCH').toUpperCase();
    const store = readStore();
    const idx = store.batches.findIndex((b) => b.batchId === batchId);
    if (idx === -1) {
      return NextResponse.json({ success: false, message: 'Batch not found.' }, { status: 404 });
    }

    if (action === 'APPROVE_BATCH') {
      store.batches[idx].paymentStatus = 'PAID';
      store.batches[idx].status = 'ACTIVE';
      store.batches[idx].utrNumber = body.utrNumber || store.batches[idx].utrNumber || `UTR${Date.now().toString().slice(-12)}`;
      store.batches[idx].approvedBy = body.approvedBy || 'balajiravi@bnxmail.com';
      store.batches[idx].remarks = body.remarks || 'Payment verified';
      writeStore(store);
      return NextResponse.json({
        success: true,
        batchId,
        status: 'ACTIVE',
        passesGenerated: store.batches[idx].employeeCount,
      });
    }

    if (action === 'UPDATE_STATUS') {
      store.batches[idx].status = String(body.status || 'PAUSED').toUpperCase();
      writeStore(store);
      return NextResponse.json({ success: true, batch: store.batches[idx] });
    }

    return NextResponse.json({ success: false, message: 'Unsupported action.' }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, message: err instanceof Error ? err.message : 'Update failed' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const batchId = String(searchParams.get('batchId') || '').trim();
  const store = readStore();
  store.batches = store.batches.filter((b) => b.batchId !== batchId);
  writeStore(store);
  return NextResponse.json({ success: true });
}
