"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/authentication/current-user";
import { getDb } from "@/lib/database";
import { addProgress, progressGoal, removeProgress, setPinned, updateProgress } from "@/features/achievements/progress";

export type ProgressState = { error?: string; saved?: boolean };

function clean(value: FormDataEntryValue | null, max = 200): string {
  return String(value ?? "").trim().replace(/\s+/g, " ").slice(0, max);
}

export async function addAchievementEntry(_prev: ProgressState, formData: FormData): Promise<ProgressState> {
  const user = await requireUser();
  const achievementId = String(formData.get("achievementId") ?? "");
  const slug = String(formData.get("slug") ?? "");
  const goal = progressGoal(slug);
  if (!goal) return { error: "This achievement does not keep a running list." };

  const title = clean(formData.get("title"));
  const author = clean(formData.get("author"));
  const genre = clean(formData.get("genre"));
  if (!title) return { error: "Add a title." };
  if (goal.fields.some((field) => field.name === "author") && !author) return { error: "Add an author." };
  if (goal.fields.some((field) => field.name === "genre") && !genre) return { error: "Add a genre." };

  const result = await addProgress(await getDb(), user.id, achievementId, slug, {
    title,
    author: author || null,
    genre: genre || null,
  });
  if (!result.ok) return { error: result.reason };
  refresh(String(formData.get("collectionSlug") ?? ""), slug);
  return { saved: true };
}

export async function updateAchievementEntry(_prev: ProgressState, formData: FormData): Promise<ProgressState> {
  const user = await requireUser();
  const entryId = String(formData.get("entryId") ?? "");
  const slug = String(formData.get("slug") ?? "");
  const goal = progressGoal(slug);
  if (!goal) return { error: "This achievement does not keep a running list." };

  const title = clean(formData.get("title"));
  const author = clean(formData.get("author"));
  const genre = clean(formData.get("genre"));
  if (!title) return { error: "Add a title." };
  if (goal.fields.some((field) => field.name === "author") && !author) return { error: "Add an author." };
  if (goal.fields.some((field) => field.name === "genre") && !genre) return { error: "Add a genre." };

  const saved = await updateProgress(await getDb(), user.id, entryId, {
    title,
    author: author || null,
    genre: genre || null,
  });
  if (!saved) return { error: "That entry could not be updated." };
  refresh(String(formData.get("collectionSlug") ?? ""), slug);
  return { saved: true };
}

export async function removeAchievementEntry(formData: FormData): Promise<void> {
  const user = await requireUser();
  const entryId = String(formData.get("entryId") ?? "");
  if (!entryId) return;
  await removeProgress(await getDb(), user.id, entryId);
  refresh(String(formData.get("collectionSlug") ?? ""), String(formData.get("slug") ?? ""));
}

export async function pinAchievement(formData: FormData): Promise<void> {
  const user = await requireUser();
  const achievementId = String(formData.get("achievementId") ?? "");
  const pinned = String(formData.get("pinned") ?? "") === "true";
  await setPinned(await getDb(), user.id, pinned ? null : achievementId || null);
  refresh(String(formData.get("collectionSlug") ?? ""), String(formData.get("slug") ?? ""));
}

function refresh(collectionSlug: string, slug: string) {
  revalidatePath("/today");
  revalidatePath("/achieve", "layout");
  if (collectionSlug && slug) revalidatePath(`/achieve/${collectionSlug}/${slug}`);
}
