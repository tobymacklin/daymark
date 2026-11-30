import Link from "next/link";
import { RecallPanel } from "@/components/memories/recall-panel";
import { requireUser } from "@/lib/authentication/current-user";
import { getDb } from "@/lib/database";
import { localDateInTimezone } from "@/lib/dates";
import { getDueReview } from "@/features/recall/service";

export const metadata = { title: "Recall" };

export default async function RecallPage() {
  const user = await requireUser();
  const db = await getDb();
  const today = localDateInTimezone(new Date(), user.timezone);
  const review = await getDueReview(db, user.id, today);

  return (
    <div className="space-y-6">
      <Link href="/memories" className="text-sm text-forest-ink/60 underline-offset-4 hover:underline">
        Back to memories
      </Link>

      {review ? (
        <RecallPanel review={review} />
      ) : (
        <section className="rounded-2xl bg-sage px-5 py-6">
          <h1 className="font-display text-[1.75rem] font-semibold leading-tight">Nothing is waiting.</h1>
          <p className="mt-2 max-w-md text-[1.0625rem] leading-7">
            On Sunday, one moment from the week before comes back. It stays until you answer. The next Sunday brings a different one.
          </p>
        </section>
      )}
    </div>
  );
}
