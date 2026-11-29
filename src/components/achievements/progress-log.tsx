"use client";

import Link from "next/link";
import { useActionState } from "react";
import { addAchievementEntry, pinAchievement, removeAchievementEntry, type ProgressState } from "@/app/actions/progress";
import { Button } from "@/components/ui/button";
import { progressPercent, type ProgressEntry, type ProgressFieldName } from "@/features/achievements/progress";

const initial: ProgressState = {};

const inputClass =
  "w-full min-h-12 rounded-xl border border-forest-ink/15 bg-white px-3 text-[1.0625rem] outline-none focus-visible:ring-2 focus-visible:ring-action-green";

export function ProgressLog({
  achievementId,
  slug,
  title,
  collectionSlug,
  total,
  fields,
  entries,
  pinned,
  href,
}: {
  achievementId: string;
  slug: string;
  title: string;
  collectionSlug: string;
  total: number;
  fields: { name: ProgressFieldName; label: string }[];
  entries: ProgressEntry[];
  pinned: boolean;
  href?: string;
}) {
  const [state, action, pending] = useActionState(addAchievementEntry, initial);
  const count = entries.length;
  const percent = progressPercent(count, total);
  const full = count >= total;

  return (
    <details className="rounded-2xl bg-white px-4 py-3">
      <summary className="min-h-12 cursor-pointer text-[1.0625rem] font-semibold">
        {title}
        <span className="mt-0.5 block text-[0.9375rem] font-medium text-ink-soft">
          {count} of {total} · {percent}%
        </span>
      </summary>
      <div className="space-y-3 pb-2 pt-2">
        {href ? (
          <Link href={href} className="inline-flex min-h-12 items-center text-[1rem] font-medium text-action-green underline-offset-4 hover:underline">
            Open achievement
          </Link>
        ) : null}
        {entries.length > 0 ? (
          <ul className="space-y-2">
            {entries.map((entry, index) => (
              <li key={entry.id} className="flex items-start justify-between gap-3 text-[1rem] leading-6">
                <span>
                  <span className="tabular text-ink-soft">{index + 1}. </span>
                  {entry.title}
                  {entry.author ? ` — ${entry.author}` : ""}
                  {entry.genre ? ` · ${entry.genre}` : ""}
                </span>
                <form action={removeAchievementEntry}>
                  <input type="hidden" name="entryId" value={entry.id} />
                  <input type="hidden" name="collectionSlug" value={collectionSlug} />
                  <input type="hidden" name="slug" value={slug} />
                  <button type="submit" className="min-h-12 text-[0.9375rem] text-ink-soft underline-offset-4 hover:underline">
                    Remove
                  </button>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[1rem] leading-6 text-ink-soft">Nothing recorded yet.</p>
        )}
        {full ? null : (
          <form action={action} className="space-y-2">
            <input type="hidden" name="achievementId" value={achievementId} />
            <input type="hidden" name="slug" value={slug} />
            <input type="hidden" name="collectionSlug" value={collectionSlug} />
            {fields.map((field) => (
              <label key={field.name} className="block space-y-1">
                <span className="text-[0.9375rem] font-medium">{field.label}</span>
                <input name={field.name} maxLength={200} autoComplete="off" className={inputClass} />
              </label>
            ))}
            {state.error ? (
              <p className="text-[0.9375rem] text-danger" role="alert">
                {state.error}
              </p>
            ) : null}
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Add to the list"}
            </Button>
          </form>
        )}
        <form action={pinAchievement}>
          <input type="hidden" name="achievementId" value={achievementId} />
          <input type="hidden" name="pinned" value={pinned ? "true" : "false"} />
          <input type="hidden" name="collectionSlug" value={collectionSlug} />
          <input type="hidden" name="slug" value={slug} />
          <button type="submit" className="min-h-12 text-[1rem] font-medium text-action-green underline-offset-4 hover:underline">
            {pinned ? "Remove from Today" : "Pin to Today"}
          </button>
        </form>
      </div>
    </details>
  );
}
