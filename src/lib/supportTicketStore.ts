import fs from 'node:fs';
import path from 'node:path';

export interface SupportMessage {
  sender: 'user' | 'agent' | 'bot';
  text: string;
  timestamp: string;
}

export interface SupportTicket {
  _id: string;
  ticketId: string;
  userId: string;
  userName: string;
  phone: string;
  email: string;
  city: string;
  category: string;
  rideId: string | null;
  subject: string;
  description: string;
  status: 'Open' | 'In Progress' | 'Resolved' | 'Closed';
  priority: 'Low' | 'Medium' | 'High';
  messages: SupportMessage[];
  createdAt: string;
  updatedAt: string;
}

const STORE_FILE = path.join(process.cwd(), '.support_tickets.json');

function readTickets(): SupportTicket[] {
  try {
    if (!fs.existsSync(STORE_FILE)) return [];
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeTickets(tickets: SupportTicket[]) {
  try {
    fs.writeFileSync(STORE_FILE, JSON.stringify(tickets, null, 2), 'utf8');
  } catch {
    // ignore write errors
  }
}

export function listSupportTickets(filters?: { status?: string; city?: string; userId?: string }): SupportTicket[] {
  let tickets = readTickets();
  if (filters?.userId) {
    const uid = String(filters.userId).trim();
    tickets = tickets.filter((t) => t.userId === uid);
  }
  if (filters?.status && filters.status !== 'All') {
    const st = filters.status.toLowerCase();
    tickets = tickets.filter((t) => t.status.toLowerCase() === st);
  }
  if (filters?.city && filters.city !== 'All') {
    const ct = filters.city.toLowerCase();
    tickets = tickets.filter((t) => t.city.toLowerCase() === ct);
  }
  return tickets.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function createSupportTicket(input: {
  userId?: string;
  userName?: string;
  phone?: string;
  email?: string;
  city?: string;
  category?: string;
  rideId?: string | null;
  subject?: string;
  description?: string;
  message?: string;
  priority?: 'Low' | 'Medium' | 'High';
}): SupportTicket {
  const tickets = readTickets();
  const nextNum = 1042 + tickets.length;
  const now = new Date().toISOString();
  const bodyText = String(input.description || input.message || '').trim() || 'Support request submitted';
  const ticket: SupportTicket = {
    _id: `tkt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    ticketId: `TKT-${nextNum}`,
    userId: String(input.userId || 'guest-user'),
    userName: String(input.userName || 'SART User'),
    phone: String(input.phone || ''),
    email: String(input.email || ''),
    city: String(input.city || 'Vellore'),
    category: String(input.category || 'Ride Fare'),
    rideId: input.rideId || null,
    subject: String(input.subject || `${input.category || 'Support'} Issue`),
    description: bodyText,
    status: 'Open',
    priority: input.priority || 'Medium',
    messages: [
      {
        sender: 'user',
        text: bodyText,
        timestamp: now,
      },
      {
        sender: 'bot',
        text: `Ticket ${`TKT-${nextNum}`} has been created. A SART support specialist will review it shortly.`,
        timestamp: now,
      },
    ],
    createdAt: now,
    updatedAt: now,
  };
  tickets.unshift(ticket);
  writeTickets(tickets);
  return ticket;
}

export function updateSupportTicketStatus(
  idOrTicketId: string,
  status: SupportTicket['status']
): SupportTicket | null {
  const tickets = readTickets();
  const idx = tickets.findIndex((t) => t._id === idOrTicketId || t.ticketId === idOrTicketId);
  if (idx === -1) return null;
  const now = new Date().toISOString();
  tickets[idx] = {
    ...tickets[idx],
    status,
    updatedAt: now,
  };
  writeTickets(tickets);
  return tickets[idx];
}

export function addSupportTicketMessage(
  idOrTicketId: string,
  sender: 'user' | 'agent' | 'bot',
  text: string
): SupportTicket | null {
  const tickets = readTickets();
  const idx = tickets.findIndex((t) => t._id === idOrTicketId || t.ticketId === idOrTicketId);
  if (idx === -1) return null;
  const now = new Date().toISOString();
  const nextStatus =
    sender === 'agent' && tickets[idx].status === 'Open' ? 'In Progress' : tickets[idx].status;
  tickets[idx] = {
    ...tickets[idx],
    status: nextStatus,
    updatedAt: now,
    messages: [
      ...tickets[idx].messages,
      {
        sender,
        text: String(text || '').trim(),
        timestamp: now,
      },
    ],
  };
  writeTickets(tickets);
  return tickets[idx];
}
