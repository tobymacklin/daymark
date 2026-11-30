"use client";

import { useActionState, useState } from "react";
import { updatePersonalMemory, type MemoryEditState } from "@/app/actions/memories";
import { MemoryNote } from "@/components/memories/memory-note";
import { Button } from "@/components/ui/button";
import { GrowingField } from "@/components/ui/growing-field";
import { PhotoField } from "@/components/ui/photo-field";
import { parseMemoryNote } from "@/features/daily/memory-prompts";
import { NOTE_MAX_LENGTH } from "@/features/memories/service";
import type { DetailField } from "../../../supabase/seed/collections";

const initial: MemoryEditState = {};

const inputClass =
  "w-full min-h-12 rounded-xl border border-forest-ink/15 bg-white px-3 text-[1.0625rem] outline-none focus-visible:ring-2 focus-visible:ring-action-green";

export function CompletedDetails({
  memoryId,
  title,
  date,
  note,
  slug,
  fields,
}: {
  memoryId: string;
  title: string;
  date: string;
  note: string | null;
  slug: string;
  fields: DetailField[];
}) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState(updatePersonalMemory, initial);
  const parsed = parseMemoryNote(note);
  const reflection = parsed?.find((detail) => detail.label === "Note")?.value ?? (parsed ? "" : note ?? "");

  if (!editing) {
    return (
      <div>
        {note ? <MemoryNote note={note} /> : <p className="text-[1rem] text-ink-soft">No details yet.</p>}
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="mt-1 inline-flex min-h-12 items-center text-[1rem] font-semibold text-action-green underline-offset-4 hover:underline"
        >
          {fields.length > 0 ? "Edit details" : "Edit note"}
        </button>
      </div>
    );
  }

  return (
    <form action={action} encType="multipart/form-data" className="space-y-3">
      <input type="hidden" name="memoryId" value={memoryId} />
      <input type="hidden" name="title" value={title.replace(/\.$/, "")} />
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="achievementSlug" value={slug} />
      {fields.map((field) => (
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
              className={inputClass}
            />
          )}
        </label>
      ))}
      <label className="block space-y-1">
        <span className="text-[0.9375rem] font-medium">
          Note <span className="font-normal text-ink-soft">optional</span>
        </span>
        {fields.length > 0 ? (
          <GrowingField name="reflection" maxLength={NOTE_MAX_LENGTH} defaultValue={reflection} className="bg-white" />
        ) : (
          <GrowingField name="note" maxLength={NOTE_MAX_LENGTH} defaultValue={note ?? ""} className="bg-white" />
        )}
      </label>
      <PhotoField />
      <p className="text-[0.9375rem] leading-6 text-ink-soft">Leave the photo empty to keep the one you already have.</p>
      {state.error ? (
        <p className="text-[0.9375rem] text-danger" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.saved ? <p className="text-[0.9375rem] text-action-green">Saved.</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save achievement"}
        </Button>
        <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
          Close
        </Button>
      </div>
    </form>
  );
}
