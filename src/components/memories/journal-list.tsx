"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { updatePersonalMemory, type MemoryEditState } from "@/app/actions/memories";
import { Button } from "@/components/ui/button";
import { GrowingField } from "@/components/ui/growing-field";
import { PhotoField } from "@/components/ui/photo-field";
import { ShareCard } from "@/components/share/share-card";
import type { Memory } from "@/features/memories/service";
import { MemoryNote } from "@/components/memories/memory-note";
import { parseMemoryNote } from "@/features/daily/memory-prompts";
import { NOTE_MAX_LENGTH } from "@/features/memories/service";
import { hobbyName } from "@/lib/artwork";
import { RARITY_LABEL } from "@/lib/theme";
import { addDays, dayOfMonth, formatMedium, monthName, startOfWeek, weekdayName, type LocalDate } from "@/lib/dates";
import { detailFields } from "../../../supabase/seed/collections";

const initial: MemoryEditState = {};

type DayGroup = { date: LocalDate; items: Memory[] };
type WeekGroup = { start: LocalDate; days: DayGroup[] };

function weekRangeLabel(start: LocalDate): string {
  const end = addDays(start, 6);
  const sameMonth = start.slice(0, 7) === end.slice(0, 7);
  const sameYear = start.slice(0, 4) === end.slice(0, 4);
  if (sameMonth) return `${monthName(start)} ${dayOfMonth(start)}–${dayOfMonth(end)}`;
  if (sameYear) return `${monthName(start)} ${dayOfMonth(start)} – ${monthName(end)} ${dayOfMonth(end)}`;
  return `${monthName(start)} ${dayOfMonth(start)}, ${start.slice(0, 4)} – ${monthName(end)} ${dayOfMonth(end)}, ${end.slice(0, 4)}`;
}

function groupByWeek(memories: Memory[]): WeekGroup[] {
  const weeks: WeekGroup[] = [];
  for (const memory of memories) {
    const start = startOfWeek(memory.date);
    let week = weeks[weeks.length - 1];
    if (!week || week.start !== start) {
      week = { start, days: [] };
      weeks.push(week);
    }
    const day = week.days[week.days.length - 1];
    if (day?.date === memory.date) day.items.push(memory);
    else week.days.push({ date: memory.date, items: [memory] });
  }
  return weeks;
}

export function JournalList({
  memories,
  today,
  openWeeks,
  onOpenChange,
}: {
  memories: Memory[];
  today: LocalDate;
  openWeeks: Record<string, boolean>;
  onOpenChange: (start: LocalDate, open: boolean) => void;
}) {
  const weeks = groupByWeek(memories);
  const currentWeek = startOfWeek(today);

  if (weeks.length === 0) {
    return (
      <p className="mt-4 text-[1.0625rem] leading-7 text-ink-soft">
        Your journal starts when you keep today’s experience or complete an achievement. Anything you write here stays private.
      </p>
    );
  }

  return (
    <div className="mt-5 space-y-3">
      {weeks.map((week) => (
        <WeekSection
          key={week.start}
          week={week}
          open={openWeeks[week.start] ?? week.start === currentWeek}
          onOpenChange={(open) => onOpenChange(week.start, open)}
        />
      ))}
    </div>
  );
}

