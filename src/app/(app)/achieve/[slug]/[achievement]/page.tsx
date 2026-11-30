import Link from "next/link";
import { notFound } from "next/navigation";
import { AchievementArtwork } from "@/components/achievements/achievement-artwork";
import { ProgressLog } from "@/components/achievements/progress-log";
import { AchievementPhotoForm } from "@/components/achievements/achievement-photo-form";
import { CompletedDetails } from "@/components/achievements/completed-details";
import { ShareCard } from "@/components/share/share-card";
import { UnlockForm } from "@/components/achievements/unlock-form";
import { getCollection } from "@/features/achievements/service";
import { getPinned, listProgress, progressGoal, progressShareLine } from "@/features/achievements/progress";
import { pinAchievement } from "@/app/actions/progress";
import { getMemory } from "@/features/memories/service";
import { requireUser } from "@/lib/authentication/current-user";
import { achievementArtSrc } from "@/lib/achievement-art";
import { hobbyName } from "@/lib/artwork";
import { getDb } from "@/lib/database";
import { formatMedium, localDateInTimezone } from "@/lib/dates";
import { RARITY_LABEL } from "@/lib/theme";
import { CompletionCount } from "@/components/ui/completion-count";
import { detailFields } from "../../../../../../supabase/seed/collections";

export const instant = false;

type AchievementPageProps = {
  params: Promise<{ slug: string; achievement: string }>;
};

