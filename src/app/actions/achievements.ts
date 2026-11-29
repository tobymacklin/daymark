"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/authentication/current-user";
import { getDb } from "@/lib/database";
import { localDateInTimezone } from "@/lib/dates";
import { photoFile, photoProblem, writeMemoryPhoto } from "@/lib/memory-photo";
import { getCollection, unlockAchievement } from "@/features/achievements/service";
import { listProgress, progressGoal } from "@/features/achievements/progress";
import { NOTE_MAX_LENGTH, setMemoryImage } from "@/features/memories/service";
import { detailFields } from "../../../supabase/seed/collections";

function achievementNote(labels: string[], values: string[], note: string): string | null {
  const lines: string[] = [];
  labels.forEach((label, index) => {
    const cleaned = (values[index] ?? "").trim().replace(/\s+/g, " ").slice(0, NOTE_MAX_LENGTH);
    const name = label.trim().slice(0, 48);
    if (cleaned && name && !name.includes(":")) lines.push(`${name}: ${cleaned}`);
  });
  const cleanedNote = note.trim().replace(/\s+/g, " ").slice(0, NOTE_MAX_LENGTH);
  if (!cleanedNote) return lines.length > 0 ? lines.join("\n") : null;
  if (lines.length === 0) return cleanedNote;
  lines.push(`Note: ${cleanedNote}`);
  return lines.join("\n");
}

export type UnlockState = {
  error?: string;
  xpAwarded?: number;
  masteryXpAwarded?: number;
  created?: boolean;
  unlocked?: number;
  total?: number;
  memoryId?: string;
  photoSaved?: boolean;
  note?: string | null;
};

export async function unlockSelfReportedAchievement(
  _prev: UnlockState,
  formData: FormData,
): Promise<UnlockState> {
  const user = await requireUser();
  const achievementId = String(formData.get("achievementId") ?? "");
  const collectionSlug = String(formData.get("collectionSlug") ?? "");
  if (!achievementId) return { error: "Missing achievement." };

  const db = await getDb();
  const [achievement] = await db.query<{ slug: string; collection_slug: string }>(
    `select a.slug, c.slug as collection_slug
     from achievements a
     join hobby_collections c on c.id = a.collection_id
     where a.id = $1 and a.status = 'published'`,
    [achievementId],
  );
  if (!achievement) return { error: "That achievement could not be found." };

  const goal = progressGoal(achievement.slug);
  if (goal) {
    const logged = await listProgress(db, user.id, achievementId);
    if (logged.length < goal.total) return { error: "Finish the list before marking this complete." };
  }

  const labels = formData.getAll("detailLabel").map(String);
  const detailValues = formData.getAll("detailValue").map((value) => String(value).trim());
  for (const field of detailFields(achievement.slug)) {
    const index = labels.findIndex((label) => label === field.label);
    if (index < 0 || !detailValues[index]) {
      return { error: `Add ${field.label.toLowerCase()} before marking this complete.` };
    }
  }

  const photo = photoFile(formData.get("photo"));
  if (achievement.collection_slug === "photographer" && !photo) {
    return { error: "Add a photo before marking this complete." };
  }
  if (photo) {
    const problem = photoProblem(photo);
    if (problem) return { error: problem };
  }

  const note = achievementNote(
    formData.getAll("detailLabel").map(String),
    formData.getAll("detailValue").map(String),
    String(formData.get("note") ?? ""),
  );
  const today = localDateInTimezone(new Date(), user.timezone);
  const result = await unlockAchievement(db, {
    userId: user.id,
    achievementId,
    today,
    note,
  });

  if (!result.ok) {
    return {
      error:
        result.reason === "prerequisites"
          ? "Finish the earlier achievements in this collection first."
          : "That achievement could not be found.",
    };
  }

  let photoSaved = false;
  let photoError: string | undefined;
  if (result.created && result.memoryId && photo) {
    try {
      const imagePath = await writeMemoryPhoto(user.id, result.memoryId, photo);
      photoSaved = await setMemoryImage(await getDb(), user.id, result.memoryId, imagePath);
      if (!photoSaved) photoError = "The achievement was saved, but the photo could not be attached.";
    } catch {
      photoError = "The achievement was saved, but the photo could not be attached.";
    }
  }

  revalidatePath("/achieve", "layout");
  revalidatePath("/memories");
  revalidatePath("/profile");
  revalidatePath("/today");

  let unlocked: number | undefined;
  let total: number | undefined;
  if (collectionSlug && result.created) {
    const collection = await getCollection(await getDb(), user.id, collectionSlug);
    if (collection) {
      unlocked = collection.unlocked;
      total = collection.total;
    }
  }

  return {
    error: photoError,
    xpAwarded: result.xpAwarded,
    masteryXpAwarded: result.masteryXpAwarded,
    created: result.created,
    unlocked,
    total,
    memoryId: result.memoryId ?? undefined,
    photoSaved,
    note,
  };
}
