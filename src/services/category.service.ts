import type { D1Database } from '../db/client';
import type { Category } from '../types';

export async function listCategories(
  db: D1Database,
  page: number,
  limit: number
): Promise<{ categories: Category[]; total: number }> {
  const offset = (page - 1) * limit;

  const countResult = await db
    .prepare('SELECT COUNT(*) as total FROM categories')
    .first<{ total: number }>();

  const total = countResult?.total ?? 0;

  const { results } = await db
    .prepare('SELECT * FROM categories ORDER BY name ASC LIMIT ? OFFSET ?')
    .bind(limit, offset)
    .all<Category>();

  return { categories: results ?? [], total };
}

export async function getCategory(
  db: D1Database,
  id: number
): Promise<Category | null> {
  const category = await db
    .prepare('SELECT * FROM categories WHERE id = ?')
    .bind(id)
    .first<Category>();

  return category ?? null;
}

export async function createCategory(
  db: D1Database,
  data: { name: string; description?: string }
): Promise<Category> {
  const now = new Date().toISOString();

  const category = await db
    .prepare(
      `INSERT INTO categories (name, description, created_at)
       VALUES (?, ?, ?)
       RETURNING *`
    )
    .bind(data.name, data.description ?? null, now)
    .first<Category>();

  if (!category) {
    throw new Error('Failed to create category');
  }

  return category;
}

export async function updateCategory(
  db: D1Database,
  id: number,
  data: { name?: string; description?: string }
): Promise<Category | null> {
  const existing = await getCategory(db, id);
  if (!existing) return null;

  const name = data.name ?? existing.name;
  const description =
    data.description !== undefined ? data.description : existing.description;

  const category = await db
    .prepare(
      `UPDATE categories SET name = ?, description = ? WHERE id = ?
       RETURNING *`
    )
    .bind(name, description, id)
    .first<Category>();

  return category ?? null;
}

export async function deleteCategory(
  db: D1Database,
  id: number
): Promise<boolean> {
  const result = await db
    .prepare('DELETE FROM categories WHERE id = ?')
    .bind(id)
    .run();

  return (result.meta?.changes ?? 0) > 0;
}
