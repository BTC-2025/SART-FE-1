export interface GroupMember {
  userId: string;
  name: string;
  role: 'HOST' | 'MEMBER';
  joinedAt: string;
}

export interface SplitEntry {
  userId: string;
  amount: number;
  markedPaid?: boolean;
  settled: boolean;
}

export interface GroupExpense {
  expenseId: string;
  title: string;
  category: 'TRAIN' | 'BUS' | 'FLIGHT' | 'HOTEL' | 'CAB' | 'FOOD' | 'FUEL' | 'OTHER';
  linkedBookingId?: string | null;
  totalAmount: number;
  paidByUserId: string;
  splitType: 'EQUAL' | 'EXACT' | 'PERCENTAGE';
  splits: SplitEntry[];
  createdAt: string;
}

export interface GroupTransfer {
  fromUserId: string;
  fromName: string;
  toUserId: string;
  toName: string;
  amount: number;
}

export interface GroupSettlementSummary {
  balances: Record<string, number>;
  transfers: GroupTransfer[];
  totalSpent: number;
  allSettled: boolean;
}

export function calculateSettlements(
  members: GroupMember[],
  expenses: GroupExpense[]
): GroupSettlementSummary {
  const balances: Record<string, number> = {};
  const memberNames: Record<string, string> = {};
  let totalSpent = 0;

  for (const m of members) {
    balances[m.userId] = 0;
    memberNames[m.userId] = m.name;
  }

  for (const exp of expenses) {
    totalSpent += Number(exp.totalAmount || 0);
    // Only unsettled splits represent remaining debt
    const unsettledTotal = (exp.splits || [])
      .filter((s) => !s.settled && s.userId !== exp.paidByUserId)
      .reduce((acc, s) => acc + Number(s.amount || 0), 0);

    balances[exp.paidByUserId] = (balances[exp.paidByUserId] || 0) + unsettledTotal;

    for (const s of exp.splits || []) {
      if (!s.settled && s.userId !== exp.paidByUserId) {
        balances[s.userId] = (balances[s.userId] || 0) - Number(s.amount || 0);
      }
    }
  }

  const debtors: { userId: string; name: string; amount: number }[] = [];
  const creditors: { userId: string; name: string; amount: number }[] = [];

  for (const [userId, net] of Object.entries(balances)) {
    const rounded = Math.round(net * 100) / 100;
    balances[userId] = rounded;
    if (rounded < -0.01) {
      debtors.push({ userId, name: memberNames[userId] || userId, amount: Math.abs(rounded) });
    } else if (rounded > 0.01) {
      creditors.push({ userId, name: memberNames[userId] || userId, amount: rounded });
    }
  }

  const transfers: GroupTransfer[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const settleAmount = Math.min(debtors[i].amount, creditors[j].amount);
    const roundedAmt = Math.round(settleAmount * 100) / 100;
    if (roundedAmt >= 0.01) {
      transfers.push({
        fromUserId: debtors[i].userId,
        fromName: debtors[i].name,
        toUserId: creditors[j].userId,
        toName: creditors[j].name,
        amount: roundedAmt,
      });
    }
    debtors[i].amount -= settleAmount;
    creditors[j].amount -= settleAmount;
    if (debtors[i].amount < 0.01) i += 1;
    if (creditors[j].amount < 0.01) j += 1;
  }

  return {
    balances,
    transfers,
    totalSpent: Math.round(totalSpent * 100) / 100,
    allSettled: expenses.length > 0 && transfers.length === 0,
  };
}
