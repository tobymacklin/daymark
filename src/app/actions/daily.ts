"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/authentication/current-user";
import { getDb } from "@/lib/database";
import { composeMemoryNote, promptsFor } from "@/features/daily/memory-prompts";
import { completeToday, type CompletionMethod } from "@/features/daily/service";
import { photoFile, photoProblem, writeMemoryPhoto } from "@/lib/memory-photo";
import { NOTE_MAX_LENGTH, setMemoryImage, updateMemoryNote } from "@/features/memories/service";

export type CompleteState = {
  error?: string;
  memoryId?: string;
  xpAwarded?: number;
};

export async function completeDailyExperience(
  _prev: CompleteState,
  formData: FormData,
): Promise<CompleteState> {
  const user = await requireUser();
  const method = String(formData.get("method") ?? "primary") as CompletionMethod;
  if (method !== "primary" && method !== "alternative") {
    return { error: "Choose a valid experience." };
  }

  const photo = photoFile(formData.get("photo"));
  if (photo) {
    const problem = photoProblem(photo);
    if (problem) return { error: problem };
  }

  const result = await completeToday(await getDb(), user, method, new Date());
  if (!result.ok) {
    return {
      error:
        result.reason === "no_alternative"
          ? "No alternative is available for today."
          : "Nothing is scheduled for today yet.",
    };
  }

  const prompts = promptsFor(result.slug);
  const note = composeMemoryNote(
    prompts,
    formData.getAll("detailLabel").map(String),
    formData.getAll("detailValue").map(String),
  )?.slice(0, NOTE_MAX_LENGTH);
  if (note) {
    await updateMemoryNote(await getDb(), user.id, result.memoryId, note);
  }

  let photoFailed = false;
  if (photo) {
    try {
      const imagePath = await writeMemoryPhoto(user.id, result.memoryId, photo);
      const saved = await setMemoryImage(await getDb(), user.id, result.memoryId, imagePath);
      if (!saved) photoFailed = true;
    } catch {
      photoFailed = true;
    }
  }

  revalidatePath("/today");
  revalidatePath("/memories");
  revalidatePath("/profile");
  const photoQuery = photoFailed ? "&photo=failed" : "";
  redirect(`/today?done=${result.memoryId}&xp=${result.xpAwarded}${photoQuery}`);
}

export async function saveDailyReflection(formData: FormData): Promise<void> {
  const user = await requireUser();
  const memoryId = String(formData.get("memoryId") ?? "");
  const noteRaw = String(formData.get("note") ?? "");
  const note = noteRaw.trim() ? noteRaw.trim().slice(0, NOTE_MAX_LENGTH) : null;
  if (!memoryId) return;
  await updateMemoryNote(await getDb(), user.id, memoryId, note);
  revalidatePath("/today");
  revalidatePath("/memories");
}
