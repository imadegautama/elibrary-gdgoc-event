import type { D1Database } from '../db/client';
import type { Member } from '../types';

/**
 * Hash a password using PBKDF2 via Web Crypto API.
 * Returns a string in the format "salt:hash" (both base64-encoded).
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );

  const hashArray = new Uint8Array(derivedBits);
  const saltBase64 = btoa(String.fromCharCode(...salt));
  const hashBase64 = btoa(String.fromCharCode(...hashArray));

  return `${saltBase64}:${hashBase64}`;
}

/**
 * Verify a password against a stored hash in "salt:hash" format.
 */
export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  const [saltBase64, hashBase64] = storedHash.split(':');
  if (!saltBase64 || !hashBase64) return false;

  const salt = Uint8Array.from(atob(saltBase64), (c) => c.charCodeAt(0));
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );

  const newHashBase64 = btoa(
    String.fromCharCode(...new Uint8Array(derivedBits))
  );

  return newHashBase64 === hashBase64;
}

/**
 * Register a new member. Returns the created member row.
 * Throws if the email already exists.
 */
export async function registerMember(
  db: D1Database,
  data: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    address?: string;
  }
): Promise<Member> {
  const existing = await db
    .prepare('SELECT id FROM members WHERE email = ?')
    .bind(data.email)
    .first();

  if (existing) {
    throw new Error('Email already registered');
  }

  const passwordHash = await hashPassword(data.password);
  const now = new Date().toISOString();

  const result = await db
    .prepare(
      `INSERT INTO members (name, email, password_hash, phone, address, role, membership_date, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'member', ?, 'active', ?, ?)
       RETURNING *`
    )
    .bind(
      data.name,
      data.email,
      passwordHash,
      data.phone ?? null,
      data.address ?? null,
      now,
      now,
      now
    )
    .first<Member>();

  if (!result) {
    throw new Error('Failed to create member');
  }

  return result;
}

/**
 * Login a member by email and password.
 * Returns the member row if credentials are valid, or null otherwise.
 */
export async function loginMember(
  db: D1Database,
  email: string,
  password: string
): Promise<Member | null> {
  const member = await db
    .prepare('SELECT * FROM members WHERE email = ? AND status = ?')
    .bind(email, 'active')
    .first<Member>();

  if (!member) return null;

  const isValid = await verifyPassword(password, member.password_hash);
  if (!isValid) return null;

  return member;
}
