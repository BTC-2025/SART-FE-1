import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

const DATA_DIR = path.join(process.cwd(), '.sart-data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

function readUsers(): any[] {
  try {
    if (fs.existsSync(USERS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(USERS_FILE, 'utf-8'));
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {}
  return [];
}

function writeUsers(users: any[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf-8');
  } catch {}
}

export async function GET() {
  return NextResponse.json({ success: true, users: readUsers() });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || body.primaryEmail || '').trim().toLowerCase();
    const phone = String(body.phone || body.mobile || '').trim();
    const name = String(body.name || body.fullName || '').trim();
    if (!email && !phone && !name) {
      return NextResponse.json({ success: false, message: 'User details required' }, { status: 400 });
    }

    const users = readUsers();
    const userId =
      String(body.userId || body.id || body._id || '').trim() ||
      `USR-${(phone || email || String(Date.now())).replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase()}`;

    const idx = users.findIndex(
      (u) =>
        (userId && (u.userId === userId || u._id === userId)) ||
        (email && String(u.email || '').toLowerCase() === email) ||
        (phone && String(u.phone || '') === phone)
    );

    const record = {
      ...(idx >= 0 ? users[idx] : {}),
      _id: idx >= 0 ? users[idx]._id : userId,
      userId,
      name: name || (idx >= 0 ? users[idx].name : 'User'),
      email: email || (idx >= 0 ? users[idx].email : ''),
      phone: phone || (idx >= 0 ? users[idx].phone : ''),
      avatar: body.avatar || (idx >= 0 ? users[idx].avatar : ''),
      city: body.city || (idx >= 0 ? users[idx].city : ''),
      createdAt: idx >= 0 ? users[idx].createdAt : body.createdAt || new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
    };

    if (idx >= 0) users[idx] = record;
    else users.unshift(record);

    writeUsers(users);
    return NextResponse.json({ success: true, user: record });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message || 'Failed' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id') || '';
  if (!id) return NextResponse.json({ success: false, message: 'id required' }, { status: 400 });
  const users = readUsers().filter((u) => u.userId !== id && u._id !== id);
  writeUsers(users);
  return NextResponse.json({ success: true });
}
