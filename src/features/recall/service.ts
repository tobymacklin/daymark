import { addDays, type LocalDate } from "@/lib/dates";
import type { Db, Queryable } from "@/lib/database/types";
import { parseMemoryNote } from "@/features/daily/memory-prompts";
import { listJournalMemories, type Memory } from "@/features/memories/service";
import {
  FIRST_INTERVAL_DAYS,
  nextIntervalDays,
  recallSunday,
  recallWeeks,
  recallWhen,
  SNOOZE_DAYS,
  type RecallResult,
} from "./scheduling";

/**
 * Memory recall.
 *
 * Only daily-experience memories are reviewed for now, because the question
 * "What did you do last Monday?" has exactly one answer for them.
 */

export type RecallKind = "photo" | "detail" | "title" | "solo";

export type RecallChoice = {
  id: string;
  label: string;
  imageUrl: string | null;
};

export type DueReview = {
  id: string;
  memoryId: string;
  memoryDate: LocalDate;
  question: string;
  kind: RecallKind;
  choices: RecallChoice[];
};

export type RevealedMemory = {
  memoryId: string;
  title: string;
  prompt: string;
  note: string | null;
  date: LocalDate;
  imageUrl: string | null;
};

export type HintOption = { id: string; title: string };

/** Schedules the first review of a new memory. Call inside the completion transaction. */
export async function scheduleFirstReview(
  q: Queryable,
  input: { userId: string; memoryId: string; occurredOn: LocalDate },
): Promise<void> {
  await q.query(
    `insert into memory_reviews (user_id, memory_entry_id, interval_days, due_on)
     values ($1, $2, $3, $4::date)`,
    [input.userId, input.memoryId, FIRST_INTERVAL_DAYS, addDays(input.occurredOn, FIRST_INTERVAL_DAYS)],
  );
}

function plainTitle(title: string): string {
  return title.replace(/\.$/, "");
}

function clueText(memory: Memory): string | null {
  const details = parseMemoryNote(memory.note);
  if (details?.length) return details.map((detail) => detail.value).join(" · ");
  const prose = memory.note?.trim();
  if (!prose) return null;
  return prose.length > 90 ? `${prose.slice(0, 87)}…` : prose;
}

function photoUrl(memory: Memory): string | null {
  return memory.imagePath ? `/media/memory/${memory.id}` : null;
}

function inSpan(date: LocalDate, start: LocalDate, end: LocalDate): boolean {
  return date >= start && date <= end;
}

/** Stable 0..length-1 so the same Sunday keeps the same moment. */
function stableIndex(seed: string, length: number): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) hash = Math.imul(hash ^ seed.charCodeAt(i), 16777619);
  return (hash >>> 0) % length;
}

function memoryPrompt(memory: Memory): string {
  return memory.source.type === "daily_experience" ? memory.source.prompt : memory.source.description;
}

function toRevealed(memory: Memory): RevealedMemory {
  return {
    memoryId: memory.id,
    title: plainTitle(memory.title),
    prompt: memoryPrompt(memory),
    note: memory.note,
    date: memory.date,
    imageUrl: photoUrl(memory),
  };
}

function buildChoices(target: Memory, memories: Memory[], seed: string): { kind: RecallKind; choices: RecallChoice[] } {
  const others = memories.filter((memory) => memory.id !== target.id && memory.date !== target.date);
  const take = (items: Memory[], labelFor: (memory: Memory) => string, withPhoto: boolean) => {
    const ranked = [...items].sort((a, b) => stableIndex(`${seed}:${a.id}`, 1_000_003) - stableIndex(`${seed}:${b.id}`, 1_000_003));
    const picked = [target, ...ranked.slice(0, 3)];
    const choices = picked
      .map((memory) => ({
        id: memory.id,
        label: labelFor(memory),
        imageUrl: withPhoto ? photoUrl(memory) : null,
      }))
      .sort((a, b) => stableIndex(`${seed}:order:${a.id}`, 1_000_003) - stableIndex(`${seed}:order:${b.id}`, 1_000_003));
    return choices;
  };

  if (target.imagePath) {
    const photos = others.filter((memory) => memory.imagePath);
    if (photos.length > 0) return { kind: "photo", choices: take(photos, () => "A photo from your journal", true) };
  }

  const targetClue = clueText(target);
  if (targetClue) {
    const details = others.filter((memory) => {
      const clue = clueText(memory);
      return clue !== null && clue !== targetClue;
    });
    if (details.length > 0) return { kind: "detail", choices: take(details, (memory) => clueText(memory) ?? plainTitle(memory.title), false) };
  }

  if (others.length > 0) return { kind: "title", choices: take(others, (memory) => plainTitle(memory.title), false) };
  return { kind: "solo", choices: [] };
}

