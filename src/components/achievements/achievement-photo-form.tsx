"use client";

import { useActionState } from "react";
import { updatePersonalMemory, type MemoryEditState } from "@/app/actions/memories";
import { Button } from "@/components/ui/button";
import { GrowingField } from "@/components/ui/growing-field";
import { PhotoField } from "@/components/ui/photo-field";
import { NOTE_MAX_LENGTH } from "@/features/memories/service";

const initial: MemoryEditState = {};

export function AchievementPhotoForm({
  memoryId,
  title,
  date,
  note,
}: {
  memoryId: string;
  title: string;
  date: string;
  note: string;
}) {
  const [state, action, pending] = useActionState(updatePersonalMemory, initial);

  return (
    <form action={action} encType="multipart/form-data" className="space-y-3">
      <input type="hidden" name="memoryId" value={memoryId} />
      <input type="hidden" name="title" value={title} />
      <input type="hidden" name="date" value={date} />
      <label className="block space-y-1">
        <span className="text-[0.9375rem] font-medium">
          Note <span className="font-normal text-ink-soft">optional</span>
        </span>
        <GrowingField name="note" maxLength={NOTE_MAX_LENGTH} defaultValue={note} className="bg-white" />
      </label>
      <PhotoField />
      {state.error ? (
        <p className="text-[0.9375rem] text-danger" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.saved ? <p className="text-[0.9375rem] text-action-green">Saved with this achievement.</p> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Add photo"}
      </Button>
    </form>
  );
}