function WeekSection({
  week,
  open,
  onOpenChange,
}: {
  week: WeekGroup;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const count = week.days.reduce((sum, day) => sum + day.items.length, 0);

  return (
    <details
      open={open}
      onToggle={(event) => {
        const next = event.currentTarget.open;
        if (next !== open) onOpenChange(next);
      }}
      className="overflow-hidden rounded-2xl border border-forest-ink/15"
    >
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 bg-white px-4 py-3 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-action-green [&::-webkit-details-marker]:hidden">
        <svg
          viewBox="0 0 24 24"
          className={`h-6 w-6 shrink-0 text-forest-ink transition-transform ${open ? "rotate-90" : ""}`}
          aria-hidden
        >
          <path d="M9 6.5 15.5 12 9 17.5" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span>
          <span className="block font-display text-[1.2rem] font-semibold leading-tight">{weekRangeLabel(week.start)}</span>
          <span className="text-[0.9375rem] text-ink-soft">
            {count} {count === 1 ? "memory" : "memories"}
          </span>
        </span>
      </summary>
      <div className="space-y-6 border-t border-forest-ink/10 px-3 py-4">
        {week.days.map((group) => (
          <DayGroupView key={group.date} group={group} />
        ))}
      </div>
    </details>
  );
}

function DayGroupView({ group }: { group: DayGroup }) {
  const moments = group.items.filter((item) => item.source.type === "daily_experience");
  const records = group.items.filter((item) => item.source.type === "achievement");
  return (
    <section id={`memory-day-${group.date}`} className="scroll-mt-4">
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
      <div className="mt-3 space-y-3">
        {moments.map((memory) => (
          <Moment key={memory.id} memory={memory} />
        ))}
        {records.map((memory) => (
          <Record key={memory.id} memory={memory} />
        ))}
      </div>
    </section>
  );
}

function MemoryPhoto({ memory }: { memory: Memory }) {
  if (!memory.imagePath) return null;
  return (
    <img
      src={`/media/memory/${memory.id}`}
      alt={`Your photo for ${memory.title.replace(/\.$/, "")}`}
      className="mt-3 block max-h-[28rem] w-auto max-w-full rounded-xl"
    />
  );
}

function EntryLabel({ children }: { children: string }) {
  return (
    <p className="inline-flex rounded-full bg-sage px-2.5 py-1 text-[0.75rem] font-semibold tracking-wide text-action-green">
      {children}
    </p>
  );
}

function Moment({ memory }: { memory: Memory }) {
  return (
    <article className="rounded-2xl bg-white px-4 py-4">
      <EntryLabel>Moment</EntryLabel>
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
    <article className="rounded-2xl bg-white px-4 py-4">
      <EntryLabel>{`${hobby} achievement`}</EntryLabel>
      <MemoryBody memory={memory} prominent={false} editLabel="Edit achievement" saveLabel="Save achievement" />
      <Link
        href={`/achieve/${memory.source.collectionSlug}/${memory.source.achievementSlug}`}
        className="mt-1 inline-flex min-h-12 items-center text-[0.9375rem] text-action-green underline-offset-4 hover:underline"
      >
        Open achievement
      </Link>
    </article>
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

  const title = (
    <h3 className="mt-3 font-display text-[1.25rem] font-semibold leading-snug">
      {memory.title.replace(/\.$/, "")}
    </h3>
  );

  const fields = memory.source.type === "achievement" ? detailFields(memory.source.achievementSlug) : [];
  const parsed = parseMemoryNote(memory.note);
  const reflection = parsed?.find((detail) => detail.label === "Note")?.value ?? (parsed ? "" : (memory.note ?? ""));

  if (editing) {
    return (
      <form action={action} encType="multipart/form-data" className="space-y-3">
        {title}
        <MemoryPhoto memory={memory} />
        <input type="hidden" name="memoryId" value={memory.id} />
        {fields.length > 0 ? <input type="hidden" name="title" value={memory.title.replace(/\.$/, "")} /> : null}
        {memory.source.type === "achievement" ? (
          <input type="hidden" name="achievementSlug" value={memory.source.achievementSlug} />
        ) : null}
        {fields.length === 0 ? (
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
        ) : (
          fields.map((field) => (
            <label key={field.label} className="block space-y-1">
              <span className="text-[0.9375rem] font-medium">{field.label}</span>
              <input type="hidden" name="detailLabel" value={field.label} />
              {field.long ? (
                <GrowingField
                  name="detailValue"
                  maxLength={NOTE_MAX_LENGTH}
                  required
                  defaultValue={parsed?.find((detail) => detail.label === field.label)?.value ?? ""}
                  className="bg-white"
                />
              ) : (
                <input
                  name="detailValue"
                  required
                  maxLength={200}
                  autoComplete="off"
                  defaultValue={parsed?.find((detail) => detail.label === field.label)?.value ?? ""}
                  className="w-full min-h-12 rounded-xl border border-forest-ink/15 bg-white px-3 text-[1.0625rem] outline-none focus-visible:ring-2 focus-visible:ring-action-green"
                />
              )}
            </label>
          ))
        )}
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
          <span className="text-[0.9375rem] font-medium">
            {fields.length > 0 ? "Note" : "Your reflection"}
            {fields.length > 0 ? <span className="font-normal text-ink-soft"> optional</span> : null}
          </span>
          <textarea
            name={fields.length > 0 ? "reflection" : "note"}
            rows={3}
            maxLength={NOTE_MAX_LENGTH}
            defaultValue={fields.length > 0 ? reflection : (memory.note ?? "")}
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
    <div>
      {title}
      {memory.note ? (
        <MemoryNote note={memory.note} />
      ) : prominent ? (
        <p className="mt-1 text-[1rem] text-ink-soft">No reflection yet.</p>
      ) : null}
      <MemoryPhoto memory={memory} />
      <div className="mt-1 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="inline-flex min-h-12 items-center text-[1rem] font-semibold text-action-green underline-offset-4 hover:underline"
        >
          {editLabel}
        </button>
        <MemoryShare memory={memory} />
      </div>
    </div>
  );
}

function MemoryShare({ memory }: { memory: Memory }) {
  const shared = {
    variant: "link" as const,
    title: memory.title.replace(/\.$/, ""),
    dateLabel: `Completed ${formatMedium(memory.date)}`,
    photoSrc: memory.imagePath ? `/media/memory/${memory.id}` : null,
    note: memory.note,
    lines: memory.shareLines,
  };
  if (memory.source.type === "achievement") {
    const hobby = hobbyName(memory.source.collectionSlug, memory.source.collectionName);
    const rarity = RARITY_LABEL[memory.source.rarity as keyof typeof RARITY_LABEL] ?? memory.source.rarity;
    return (
      <ShareCard
        {...shared}
        kicker={hobby}
        line={memory.source.description}
        meta={`${rarity} · ${memory.source.xp} XP`}
        artworkSrc={`/achievements/${memory.source.achievementSlug}.png`}
        fileName={`daywyn-${memory.source.achievementSlug}.png`}
      />
    );
  }
  return <ShareCard {...shared} kicker="Moment" line={memory.source.prompt} fileName={`daywyn-${memory.id.slice(0, 8)}.png`} />;
}
