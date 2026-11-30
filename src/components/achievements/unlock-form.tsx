"use client";

import Link from "next/link";
import { useActionState, useState, type FormEvent } from "react";
import { unlockSelfReportedAchievement, type UnlockState } from "@/app/actions/achievements";
import { PinImage } from "@/components/achievements/pin-image";
import { Button } from "@/components/ui/button";
import { GrowingField } from "@/components/ui/growing-field";
import { PhotoField } from "@/components/ui/photo-field";
import { ShareCard } from "@/components/share/share-card";
import { NOTE_MAX_LENGTH } from "@/features/memories/service";
import type { DetailField, Rarity } from "../../../supabase/seed/collections";

type UnlockFormProps = {
  achievementId: string;
  collectionSlug: string;
  disabled?: boolean;
  disabledReason?: string;
  artworkSrc: string | null;
  title: string;
  description: string;
  dateLabel?: string | null;
  lines?: string[];
  rarity?: Rarity;
  rarityLabel: string;
  xp: number;
  collectionLabel: string;
  details?: DetailField[];
  /** Books already logged, for achievements that finish one item at a time. */
  listCount?: number;
  listTotal?: number;
};

const initial: UnlockState = {};

export function UnlockForm({
  achievementId,
  collectionSlug,
  disabled,
  disabledReason,
  artworkSrc,
  title,
  description,
  dateLabel,
  lines,
  rarity,
  rarityLabel,
  xp,
  collectionLabel,
  details = [],
  listCount = 0,
  listTotal = 0,
}: UnlockFormProps) {
  const [state, action, pending] = useActionState(unlockSelfReportedAchievement, initial);
  const photoRequired = collectionSlug === "photographer";
  const [detailsReady, setDetailsReady] = useState(details.length === 0);
  const [photoReady, setPhotoReady] = useState(!photoRequired);
  const listOpen = listTotal > 0 && listCount < listTotal;

  function onInput(event: FormEvent<HTMLFormElement>) {
    const values = new FormData(event.currentTarget)
      .getAll("detailValue")
      .map((value) => String(value).trim());
    setDetailsReady(
      details.length === 0 || (values.length === details.length && values.every((value) => value.length > 0)),
    );
  }

  if (disabled) {
    return (
      <p className="rounded-xl bg-sage px-4 py-3 text-[1rem] leading-6 text-forest-ink">
        {disabledReason ?? "This achievement is not available yet."}
      </p>
    );
  }

  if (state.created && (state.xpAwarded ?? 0) > 0) {
    return (
      <section className="check-pop rounded-2xl bg-sage px-4 py-4" aria-live="polite">
        <p className="text-[0.875rem] font-semibold tracking-wide text-action-green">Achievement earned</p>
        <div className="mt-3 flex items-center gap-4">
          <span className="check-pop">
            <PinImage src={artworkSrc} title={title} size="gallery" earned rarity={rarity} />
          </span>
          <div>
            <h2 className="font-display text-[1.35rem] font-semibold leading-tight">{title}</h2>
            <p className="mt-1 text-[1rem]">
              {rarityLabel} · <span className="xp-rise inline-block font-semibold text-action-green">+{state.xpAwarded} XP</span>
            </p>
            {typeof state.unlocked === "number" && typeof state.total === "number" ? (
              <p className="mt-1 text-[0.9375rem] text-ink-soft">
                {state.unlocked} of {state.total} in {collectionLabel}
              </p>
            ) : null}
            {state.masteryXpAwarded ? (
              <p className="mt-1 text-[0.9375rem] font-medium text-action-green">
                <Link href={`/achieve/${collectionSlug}/mastery`} className="underline underline-offset-4">
                  {collectionLabel} Mastery
                </Link>{" "}
                earned
                <span className="whitespace-nowrap"> · +{state.masteryXpAwarded} XP</span>
              </p>
            ) : null}
          </div>
        </div>
        {state.photoSaved && state.memoryId ? (
          <img
            src={`/media/memory/${state.memoryId}`}
            alt={`Your photo for ${title}`}
            className="mx-auto mt-4 block max-h-[28rem] w-auto max-w-full rounded-2xl"
          />
        ) : null}
        <div className="mt-4">
          <ShareCard
            kicker={collectionLabel}
            title={title}
            line={description}
            meta={`${rarityLabel} · ${xp} XP`}
            dateLabel={dateLabel}
            artworkSrc={artworkSrc}
            photoSrc={state.photoSaved && state.memoryId ? `/media/memory/${state.memoryId}` : null}
            note={state.note}
            lines={lines}
            fileName="daywyn-achievement.png"
          />
        </div>
        {state.error ? (
          <p className="mt-3 text-[0.9375rem] text-danger" role="alert">
            {state.error}
          </p>
        ) : null}
      </section>
    );
  }

  return (
    <form action={action} encType="multipart/form-data" className="space-y-3" onInput={onInput}>
      <input type="hidden" name="achievementId" value={achievementId} />
      <input type="hidden" name="collectionSlug" value={collectionSlug} />
      {details.map((detail) => (
        <label key={detail.label} className="block space-y-1">
          <span className="text-[0.9375rem] font-medium">{detail.label}</span>
          <input type="hidden" name="detailLabel" value={detail.label} />
          {detail.long ? (
            <GrowingField name="detailValue" maxLength={NOTE_MAX_LENGTH} required className="bg-white" />
          ) : (
            <input
              name="detailValue"
              required
              maxLength={200}
              autoComplete="off"
              className="w-full min-h-12 rounded-xl border border-forest-ink/15 bg-white px-3 text-[1.0625rem] outline-none focus-visible:ring-2 focus-visible:ring-action-green"
            />
          )}
        </label>
      ))}
      <label className="block space-y-1">
        <span className="text-[0.9375rem] font-medium">
          Note <span className="font-normal text-ink-soft">optional</span>
        </span>
        <GrowingField name="note" maxLength={NOTE_MAX_LENGTH} className="bg-white" />
      </label>
      <PhotoField required={photoRequired} onChosen={setPhotoReady} />
      <p className="text-[0.9375rem] leading-6 text-ink-soft">
        {photoRequired
          ? "A photo is part of this achievement. A note is optional."
          : "A photo and a note can support the accomplishment. Neither is required."}
      </p>
      {listOpen ? (
        <p className="text-[0.9375rem] leading-6 text-ink-soft">
          Finish the list above before marking this complete.
        </p>
      ) : null}
      <Button type="submit" disabled={pending || listOpen || !detailsReady || !photoReady} className="w-full sm:w-auto">
        {pending ? "Saving…" : "Mark complete"}
      </Button>
      {state.error ? (
        <p className="text-[0.9375rem] text-danger" role="alert">
          {state.error}
        </p>
      ) : null}
      <p className="text-[0.875rem] text-ink-soft">
        {rarityLabel}
        <span className="whitespace-nowrap tabular"> · {xp} XP</span>
      </p>
    </form>
  );
}
