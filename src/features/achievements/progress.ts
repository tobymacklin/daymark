import type { Db } from "@/lib/database/types";

export type ProgressFieldName = "title" | "author" | "genre";

export type ProgressGoal = {
  total: number;
  fields: { name: ProgressFieldName; label: string }[];
};

/** Achievements that are finished one recorded thing at a time. */
export const PROGRESS_GOALS: Record<string, ProgressGoal> = {
  "double-digits": {
    total: 10,
    fields: [
      { name: "title", label: "Title" },
      { name: "author", label: "Author" },
    ],
  },
  "five-shelves": {
    total: 5,
    fields: [
      { name: "title", label: "Title" },
      { name: "author", label: "Author" },
      { name: "genre", label: "Genre" },
    ],
  },
  "the-long-read": {
    total: 50,
    fields: [
      { name: "title", label: "Title" },
      { name: "author", label: "Author" },
    ],
  },
};

export function progressShareLine(entry: { title: string; author: string | null; genre: string | null }): string {
  return [entry.title, entry.author, entry.genre].filter((part) => part && part.trim()).join(" · ");
}

/** Finished list items, grouped by collection and achievement, oldest first. */
export async function listProgressShareLines(db: Db, userId: string): Promise<Record<string, string[]>> {
  const rows = await db.query<{
    collection_slug: string;
    slug: string;
    title: string;
    author: string | null;
    genre: string | null;
  }>(
    `select c.slug as collection_slug, a.slug, l.title, l.author, l.genre
     from achievement_log l
     join achievements a on a.id = l.achievement_id
     join hobby_collections c on c.id = a.collection_id
     where l.user_id = $1
     order by l.created_at asc`,
    [userId],
  );
  const grouped: Record<string, string[]> = {};
  for (const row of rows) {
    const key = `${row.collection_slug}/${row.slug}`;
    (grouped[key] ??= []).push(progressShareLine(row));
  }
  return grouped;
}

export function progressGoal(slug: string): ProgressGoal | null {
  return PROGRESS_GOALS[slug] ?? null;
}

export function progressPercent(count: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.round((count / total) * 100));
}

export type ProgressEntry = {
  id: string;
  title: string;
  author: string | null;
  genre: string | null;
};

type EntryRow = {
  id: string;
  title: string;
  author: string | null;
  genre: string | null;
};

export async function listProgress(db: Db, userId: string, achievementId: string): Promise<ProgressEntry[]> {
  const rows = await db.query<EntryRow>(
    `select id, title, author, genre
     from achievement_log
     where user_id = $1 and achievement_id = $2
     order by created_at asc`,
    [userId, achievementId],
  );
  return rows;
}

export async function addProgress(
  db: Db,
  userId: string,
  achievementId: string,
  slug: string,
  fields: { title: string; author: string | null; genre: string | null },
): Promise<{ ok: true } | { ok: false; reason: string }> {
  const goal = progressGoal(slug);
  if (!goal) return { ok: false, reason: "This achievement does not keep a running list." };
  const owned = await db.query<{ id: string }>(
    `select id from achievements where id = $1 and slug = $2 and status = 'published'`,
    [achievementId, slug],
  );
  if (owned.length === 0) return { ok: false, reason: "That achievement could not be found." };
  const existing = await listProgress(db, userId, achievementId);
  if (existing.length >= goal.total) {
    return { ok: false, reason: `This list holds ${goal.total}.` };
  }
  await db.query(
    `insert into achievement_log (user_id, achievement_id, title, author, genre)
     values ($1, $2, $3, $4, $5)`,
    [userId, achievementId, fields.title, fields.author, fields.genre],
  );
  return { ok: true };
}

export async function updateProgress(
  db: Db,
  userId: string,
  entryId: string,
  fields: { title: string; author: string | null; genre: string | null },
): Promise<boolean> {
  const rows = await db.query(
    `update achievement_log
     set title = $3, author = $4, genre = $5
     where id = $1 and user_id = $2
     returning id`,
    [entryId, userId, fields.title, fields.author, fields.genre],
  );
  return rows.length > 0;
}

export async function removeProgress(db: Db, userId: string, entryId: string): Promise<void> {
  await db.query(`delete from achievement_log where id = $1 and user_id = $2`, [entryId, userId]);
}

export type PinnedAchievement = {
  id: string;
  slug: string;
  title: string;
  collectionSlug: string;
  count: number;
  total: number;
  fields: ProgressGoal["fields"];
  entries: ProgressEntry[];
};

export async function getPinned(db: Db, userId: string): Promise<PinnedAchievement | null> {
  const rows = await db.query<{
    id: string;
    slug: string;
    title: string;
    collection_slug: string;
  }>(
    `select a.id, a.slug, a.title, c.slug as collection_slug
     from profiles p
     join achievements a on a.id = p.pinned_achievement_id
     join hobby_collections c on c.id = a.collection_id
     where p.id = $1 and a.status = 'published'`,
    [userId],
  );
  const row = rows[0];
  if (!row) return null;
  const goal = progressGoal(row.slug);
  const entries = await listProgress(db, userId, row.id);
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    collectionSlug: row.collection_slug,
    count: entries.length,
    total: goal?.total ?? 0,
    fields: goal?.fields ?? [],
    entries,
  };
}

export async function setPinned(db: Db, userId: string, achievementId: string | null): Promise<void> {
  await db.query(`update profiles set pinned_achievement_id = $2 where id = $1`, [userId, achievementId]);
}
