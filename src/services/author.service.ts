import type { D1Database } from '../db/client';
import type { Author } from '../types';

export async function listAuthors(
  db: D1Database,
  page: number,
  limit: number
): Promise<{ authors: Author[]; total: number }> {
  const offset = (page - 1) * limit;

  const countResult = await db
    .prepare('SELECT COUNT(*) as total FROM authors')
    .first<{ total: number }>();

  const total = countResult?.total ?? 0;

  const { results } = await db
    .prepare('SELECT * FROM authors ORDER BY name ASC LIMIT ? OFFSET ?')
    .bind(limit, offset)
    .all<Author>();

  return { authors: results ?? [], total };
}

export async function getAuthor(
  db: D1Database,
  id: number
): Promise<Author | null> {
  const author = await db
    .prepare('SELECT * FROM authors WHERE id = ?')
    .bind(id)
    .first<Author>();

  return author ?? null;
}

export async function createAuthor(
  db: D1Database,
  data: { name: string; bio?: string }
): Promise<Author> {
  const now = new Date().toISOString();

  const author = await db
    .prepare(
      `INSERT INTO authors (name, bio, created_at, updated_at)
       VALUES (?, ?, ?, ?)
       RETURNING *`
    )
    .bind(data.name, data.bio ?? null, now, now)
    .first<Author>();

  if (!author) {
    throw new Error('Failed to create author');
  }

  return author;
}

export async function updateAuthor(
  db: D1Database,
  id: number,
  data: { name?: string; bio?: string }
): Promise<Author | null> {
  const existing = await getAuthor(db, id);
  if (!existing) return null;

  const now = new Date().toISOString();
  const name = data.name ?? existing.name;
  const bio = data.bio !== undefined ? data.bio : existing.bio;

  const author = await db
    .prepare(
      `UPDATE authors SET name = ?, bio = ?, updated_at = ? WHERE id = ?
       RETURNING *`
    )
    .bind(name, bio, now, id)
    .first<Author>();

  return author ?? null;
}

export async function deleteAuthor(
  db: D1Database,
  id: number
): Promise<boolean> {
  const result = await db
    .prepare('DELETE FROM authors WHERE id = ?')
    .bind(id)
    .run();

  return (result.meta?.changes ?? 0) > 0;
}