type WeeklyRow = { id: string; memory_id: string; completed_at: Date | null };

async function weeklyRow(q: Queryable, userId: string, sunday: LocalDate): Promise<WeeklyRow | null> {
  const [row] = await q.query<WeeklyRow>(
    `select id, memory_entry_id as memory_id, completed_at
     from memory_reviews
     where user_id = $1 and period_on = $2::date`,
    [userId, sunday],
  );
  return row ?? null;
}

async function ensureWeeklyRow(db: Db, userId: string, sunday: LocalDate, memoryId: string): Promise<WeeklyRow | null> {
  const existing = await weeklyRow(db, userId, sunday);
  if (existing) return existing;

  try {
    const [pending] = await db.query<{ id: string }>(
      `select id from memory_reviews
       where user_id = $1 and memory_entry_id = $2 and completed_at is null`,
      [userId, memoryId],
    );
    if (pending) {
      await db.query(
        `update memory_reviews
         set due_on = $3::date, period_on = $3::date, interval_days = 7
         where id = $1 and user_id = $2 and completed_at is null`,
        [pending.id, userId, sunday],
      );
    } else {
      await db.query(
        `insert into memory_reviews (user_id, memory_entry_id, interval_days, due_on, period_on)
         values ($1, $2, 7, $3::date, $3::date)`,
        [userId, memoryId, sunday],
      );
    }
  } catch (error) {
    const code = typeof error === "object" && error && "code" in error ? String(error.code) : "";
    if (code !== "23505") throw error;
  }
  return weeklyRow(db, userId, sunday);
}

/**
 * The Sunday recall. It is one moment from the week before that Sunday, or from
 * the only week a new journal has. It stays until answered. The next Sunday
 * replaces an unanswered one.
 */
export async function getDueReview(db: Db, userId: string, today: LocalDate): Promise<DueReview | null> {
  const sunday = recallSunday(today);
  const memories = await listJournalMemories(db, userId);
  const byId = new Map(memories.map((memory) => [memory.id, memory]));
  let row = await weeklyRow(db, userId, sunday);

  if (!row) {
    const weeks = recallWeeks(sunday);
    const previous = memories.filter((memory) => inSpan(memory.date, weeks.previous.start, weeks.previous.end));
    const pool = previous.length > 0 ? previous : memories.filter((memory) => inSpan(memory.date, weeks.current.start, weeks.current.end));
    if (pool.length === 0) return null;
    const chosen = pool[stableIndex(`${userId}:${sunday}`, pool.length)];
    row = await ensureWeeklyRow(db, userId, sunday, chosen.id);
  }

  if (!row || row.completed_at) return null;
  const target = byId.get(row.memory_id);
  if (!target) return null;
  const { kind, choices } = buildChoices(target, memories, `${userId}:${sunday}`);
  return {
    id: row.id,
    memoryId: target.id,
    memoryDate: target.date,
    question: kind === "photo" || kind === "detail" || kind === "title" || kind === "solo"
      ? (kind === "photo"
          ? `Which photo is from ${recallWhen(target.date)}?`
          : kind === "detail"
            ? `Which of these is from ${recallWhen(target.date)}?`
            : kind === "title"
              ? `Which of these did you keep on ${recallWhen(target.date)}?`
              : `A moment from ${recallWhen(target.date)} is ready when you are.`)
      : `A moment from ${recallWhen(target.date)} is ready when you are.`,
    kind,
    choices,
  };
}

export async function countDueReviews(db: Db, userId: string, today: LocalDate): Promise<number> {
  return (await getDueReview(db, userId, today)) ? 1 : 0;
}

