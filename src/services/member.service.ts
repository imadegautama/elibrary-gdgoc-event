import type { D1Database } from '../db/client';
import type { Member } from '../types';

/** Member without the password_hash field */
export type SafeMember = Omit<Member, 'password_hash'>;

function toSafeMember(member: Member): SafeMember {
  const { password_hash: _, ...safe } = member;
  return safe;
}

export async function listMembers(
  db: D1Database,
  page: number,
  limit: number
): Promise<{ members: SafeMember[]; total: number }> {
  const offset = (page - 1) * limit;

  const countResult = await db
    .prepare('SELECT COUNT(*) as total FROM members')
    .first<{ total: number }>();

  const total = countResult?.total ?? 0;

  const { results } = await db
    .prepare(
      `SELECT id, name, email, phone, address, role, membership_date, status, created_at, updated_at
       FROM members ORDER BY created_at DESC LIMIT ? OFFSET ?`
    )
    .bind(limit, offset)
    .all<SafeMember>();

  return { members: results ?? [], total };
}

export async function getMember(
  db: D1Database,
  id: number
): Promise<SafeMember | null> {
  const member = await db
    .prepare(
      `SELECT id, name, email, phone, address, role, membership_date, status, created_at, updated_at
       FROM members WHERE id = ?`
    )
    .bind(id)
    .first<SafeMember>();

  return member ?? null;
}

export async function createMember(
  db: D1Database,
  data: {
    name: string;
    email: string;
    password_hash: string;
    phone?: string;
    address?: string;
    role?: 'admin' | 'member';
  }
): Promise<SafeMember> {
  const now = new Date().toISOString();

  const member = await db
    .prepare(
      `INSERT INTO members (name, email, password_hash, phone, address, role, membership_date, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)
       RETURNING *`
    )
    .bind(
      data.name,
      data.email,
      data.password_hash,
      data.phone ?? null,
      data.address ?? null,
      data.role ?? 'member',
      now,
      now,
      now
    )
    .first<Member>();

  if (!member) {
    throw new Error('Failed to create member');
  }

  return toSafeMember(member);
}

export async function updateMember(
  db: D1Database,
  id: number,
  data: {
    name?: string;
    email?: string;
    phone?: string;
    address?: string;
    role?: 'admin' | 'member';
    status?: 'active' | 'inactive' | 'suspended';
  }
): Promise<SafeMember | null> {
  const existing = await db
    .prepare('SELECT * FROM members WHERE id = ?')
    .bind(id)
    .first<Member>();

  if (!existing) return null;

  const now = new Date().toISOString();

  const member = await db
    .prepare(
      `UPDATE members SET
        name = ?, email = ?, phone = ?, address = ?, role = ?, status = ?, updated_at = ?
       WHERE id = ?
       RETURNING *`
    )
    .bind(
      data.name ?? existing.name,
      data.email ?? existing.email,
      data.phone !== undefined ? data.phone : existing.phone,
      data.address !== undefined ? data.address : existing.address,
      data.role ?? existing.role,
      data.status ?? existing.status,
      now,
      id
    )
    .first<Member>();

  if (!member) return null;

  return toSafeMember(member);
}

export async function deleteMember(
  db: D1Database,
  id: number
): Promise<boolean> {
  const result = await db
    .prepare('DELETE FROM members WHERE id = ?')
    .bind(id)
    .run();

  return (result.meta?.changes ?? 0) > 0;
}
