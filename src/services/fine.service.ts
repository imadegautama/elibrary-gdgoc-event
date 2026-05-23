import type { D1Database } from '../db/client';

export interface FineRow {
  id: number;
  borrowing_id: number;
  member_id: number;
  member_name: string;
  amount: number;
  reason: string;
  status: 'unpaid' | 'paid';
  paid_at: string | null;
  created_at: string;
}

const FINE_SELECT = `
  f.id, f.borrowing_id, f.member_id,
  m.name as member_name,
  f.amount, f.reason, f.status, f.paid_at, f.created_at
`;

const FINE_FROM = `
  fines f
  LEFT JOIN members m ON f.member_id = m.id
`;

export async function listFines(
  db: D1Database,
  params: {
    page: number;
    limit: number;
    status?: string;
    member_id?: number;
  }
): Promise<{ fines: FineRow[]; total: number }> {
  const { page, limit, status, member_id } = params;
  const offset = (page - 1) * limit;

  const conditions: string[] = [];
  const bindings: (string | number)[] = [];

  if (status) {
    conditions.push('f.status = ?');
    bindings.push(status);
  }
  if (member_id) {
    conditions.push('f.member_id = ?');
    bindings.push(member_id);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await db
    .prepare(`SELECT COUNT(*) as total FROM ${FINE_FROM} ${whereClause}`)
    .bind(...bindings)
    .first<{ total: number }>();

  const total = countResult?.total ?? 0;

  const { results } = await db
    .prepare(
      `SELECT ${FINE_SELECT} FROM ${FINE_FROM} ${whereClause} ORDER BY f.created_at DESC LIMIT ? OFFSET ?`
    )
    .bind(...bindings, limit, offset)
    .all<FineRow>();

  return { fines: results ?? [], total };
}

export async function getFine(
  db: D1Database,
  id: number
): Promise<FineRow | null> {
  const fine = await db
    .prepare(`SELECT ${FINE_SELECT} FROM ${FINE_FROM} WHERE f.id = ?`)
    .bind(id)
    .first<FineRow>();

  return fine ?? null;
}

export async function payFine(
  db: D1Database,
  id: number
): Promise<FineRow | null> {
  const existing = await db
    .prepare('SELECT id, status FROM fines WHERE id = ?')
    .bind(id)
    .first<{ id: number; status: string }>();

  if (!existing) return null;

  if (existing.status === 'paid') {
    throw new Error('Fine already paid');
  }

  const now = new Date().toISOString();

  await db
    .prepare(`UPDATE fines SET status = 'paid', paid_at = ? WHERE id = ?`)
    .bind(now, id)
    .run();

  return getFine(db, id);
}

/**
 * Find overdue borrowings that don't have existing fines yet,
 * calculate days overdue, and batch insert fines.
 */
export async function generateOverdueFines(
  db: D1Database,
  finePerDay: number
): Promise<number> {
  const now = new Date();
  const nowIso = now.toISOString();

  // Find overdue borrowings without existing fines
  const { results: overdueBorrowings } = await db
    .prepare(
      `SELECT br.id as borrowing_id, br.member_id, br.due_date
       FROM borrowings br
       WHERE br.status IN ('borrowed', 'overdue')
         AND br.due_date < ?
         AND br.id NOT IN (SELECT borrowing_id FROM fines)
      `
    )
    .bind(nowIso)
    .all<{ borrowing_id: number; member_id: number; due_date: string }>();

  if (!overdueBorrowings || overdueBorrowings.length === 0) {
    return 0;
  }

  let finesCreated = 0;

  for (const borrowing of overdueBorrowings) {
    const dueDate = new Date(borrowing.due_date);
    const daysOverdue = Math.ceil(
      (now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (daysOverdue <= 0) continue;

    const amount = daysOverdue * finePerDay;
    const reason = `Overdue by ${daysOverdue} day(s) at ${finePerDay} per day`;

    await db
      .prepare(
        `INSERT INTO fines (borrowing_id, member_id, amount, reason, status, created_at)
         VALUES (?, ?, ?, ?, 'unpaid', ?)`
      )
      .bind(
        borrowing.borrowing_id,
        borrowing.member_id,
        amount,
        reason,
        nowIso
      )
      .run();

    // Also update borrowing status to overdue
    await db
      .prepare(`UPDATE borrowings SET status = 'overdue' WHERE id = ?`)
      .bind(borrowing.borrowing_id)
      .run();

    finesCreated++;
  }

  return finesCreated;
}