async function finishWeekly(
  db: Db,
  userId: string,
  reviewId: string,
  sunday: LocalDate,
  result: RecallResult,
  response: string | null,
): Promise<RevealedMemory | null> {
  const [closed] = await db.query<{ memory_id: string }>(
    `update memory_reviews
     set completed_at = now(), result = $4, user_response = $5
     where id = $1 and user_id = $2 and period_on = $3::date and completed_at is null
     returning memory_entry_id as memory_id`,
    [reviewId, userId, sunday, result, response],
  );
  if (!closed) return null;
  const memories = await listJournalMemories(db, userId);
  const memory = memories.find((item) => item.id === closed.memory_id);
  return memory ? toRevealed(memory) : null;
}

export async function answerWeeklyRecall(
  db: Db,
  input: { userId: string; reviewId: string; choiceId: string; today: LocalDate },
): Promise<{ memory: RevealedMemory; result: RecallResult; correct: boolean } | null> {
  const due = await getDueReview(db, input.userId, input.today);
  if (!due || due.id !== input.reviewId) return null;
  if (due.kind === "solo" || !due.choices.some((choice) => choice.id === input.choiceId)) return null;
  const correct = input.choiceId === due.memoryId;
  const memory = await finishWeekly(
    db,
    input.userId,
    input.reviewId,
    recallSunday(input.today),
    correct ? "recognized" : "revealed",
    input.choiceId,
  );
  return memory ? { memory, result: correct ? "recognized" : "revealed", correct } : null;
}

export async function revealWeeklyRecall(
  db: Db,
  input: { userId: string; reviewId: string; today: LocalDate },
): Promise<RevealedMemory | null> {
  const due = await getDueReview(db, input.userId, input.today);
  if (!due || due.id !== input.reviewId) return null;
  return finishWeekly(db, input.userId, input.reviewId, recallSunday(input.today), "revealed", null);
}

export type FinishedRecall = {
  tone: "correct" | "missed" | "shown";
  line: string;
  detail: string | null;
  memory: RevealedMemory;
};

/** What this Sunday's recall showed after it was answered. Stays until next Sunday. */
export async function getFinishedRecall(db: Db, userId: string, today: LocalDate): Promise<FinishedRecall | null> {
  const sunday = recallSunday(today);
  const [row] = await db.query<{ result: RecallResult; user_response: string | null; memory_id: string }>(
    `select result, user_response, memory_entry_id as memory_id
     from memory_reviews
     where user_id = $1 and period_on = $2::date and completed_at is not null`,
    [userId, sunday],
  );
  if (!row) return null;
  const memories = await listJournalMemories(db, userId);
  const memory = memories.find((item) => item.id === row.memory_id);
  if (!memory) return null;
  const title = plainTitle(memory.title);
  const picked = row.user_response ? memories.find((item) => item.id === row.user_response) : null;
  if (row.result === "recognized") {
    return { tone: "correct", line: "That was the one.", detail: null, memory: toRevealed(memory) };
  }
  if (picked && picked.id !== memory.id) {
    return {
      tone: "missed",
      line: "Not that one.",
      detail: `You picked ${plainTitle(picked.title)}. It was ${title}.`,
      memory: toRevealed(memory),
    };
  }
  return { tone: "shown", line: "Here’s the one from that day.", detail: null, memory: toRevealed(memory) };
}

type ReviewTarget = RevealedMemory & { experienceId: string };

function toMemory(target: ReviewTarget): RevealedMemory {
  return {
    memoryId: target.memoryId,
    title: target.title,
    prompt: target.prompt,
    note: target.note,
    date: target.date,
    imageUrl: null,
  };
}

/** The memory behind a pending review that belongs to this user. */
async function getReviewTarget(q: Queryable, userId: string, reviewId: string): Promise<ReviewTarget | null> {
  const [row] = await q.query<{
    memory_id: string;
    title: string;
    prompt: string;
    note: string | null;
    date: string;
    experience_id: string;
  }>(
    `select m.id as memory_id, m.title, e.prompt, m.note, m.occurred_on::text as date,
            e.id as experience_id
     from memory_reviews r
     join memory_entries m on m.id = r.memory_entry_id
     join user_experience_completions c on c.id = m.source_id and m.source_type = 'daily_experience'
     join experiences e on e.id = c.experience_id
     where r.id = $1 and r.user_id = $2 and r.completed_at is null`,
    [reviewId, userId],
  );
  if (!row) return null;
  return {
    memoryId: row.memory_id,
    title: row.title,
    prompt: row.prompt,
    note: row.note,
    date: row.date,
    imageUrl: null,
    experienceId: row.experience_id,
  };
}

