import Link from "next/link";
import { MemoriesBrowser } from "@/components/memories/memories-browser";
import { countDueReviews } from "@/features/recall/service";
import { listProgressShareLines } from "@/features/achievements/progress";
import { listJournalMemories, listMemoryDates } from "@/features/memories/service";
import { requireUser } from "@/lib/authentication/current-user";
import { getDb } from "@/lib/database";
import { localDateInTimezone } from "@/lib/dates";

export const instant = false;
export const metadata = { title: "Memories" };

export default async function MemoriesPage() {
  const user = await requireUser();
  const db = await getDb();
  const today = localDateInTimezone(new Date(), user.timezone);
  const [memories, dates, dueCount, progressLines] = await Promise.all([
    listJournalMemories(db, user.id),
    listMemoryDates(db, user.id),
    countDueReviews(db, user.id, today),
    listProgressShareLines(db, user.id),
  ]);
  const journal = memories.map((memory) => {
    if (memory.source.type !== "achievement") return memory;
    const lines = progressLines[`${memory.source.collectionSlug}/${memory.source.achievementSlug}`];
    return lines ? { ...memory, shareLines: lines } : memory;
  });

  return (
    <div>
      <h1 className="font-display text-[1.75rem] font-semibold tracking-tight">Memories</h1>
      <p className="mt-1 text-[1.0625rem] leading-7 text-ink-soft">
        A private journal of moments from Today and achievements you complete.
      </p>
      <p className="mt-3 text-[1.0625rem] leading-7">
        {dueCount > 0 ? "A moment from last week is ready to revisit." : "Nothing is waiting to revisit."}{" "}
        <Link href="/memories/recall" className="font-semibold text-action-green underline-offset-4 hover:underline">
          {dueCount > 0 ? "Start recall" : "Open recall"}
        </Link>
      </p>

      {memories.length === 0 ? (
        <p className="mt-4 text-[1.0625rem] leading-7 text-ink-soft">
          Your journal starts when you keep today’s experience or complete an achievement. Anything you write here stays private.
        </p>
      ) : (
        <MemoriesBrowser memories={journal} dates={dates} today={today} />
      )}
    </div>
  );
}
