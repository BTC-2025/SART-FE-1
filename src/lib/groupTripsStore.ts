import fs from 'fs';
import path from 'path';
import type { GroupExpense, GroupMember } from '@/lib/billSplit';

export interface GroupTripRecord {
  tripCode: string;
  title: string;
  startDate: string;
  endDate: string;
  members: GroupMember[];
  expenses: GroupExpense[];
  status: 'PLANNING' | 'ACTIVE' | 'SETTLED' | 'COMPLETED';
  createdAt: string;
}

const DATA_DIR = path.join(process.cwd(), '.sart-data');
const GROUPS_FILE = path.join(DATA_DIR, 'group-trips.json');

function ensureFile() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(GROUPS_FILE)) fs.writeFileSync(GROUPS_FILE, '[]', 'utf8');
}

export function readGroupTrips(): GroupTripRecord[] {
  try {
    ensureFile();
    const raw = fs.readFileSync(GROUPS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeGroupTrips(trips: GroupTripRecord[]) {
  ensureFile();
  fs.writeFileSync(GROUPS_FILE, JSON.stringify(trips, null, 2), 'utf8');
}