export default async function AchievementDetailPage({ params }: AchievementPageProps) {
  const { slug, achievement: achievementSlug } = await params;
  const user = await requireUser();
  const db = await getDb();
  const collection = await getCollection(db, user.id, slug);
  if (!collection) notFound();

  const achievement = collection.achievements.find((item) => item.slug === achievementSlug);
  if (!achievement) notFound();

  const label = hobbyName(collection.slug, collection.name);
  const memory =
    achievement.state === "unlocked" && achievement.memoryId
      ? await getMemory(db, user.id, achievement.memoryId)
      : null;
  const goal = progressGoal(achievement.slug);
  const entries = goal ? await listProgress(db, user.id, achievement.id) : [];
  const pinned = await getPinned(db, user.id);
  const isPinned = pinned?.id === achievement.id;
  const lockedReason =
    achievement.state === "locked"
      ? `This comes after ${achievement.prerequisites
          .filter((item) => !item.unlocked)
          .map((item) => item.title)
          .join(", ")}.`
      : undefined;

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <Link
          href={`/achieve/${collection.slug}`}
          className="inline-flex min-h-12 items-center text-[1rem] font-medium text-action-green underline-offset-4 hover:underline"
        >
          Back to {label}
        </Link>
        <form action={pinAchievement}>
          <input type="hidden" name="achievementId" value={achievement.id} />
          <input type="hidden" name="pinned" value={isPinned ? "true" : "false"} />
          <input type="hidden" name="collectionSlug" value={collection.slug} />
          <input type="hidden" name="slug" value={achievement.slug} />
          <button
            type="submit"
            className="inline-flex min-h-12 items-center text-[1rem] font-medium text-action-green underline-offset-4 hover:underline"
          >
            {isPinned ? "Unpin" : "Pin to Today"}
          </button>
        </form>
      </div>

      <div className="mt-2 flex flex-col items-center gap-4 text-center sm:flex-row sm:items-center sm:text-left">
        <AchievementArtwork
          slug={achievement.slug}
          title={achievement.title}
          size="detail"
          earned={achievement.state === "unlocked"}
          rarity={achievement.rarity}
        />
        <div>
          <p className="text-[0.875rem] text-ink-soft">{label}</p>
          <h1 className="mt-1 font-display text-[1.75rem] font-semibold leading-tight tracking-tight">
            {achievement.title}
          </h1>
          <p className="mt-1 text-[1rem] font-medium text-ink-soft">
            {RARITY_LABEL[achievement.rarity]}
            <span className="whitespace-nowrap tabular"> · {achievement.xp} XP</span>
          </p>
          <div className="mt-2 flex justify-center sm:justify-start">
            <CompletionCount count={achievement.completedBy} />
          </div>
        </div>
      </div>

      <section className="mt-5">
        <h2 className="text-[1.0625rem] font-semibold">What you do</h2>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-[1.0625rem] leading-7">
          <li>{achievement.description}</li>
          {achievement.criteria.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <dl className="mt-5 grid gap-3 text-[1.0625rem] sm:grid-cols-2">
        <div>
          <dt className="text-[0.875rem] text-ink-soft">Time</dt>
          <dd className="mt-0.5">{achievement.estimatedTime}</dd>
        </div>
        <div>
          <dt className="text-[0.875rem] text-ink-soft">Cost</dt>
          <dd className="mt-0.5">{achievement.estimatedCost}</dd>
        </div>
      </dl>

      {achievement.materials.length > 0 ? (
        <div className="mt-4">
          <h2 className="text-[1.0625rem] font-semibold">What you’ll need</h2>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-[1.0625rem] leading-7">
            {achievement.materials.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {achievement.safetyNotes ? (
        <p className="mt-4 rounded-xl bg-sage px-3 py-2 text-[1rem] leading-6">{achievement.safetyNotes}</p>
      ) : null}

      {goal ? (
        <div className="mt-5">
          <ProgressLog
            achievementId={achievement.id}
            slug={achievement.slug}
            title={achievement.title}
            collectionSlug={collection.slug}
            total={goal.total}
            fields={goal.fields}
            entries={entries}
          />
        </div>
      ) : null}

      <div className="mt-5">
        {achievement.state === "unlocked" ? (
          <div className="space-y-4">
            {memory?.imagePath ? (
              <img
                src={`/media/memory/${memory.id}`}
                alt={`Your photo for ${achievement.title}`}
                className="mx-auto block max-h-[28rem] w-auto max-w-full rounded-2xl"
              />
            ) : null}
            {memory ? (
              <CompletedDetails
                memoryId={memory.id}
                title={memory.title}
                date={memory.date}
                note={memory.note}
                slug={achievement.slug}
                fields={detailFields(achievement.slug)}
              />
            ) : null}
            <p className="text-[1.0625rem] text-action-green">
              Completed
              {achievement.unlockedAt
                ? ` on ${formatMedium(localDateInTimezone(new Date(achievement.unlockedAt), user.timezone))}`
                : ""}
              .
            </p>
            <ShareCard
              kicker={label}
              title={achievement.title}
              line={achievement.description}
              meta={`${RARITY_LABEL[achievement.rarity]} · ${achievement.xp} XP`}
              dateLabel={
                achievement.unlockedAt
                  ? `Completed ${formatMedium(localDateInTimezone(new Date(achievement.unlockedAt), user.timezone))}`
                  : null
              }
              artworkSrc={achievementArtSrc(achievement.slug)}
              photoSrc={memory?.imagePath ? `/media/memory/${memory.id}` : null}
              note={memory?.note ?? null}
              lines={entries.map(progressShareLine)}
              fileName={`daywyn-${achievement.slug}.png`}
            />
            {memory && !memory.imagePath ? (
              <AchievementPhotoForm
                memoryId={memory.id}
                title={memory.title.replace(/\.$/, "")}
                date={memory.date}
                note={memory.note ?? ""}
              />
            ) : null}
          </div>
        ) : (
          <UnlockForm
            achievementId={achievement.id}
            collectionSlug={collection.slug}
            disabled={achievement.state === "locked"}
            disabledReason={lockedReason}
            artworkSrc={achievementArtSrc(achievement.slug)}
            title={achievement.title}
            description={achievement.description}
            dateLabel={`Completed ${formatMedium(localDateInTimezone(new Date(), user.timezone))}`}
            lines={entries.map(progressShareLine)}
            rarity={achievement.rarity}
            rarityLabel={RARITY_LABEL[achievement.rarity]}
            xp={achievement.xp}
            collectionLabel={label}
            details={detailFields(achievement.slug)}
            listCount={entries.length}
            listTotal={goal?.total ?? 0}
          />
        )}
      </div>
    </div>
  );
}
