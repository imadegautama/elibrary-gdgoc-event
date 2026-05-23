import type { D1Database } from '../db/client';

export interface BookRow {
  id: number;
  title: string;
  isbn: string | null;
  description: string | null;
  author_id: number;
  category_id: number;
  author_name: string;
  category_name: string;
  publisher: string | null;
  published_year: number | null;
  language: string;
  pages: number | null;
  cover_url: string | null;
  file_url: string | null;
  stock: number;
  created_at: string;
  updated_at: string;
}

const BOOK_SELECT = `
  b.id, b.title, b.isbn, b.description, b.author_id, b.category_id,
  a.name as author_name, c.name as category_name,
  b.publisher, b.published_year, b.language, b.pages,
  b.cover_url, b.file_url, b.stock, b.created_at, b.updated_at
`;

const BOOK_FROM = `
  books b
  LEFT JOIN authors a ON b.author_id = a.id
  LEFT JOIN categories c ON b.category_id = c.id
`;

export async function listBooks(
  db: D1Database,
  params: {
    page: number;
    limit: number;
    search?: string;
    author_id?: number;
    category_id?: number;
  }
): Promise<{ books: BookRow[]; total: number }> {
  const { page, limit, search, author_id, category_id } = params;
  const offset = (page - 1) * limit;

  const conditions: string[] = [];
  const bindings: (string | number)[] = [];

  if (search) {
    conditions.push('(b.title LIKE ? OR b.isbn LIKE ?)');
    bindings.push(`%${search}%`, `%${search}%`);
  }
  if (author_id) {
    conditions.push('b.author_id = ?');
    bindings.push(author_id);
  }
  if (category_id) {
    conditions.push('b.category_id = ?');
    bindings.push(category_id);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await db
    .prepare(`SELECT COUNT(*) as total FROM ${BOOK_FROM} ${whereClause}`)
    .bind(...bindings)
    .first<{ total: number }>();

  const total = countResult?.total ?? 0;

  const { results } = await db
    .prepare(
      `SELECT ${BOOK_SELECT} FROM ${BOOK_FROM} ${whereClause} ORDER BY b.created_at DESC LIMIT ? OFFSET ?`
    )
    .bind(...bindings, limit, offset)
    .all<BookRow>();

  return { books: results ?? [], total };
}

export async function getBook(
  db: D1Database,
  id: number
): Promise<BookRow | null> {
  const book = await db
    .prepare(`SELECT ${BOOK_SELECT} FROM ${BOOK_FROM} WHERE b.id = ?`)
    .bind(id)
    .first<BookRow>();

  return book ?? null;
}

export async function createBook(
  db: D1Database,
  data: {
    title: string;
    isbn?: string;
    description?: string;
    author_id: number;
    category_id: number;
    publisher?: string;
    published_year?: number;
    language?: string;
    pages?: number;
    stock: number;
  }
): Promise<BookRow> {
  const now = new Date().toISOString();

  const result = await db
    .prepare(
      `INSERT INTO books (title, isbn, description, author_id, category_id, publisher, published_year, language, pages, stock, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       RETURNING id`
    )
    .bind(
      data.title,
      data.isbn ?? null,
      data.description ?? null,
      data.author_id,
      data.category_id,
      data.publisher ?? null,
      data.published_year ?? null,
      data.language ?? 'English',
      data.pages ?? null,
      data.stock,
      now,
      now
    )
    .first<{ id: number }>();

  if (!result) {
    throw new Error('Failed to create book');
  }

  const book = await getBook(db, result.id);
  if (!book) {
    throw new Error('Failed to retrieve created book');
  }

  return book;
}

export async function updateBook(
  db: D1Database,
  id: number,
  data: {
    title?: string;
    isbn?: string;
    description?: string;
    author_id?: number;
    category_id?: number;
    publisher?: string;
    published_year?: number;
    language?: string;
    pages?: number;
    stock?: number;
  }
): Promise<BookRow | null> {
  const existing = await getBook(db, id);
  if (!existing) return null;

  const now = new Date().toISOString();

  await db
    .prepare(
      `UPDATE books SET
        title = ?, isbn = ?, description = ?, author_id = ?, category_id = ?,
        publisher = ?, published_year = ?, language = ?, pages = ?, stock = ?,
        updated_at = ?
       WHERE id = ?`
    )
    .bind(
      data.title ?? existing.title,
      data.isbn !== undefined ? data.isbn : existing.isbn,
      data.description !== undefined ? data.description : existing.description,
      data.author_id ?? existing.author_id,
      data.category_id ?? existing.category_id,
      data.publisher !== undefined ? data.publisher : existing.publisher,
      data.published_year !== undefined
        ? data.published_year
        : existing.published_year,
      data.language ?? existing.language,
      data.pages !== undefined ? data.pages : existing.pages,
      data.stock ?? existing.stock,
      now,
      id
    )
    .run();

  return getBook(db, id);
}

export async function deleteBook(
  db: D1Database,
  id: number
): Promise<boolean> {
  const result = await db
    .prepare('DELETE FROM books WHERE id = ?')
    .bind(id)
    .run();

  return (result.meta?.changes ?? 0) > 0;
}
