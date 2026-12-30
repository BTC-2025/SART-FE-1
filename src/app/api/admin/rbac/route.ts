import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import {
  ADMIN_ROLE_TEMPLATES,
  ALL_PERMISSIONS,
  EXACT_DEPARTMENTS,
  VEHICLE_SCOPES,
} from '@/config/adminPermissions';

export const dynamic = 'force-dynamic';

const DATA_DIR = path.join(process.cwd(), '.sart-data');
const RBAC_FILE = path.join(DATA_DIR, 'admin-rbac.json');

interface StoreShape {
  admins: any[];
  presence: any[];
  payouts: any[];
  auditLogs: any[];
  notifications: any[];
}

function defaultStore(): StoreShape {
  return {
    admins: [],
    presence: [],
    payouts: [],
    auditLogs: [],
    notifications: [],
  };
}

function readStore(): StoreShape {
  try {
    if (fs.existsSync(RBAC_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(RBAC_FILE, 'utf-8'));
      return { ...defaultStore(), ...parsed };
    }
  } catch {}
  return defaultStore();
}

function writeStore(data: StoreShape) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(RBAC_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch {}
}

export async function GET() {
  const store = readStore();
  const nowMs = Date.now();
  const livePresence = store.presence.map((s) => {
    const elapsed =
      s.currentStatus === 'OFFLINE'
        ? 0
        : Math.max(0, Math.floor((nowMs - new Date(s.lastStateChangedAt).getTime()) / 1000));
    return {
      ...s,
      totalActiveSeconds: (s.totalActiveSeconds || 0) + (s.currentStatus === 'ACTIVE' ? elapsed : 0),
      totalInactiveSeconds: (s.totalInactiveSeconds || 0) + (s.currentStatus === 'INACTIVE' ? elapsed : 0),
    };
  });

  return NextResponse.json({
    success: true,
    templates: ADMIN_ROLE_TEMPLATES,
    allPermissions: ALL_PERMISSIONS,
    vehicleScopes: VEHICLE_SCOPES,
    admins: store.admins,
    presence: livePresence,
    payouts: store.payouts,
    auditLogs: store.auditLogs.slice(0, 100),
    notifications: store.notifications.slice(0, 50),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = String(body.action || 'CREATE_ADMIN').toUpperCase();
    const store = readStore();
    const now = new Date().toISOString();

    if (action === 'ADMIN_LOGIN') {
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const admin = store.admins.find((a) => String(a.email || '').toLowerCase() === email);
      if (!admin) {
        return NextResponse.json({ success: false, message: 'Admin not found' }, { status: 404 });
      }
      if (admin.isActive === false) {
        return NextResponse.json({ success: false, message: 'This admin account is disabled.' }, { status: 403 });
      }
      if (admin.password && admin.password !== password) {
        return NextResponse.json({ success: false, message: 'Invalid email or password.' }, { status: 401 });
      }
      const sessionId = `SES-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`;
      store.presence.unshift({
        sessionId,
        adminEmail: admin.email,
        adminName: admin.name,
        adminRole: admin.adminRole || 'ADMIN',
        loginAt: now,
        logoutAt: null,
        currentStatus: 'ACTIVE',
        lastStateChangedAt: now,
        lastHeartbeatAt: now,
        totalActiveSeconds: 0,
        totalInactiveSeconds: 0,
        stateHistory: [{ status: 'ACTIVE', reason: 'LOGIN', at: now }],
      });
      store.presence = store.presence.slice(0, 100);
      writeStore(store);

      const template = (ADMIN_ROLE_TEMPLATES as Record<string, any>)[admin.adminRole] || {};
      return NextResponse.json({
        success: true,
        responseCode: 200,
        token: `rbac-admin-${admin.id}`,
        sessionId,
        admin: {
          ...admin,
          allowedPaths: template.allowedPaths || ['/dashboard'],
        },
      });
    }

    if (action === 'CREATE_ADMIN') {
      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const mobile = String(body.mobile || '').trim();
      const password = String(body.password || '');
      const departmentInput = String(body.department || body.departmentName || '').trim();

      let adminRole = String(body.adminRole || '');
      if (departmentInput) {
        if (!Object.prototype.hasOwnProperty.call(EXACT_DEPARTMENTS, departmentInput)) {
          return NextResponse.json(
            { success: false, message: 'Department name is wrong' },
            { status: 400 }
          );
        }
        adminRole = (EXACT_DEPARTMENTS as Record<string, string>)[departmentInput];
      }
      if (!adminRole) adminRole = 'PASSES_ADMIN';

      if (!name || !email.endsWith('@bnxmail.com')) {
        return NextResponse.json(
          { success: false, message: 'Name and @bnxmail.com email are required.' },
          { status: 400 }
        );
      }
      if (store.admins.some((a) => a.email === email)) {
        return NextResponse.json(
          { success: false, message: 'Admin email already exists.' },
          { status: 409 }
        );
      }
      const template = (ADMIN_ROLE_TEMPLATES as Record<string, any>)[adminRole];
      const permissions =
        Array.isArray(body.permissions) && body.permissions.length > 0
          ? body.permissions
          : template?.permissions || [];
      const assignedVehicleTypes =
        Array.isArray(body.assignedVehicleTypes) && body.assignedVehicleTypes.length > 0
          ? body.assignedVehicleTypes
          : ['ALL'];

      const newAdmin = {
        id: `ADM-${Date.now().toString().slice(-6)}`,
        name,
        email,
        mobile,
        password,
        role: 'ADMIN',
        department: departmentInput || template?.department || '',
        adminRole,
        purpose: String(body.purpose || body.workPurpose || template?.label || adminRole),
        permissions,
        assignedVehicleTypes,
        isActive: true,
        createdBy: body.actorEmail || 'balajiravi@bnxmail.com',
        createdAt: now,
      };
      store.admins.unshift(newAdmin);
      store.auditLogs.unshift({
        id: `LOG-${Date.now()}`,
        actorRole: 'SUPER_ADMIN',
        actorEmail: body.actorEmail || 'balajiravi@bnxmail.com',
        action: 'ADMIN_CREATED',
        targetId: newAdmin.id,
        details: { email, adminRole, permissions, assignedVehicleTypes },
        createdAt: now,
      });
      writeStore(store);
      return NextResponse.json({ success: true, admin: newAdmin }, { status: 201 });
    }

    if (action === 'PRESENCE_START') {
      const session = {
        sessionId: `SES-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
        adminEmail: String(body.adminEmail || '').toLowerCase(),
        adminName: String(body.adminName || 'Admin'),
        adminRole: String(body.adminRole || 'ADMIN'),
        loginAt: now,
        logoutAt: null,
        currentStatus: 'ACTIVE',
        lastStateChangedAt: now,
        lastHeartbeatAt: now,
        totalActiveSeconds: 0,
        totalInactiveSeconds: 0,
        stateHistory: [{ status: 'ACTIVE', reason: 'LOGIN', at: now }],
      };
      store.presence.unshift(session);
      store.presence = store.presence.slice(0, 100);
      writeStore(store);
      return NextResponse.json({ success: true, sessionId: session.sessionId }, { status: 201 });
    }

    if (action === 'PRESENCE_STATUS') {
      const session = store.presence.find((s) => s.sessionId === body.sessionId);
      if (!session) return NextResponse.json({ success: false, message: 'Session not found' }, { status: 404 });

      const elapsed = Math.max(
        0,
        Math.floor((Date.now() - new Date(session.lastStateChangedAt).getTime()) / 1000)
      );
      if (session.currentStatus === 'ACTIVE') session.totalActiveSeconds += elapsed;
      else if (session.currentStatus === 'INACTIVE') session.totalInactiveSeconds += elapsed;

      session.lastStateChangedAt = now;
      session.lastHeartbeatAt = now;
      const nextStatus = String(body.status || 'ACTIVE').toUpperCase();
      if (session.currentStatus !== nextStatus) {
        session.currentStatus = nextStatus;
        session.stateHistory.push({ status: nextStatus, reason: body.reason || 'MANUAL', at: now });
      }
      if (nextStatus === 'OFFLINE') session.logoutAt = now;
      writeStore(store);
      return NextResponse.json({ success: true, session });
    }

    return NextResponse.json({ success: false, message: 'Unknown action' }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, message: err instanceof Error ? err.message : 'Failed RBAC request' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const action = String(body.action || 'UPDATE_ADMIN').toUpperCase();
    const store = readStore();
    const now = new Date().toISOString();

    if (action === 'UPDATE_ADMIN') {
      const targetEmail = String(body.email || '').trim().toLowerCase();
      let admin = store.admins.find(
        (a) => (body.id && a.id === body.id) || (targetEmail && a.email === targetEmail)
      );
      if (!admin && targetEmail) {
        admin = {
          id: body.id || `ADM-${Date.now().toString().slice(-6)}`,
          name: String(body.name || targetEmail),
          email: targetEmail,
          mobile: String(body.mobile || ''),
          role: 'ADMIN',
          adminRole: body.adminRole || 'CUSTOM_ADMIN',
          purpose: String(body.purpose || ''),
          permissions: Array.isArray(body.permissions) ? body.permissions : [],
          assignedVehicleTypes: Array.isArray(body.assignedVehicleTypes) ? body.assignedVehicleTypes : ['ALL'],
          isActive: typeof body.isActive === 'boolean' ? body.isActive : true,
          createdBy: body.actorEmail || 'balajiravi@bnxmail.com',
          createdAt: now,
        };
        store.admins.unshift(admin);
      }
      if (!admin) return NextResponse.json({ success: false, message: 'Admin not found' }, { status: 404 });
      if (body.name) admin.name = String(body.name).trim();
      if (body.email) admin.email = String(body.email).trim().toLowerCase();
      if (typeof body.mobile === 'string') admin.mobile = body.mobile.trim();
      if (typeof body.password === 'string' && body.password.trim()) admin.password = body.password;
      if (typeof body.department === 'string' && body.department.trim()) admin.department = body.department.trim();
      if (typeof body.departmentName === 'string' && body.departmentName.trim()) admin.department = body.departmentName.trim();
      if (body.adminRole) admin.adminRole = body.adminRole;
      if (typeof body.purpose === 'string') admin.purpose = body.purpose;
      if (typeof body.workPurpose === 'string') admin.purpose = body.workPurpose;
      if (Array.isArray(body.permissions)) admin.permissions = body.permissions;
      if (Array.isArray(body.assignedVehicleTypes)) admin.assignedVehicleTypes = body.assignedVehicleTypes;
      if (typeof body.isActive === 'boolean') admin.isActive = body.isActive;

      store.auditLogs.unshift({
        id: `LOG-${Date.now()}`,
        actorRole: 'SUPER_ADMIN',
        actorEmail: body.actorEmail || 'balajiravi@bnxmail.com',
        action: 'ADMIN_PERMISSIONS_UPDATED',
        targetId: admin.id,
        details: {
          adminRole: admin.adminRole,
          permissions: admin.permissions,
          assignedVehicleTypes: admin.assignedVehicleTypes,
          isActive: admin.isActive,
        },
        createdAt: now,
      });
      writeStore(store);
      return NextResponse.json({ success: true, admin });
    }

    if (action === 'PROCESS_PAYOUT') {
      const payout = store.payouts.find((p) => p.transactionId === body.transactionId);
      if (!payout) return NextResponse.json({ success: false, message: 'Payout not found' }, { status: 404 });
      payout.status = String(body.status || 'COMPLETED').toUpperCase();
      payout.utrNumber = body.utrNumber || payout.utrNumber || `UTR${Date.now().toString().slice(-9)}`;
      payout.processedBy = body.actorEmail || 'balajiravi@bnxmail.com';
      payout.processedAt = now;

      store.auditLogs.unshift({
        id: `LOG-${Date.now()}`,
        actorRole: 'PAYOUT_FINANCE_ADMIN',
        actorEmail: payout.processedBy,
        action: `PAYOUT_${payout.status}`,
        targetId: payout.transactionId,
        details: { utrNumber: payout.utrNumber, netTransferAmount: payout.netTransferAmount },
        createdAt: now,
      });
      writeStore(store);
      return NextResponse.json({ success: true, payout });
    }

    return NextResponse.json({ success: false, message: 'Invalid PATCH action' }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, message: err instanceof Error ? err.message : 'Update failed' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get('id') || '';
    if (!id) {
      return NextResponse.json({ success: false, message: 'Admin id is required' }, { status: 400 });
    }
    const store = readStore();
    const idx = store.admins.findIndex((a) => a.id === id);
    if (idx === -1) {
      return NextResponse.json({ success: false, message: 'Admin not found' }, { status: 404 });
    }
    const [removed] = store.admins.splice(idx, 1);
    const now = new Date().toISOString();
    store.auditLogs.unshift({
      id: `LOG-${Date.now()}`,
      actorRole: 'SUPER_ADMIN',
      actorEmail: 'balajiravi@bnxmail.com',
      action: 'ADMIN_DELETED',
      targetId: removed.id,
      details: { email: removed.email, name: removed.name },
      createdAt: now,
    });
    writeStore(store);
    return NextResponse.json({ success: true, deletedId: removed.id });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, message: err instanceof Error ? err.message : 'Delete failed' },
      { status: 500 }
    );
  }
}
