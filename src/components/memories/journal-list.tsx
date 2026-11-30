"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { updatePersonalMemory, type MemoryEditState } from "@/app/actions/memories";
import { Button } from "@/components/ui/button";
import { PhotoField } from "@/components/ui/photo-field";
import type { Memory } from "@/features/memories/service";
import { MemoryNote } from "@/components/memories/memory-note";
import { NOTE_MAX_LENGTH } from "@/features/memories/service";
import { hobbyName } from "@/lib/artwork";
import { dayOfMonth, monthName, weekdayName, type LocalDate } from "@/lib/dates";

const initial: MemoryEditState = {};

export function JournalList({ memories }: { memories: Memory[] }) {
  const groups: Array<{ date: LocalDate; items: Memory[] }> = [];
  for (const memory of memories) {
    const last = groups[groups.length - 1];
    if (last?.date === memory.date) last.items.push(memory);
    else groups.push({ date: memory.date, items: [memory] });
  }

  if (groups.length === 0) {
    return (
      <p className="mt-4 text-[1.0625rem] leading-7 text-ink-soft">
        Your journal starts when you keep today’s experience or complete an achievement. Anything you write here stays private.
      </p>
    );
  }

  return (
    <div className="mt-5 space-y-6">
      {groups.map((group) => {
        const moments = group.items.filter((item) => item.source.type === "daily_experience");
        const records = group.items.filter((item) => item.source.type === "achievement");
        return (
          <section key={group.date}>
        <h2 className="flex items-center gap-3 border-b border-forest-ink/10 pb-2">
          <span className="font-display text-[2.25rem] font-semibold leading-none text-forest-ink">
            {dayOfMonth(group.date)}
          </span>
          <span>
            <span className="block text-[1.25rem] font-semibold leading-tight text-forest-ink">
              {weekdayName(group.date)}
            </span>
            <span className="block text-[1rem] leading-tight text-ink-soft">{monthName(group.date)}</span>
          </span>
        </h2>
            <div className="mt-2 space-y-4">
              {moments.map((memory) => (
                <Moment key={memory.id} memory={memory} />
              ))}
              {records.length > 0 ? (
                <ul className="divide-y divide-forest-ink/10">
                  {records.map((memory) => (
                    <Record key={memory.id} memory={memory} />
                  ))}
                </ul>
              ) : null}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function MemoryPhoto({ memory }: { memory: Memory }) {
  if (!memory.imagePath) return null;
  return (
    <img
      src={`/media/memory/${memory.id}`}
      alt={`Your photo for ${memory.title.replace(/\.$/, "")}`}
      className="mx-auto mt-2 block max-h-[28rem] w-auto max-w-full rounded-2xl"
    />
  );
}

function Moment({ memory }: { memory: Memory }) {
  return (
    <article>
      <p className="text-[0.8125rem] font-medium tracking-wide text-ink-soft">MOMENT</p>
      <MemoryPhoto memory={memory} />
      <MemoryBody memory={memory} prominent editLabel="Edit memory" saveLabel="Save memory" />
    </article>
  );
}

function Record({ memory }: { memory: Memory }) {
  if (memory.source.type !== "achievement") return null;
  const hobby = memory.source.collectionName
    ? hobbyName(memory.source.collectionSlug, memory.source.collectionName)
    : "Achievement";
  return (
    <li className="py-3">
      <p className="text-[0.8125rem] font-medium tracking-wide text-ink-soft">{hobby.toUpperCase()} ACHIEVEMENT</p>
      <MemoryPhoto memory={memory} />
      <MemoryBody memory={memory} prominent={false} editLabel="Edit achievement" saveLabel="Save achievement" />
      <Link
        href={`/achieve/${memory.source.collectionSlug}/${memory.source.achievementSlug}`}
        className="mt-1 inline-flex min-h-12 items-center text-[0.9375rem] text-action-green underline-offset-4 hover:underline"
      >
        Open achievement
      </Link>
    </li>
  );
}

function MemoryBody({
  memory,
  prominent,
  editLabel,
  saveLabel,
}: {
  memory: Memory;
  prominent: boolean;
  editLabel: string;
  saveLabel: string;
}) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState(updatePersonalMemory, initial);

  if (editing) {
    return (
      <form action={action} encType="multipart/form-data" className="mt-2 space-y-3">
        <input type="hidden" name="memoryId" value={memory.id} />
        <label className="block space-y-1">
          <span className="text-[0.9375rem] font-medium">Title</span>
          <input
            name="title"
            required
            maxLength={120}
            defaultValue={memory.title.replace(/\.$/, "")}
            className="w-full min-h-12 rounded-xl border border-forest-ink/15 bg-white px-3 text-[1.0625rem] outline-none focus-visible:ring-2 focus-visible:ring-action-green"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-[0.9375rem] font-medium">Date it happened</span>
          <input
            name="date"
            type="date"
            required
            defaultValue={memory.date}
            className="w-full min-h-12 rounded-xl border border-forest-ink/15 bg-white px-3 text-[1.0625rem] outline-none focus-visible:ring-2 focus-visible:ring-action-green"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-[0.9375rem] font-medium">Your reflection</span>
          <textarea
            name="note"
            rows={3}
            maxLength={NOTE_MAX_LENGTH}
            defaultValue={memory.note ?? ""}
            className="w-full rounded-xl border border-forest-ink/15 bg-white px-3 py-2 text-[1.0625rem] leading-7 outline-none focus-visible:ring-2 focus-visible:ring-action-green"
          />
        </label>
        <PhotoField />
        {state.error ? (
          <p className="text-[0.9375rem] text-danger" role="alert">
            {state.error}
          </p>
        ) : null}
        {state.saved ? <p className="text-[0.9375rem] text-action-green">Saved.</p> : null}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : saveLabel}
          </Button>
          <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
            Close
          </Button>
        </div>
      </form>
    );
  }

  return (
    <div className={memory.imagePath && prominent ? "mt-3" : ""}>
      <h3 className={`font-display font-semibold leading-snug ${prominent ? "text-[1.35rem]" : "text-[1.0625rem]"}`}>
        {memory.title.replace(/\.$/, "")}
      </h3>
      {memory.note ? (
        <MemoryNote note={memory.note} />
      ) : prominent ? (
        <p className="mt-1 text-[1rem] text-ink-soft">No reflection yet.</p>
      ) : null}
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="mt-1 inline-flex min-h-12 items-center text-[1rem] font-semibold text-action-green underline-offset-4 hover:underline"
      >
        {editLabel}
      </button>
    </div>
  );
}