/**
 * Four experience titles, one of which is the memory being recalled, in an
 * order that is stable for a given review.
 */
export async function getHintOptions(db: Db, userId: string, reviewId: string): Promise<HintOption[] | null> {
  const target = await getReviewTarget(db, userId, reviewId);
  if (!target) return null;

  return db.query<HintOption>(
    `select id, title from (
       (select e.id, e.title from experiences e where e.id = $1)
       union all
       (select e.id, e.title from experiences e
        where e.id <> $1 and e.title <> $3 and e.status = 'approved'
        order by md5(e.id::text || $2::text)
        limit 3)
     ) options
     order by md5($2::text || id::text)`,
    [target.experienceId, reviewId, target.title],
  );
}

export type ReviewOutcome = {
  memory: RevealedMemory;
  result: RecallResult;
  nextDueOn: LocalDate;
};

/**
 * Closes a pending review with a result and schedules the next one. Returns
 * null if the review does not exist, is not this user's, or is already closed.
 */
export async function completeReview(
  db: Db,
  input: {
    userId: string;
    reviewId: string;
    result: RecallResult;
    response?: string | null;
    today: LocalDate;
    now?: Date;
  },
): Promise<ReviewOutcome | null> {
  return db.transaction(async (tx) => {
    const target = await getReviewTarget(tx, input.userId, input.reviewId);
    if (!target) return null;

    const response = input.response?.trim() ? input.response.trim().slice(0, 2000) : null;
    const [closed] = await tx.query<{ interval_days: number }>(
      `update memory_reviews
       set completed_at = $3, result = $4, user_response = $5
       where id = $1 and user_id = $2 and completed_at is null
       returning interval_days`,
      [input.reviewId, input.userId, input.now ?? new Date(), input.result, response],
    );
    if (!closed) return null;

    const interval = nextIntervalDays(closed.interval_days, input.result);
    const nextDueOn = addDays(input.today, interval);
    await tx.query(
      `insert into memory_reviews (user_id, memory_entry_id, interval_days, due_on)
       values ($1, $2, $3, $4::date)`,
      [input.userId, target.memoryId, interval, nextDueOn],
    );

    return { memory: toMemory(target), result: input.result, nextDueOn };
  });
}

/**
 * Resolves a hint choice: picking the right title counts as recognized, any
 * other choice simply reveals the memory.
 */
export async function answerHint(
  db: Db,
  input: { userId: string; reviewId: string; optionId: string; today: LocalDate; now?: Date },
): Promise<(ReviewOutcome & { correct: boolean }) | null> {
  const target = await getReviewTarget(db, input.userId, input.reviewId);
  if (!target) return null;
  const correct = target.experienceId === input.optionId;
  const outcome = await completeReview(db, {
    userId: input.userId,
    reviewId: input.reviewId,
    result: correct ? "recognized" : "revealed",
    today: input.today,
    now: input.now,
  });
  return outcome ? { ...outcome, correct } : null;
}

/** Shows the memory without closing the review, so the user can say how it went. */
export async function peekReview(db: Db, userId: string, reviewId: string): Promise<RevealedMemory | null> {
  const target = await getReviewTarget(db, userId, reviewId);
  if (!target) return null;
  return toMemory(target);
}

/** Skip for now: the same review comes back tomorrow, with no other effect. */
export async function snoozeReview(
  db: Db,
  input: { userId: string; reviewId: string; today: LocalDate },
): Promise<boolean> {
  const rows = await db.query(
    `update memory_reviews set due_on = $3::date
     where id = $1 and user_id = $2 and completed_at is null
     returning id`,
    [input.reviewId, input.userId, addDays(input.today, SNOOZE_DAYS)],
  );
  return rows.length > 0;
}
