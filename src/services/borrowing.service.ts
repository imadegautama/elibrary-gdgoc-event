import type { D1Database } from '../db/client';

export interface BorrowingRow {
  id: number;
  book_id: number;
  member_id: number;
  book_title: string;
  member_name: string;
  borrow_date: string;
  due_date: string;
  return_date: string | null;
  status: 'borrowed' | 'returned' | 'overdue';
  notes: string | null;
  created_at: string;
}

const BORROWING_SELECT = `
  br.id, br.book_id, br.member_id,
  b.title as book_title, m.name as member_name,
  br.borrow_date, br.due_date, br.return_date,
  br.status, br.notes, br.created_at
`;

const BORROWING_FROM = `
  borrowings br
  LEFT JOIN books b ON br.book_id = b.id
  LEFT JOIN members m ON br.member_id = m.id
`;

export async function listBorrowings(
  db: D1Database,
  params: {
    page: number;
    limit: number;
    status?: string;
    member_id?: number;
  }
): Promise<{ borrowings: BorrowingRow[]; total: number }> {
  const { page, limit, status, member_id } = params;
  const offset = (page - 1) * limit;

  const conditions: string[] = [];
  const bindings: (string | number)[] = [];

  if (status) {
    conditions.push('br.status = ?');
    bindings.push(status);
  }
  if (member_id) {
    conditions.push('br.member_id = ?');
    bindings.push(member_id);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await db
    .prepare(
      `SELECT COUNT(*) as total FROM ${BORROWING_FROM} ${whereClause}`
    )
    .bind(...bindings)
    .first<{ total: number }>();

  const total = countResult?.total ?? 0;

  const { results } = await db
    .prepare(
      `SELECT ${BORROWING_SELECT} FROM ${BORROWING_FROM} ${whereClause} ORDER BY br.created_at DESC LIMIT ? OFFSET ?`
    )
    .bind(...bindings, limit, offset)
    .all<BorrowingRow>();

  return { borrowings: results ?? [], total };
}

export async function getBorrowing(
  db: D1Database,
  id: number
): Promise<BorrowingRow | null> {
  const borrowing = await db
    .prepare(
      `SELECT ${BORROWING_SELECT} FROM ${BORROWING_FROM} WHERE br.id = ?`
    )
    .bind(id)
    .first<BorrowingRow>();

  return borrowing ?? null;
}

export async function createBorrowing(
  db: D1Database,
  data: { book_id: number; member_id: number; notes?: string },
  maxBorrowDays: number
): Promise<BorrowingRow> {
  // Check book stock
  const book = await db
    .prepare('SELECT id, stock FROM books WHERE id = ?')
    .bind(data.book_id)
    .first<{ id: number; stock: number }>();

  if (!book) {
    throw new Error('Book not found');
  }

  if (book.stock <= 0) {
    throw new Error('Book is out of stock');
  }

  // Check member exists
  const member = await db
    .prepare('SELECT id FROM members WHERE id = ? AND status = ?')
    .bind(data.member_id, 'active')
    .first<{ id: number }>();

  if (!member) {
    throw new Error('Active member not found');
  }

  const now = new Date();
  const borrowDate = now.toISOString();
  const dueDate = new Date(
    now.getTime() + maxBorrowDays * 24 * 60 * 60 * 1000
  ).toISOString();

  // Decrease book stock
  await db
    .prepare('UPDATE books SET stock = stock - 1 WHERE id = ?')
    .bind(data.book_id)
    .run();

  // Insert borrowing
  const result = await db
    .prepare(
      `INSERT INTO borrowings (book_id, member_id, borrow_date, due_date, status, notes, created_at)
       VALUES (?, ?, ?, ?, 'borrowed', ?, ?)
       RETURNING id`
    )
    .bind(
      data.book_id,
      data.member_id,
      borrowDate,
      dueDate,
      data.notes ?? null,
      borrowDate
    )
    .first<{ id: number }>();

  if (!result) {
    throw new Error('Failed to create borrowing');
  }

  const borrowing = await getBorrowing(db, result.id);
  if (!borrowing) {
    throw new Error('Failed to retrieve created borrowing');
  }

  return borrowing;
}

export async function returnBorrowing(
  db: D1Database,
  id: number,
  notes?: string
): Promise<BorrowingRow | null> {
  const existing = await db
    .prepare('SELECT * FROM borrowings WHERE id = ?')
    .bind(id)
    .first<{ id: number; book_id: number; status: string; notes: string | null }>();

  if (!existing) return null;

  if (existing.status === 'returned') {
    throw new Error('Borrowing already returned');
  }

  const now = new Date().toISOString();
  const updatedNotes = notes ?? existing.notes;

  // Update borrowing status
  await db
    .prepare(
      `UPDATE borrowings SET status = 'returned', return_date = ?, notes = ? WHERE id = ?`
    )
    .bind(now, updatedNotes, id)
    .run();

  // Increase book stock
  await db
    .prepare('UPDATE books SET stock = stock + 1 WHERE id = ?')
    .bind(existing.book_id)
    .run();

  return getBorrowing(db, id);
}
