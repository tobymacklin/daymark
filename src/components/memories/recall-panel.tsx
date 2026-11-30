"use client";

import { useActionState } from "react";
import Link from "next/link";
import { answerWeeklyRecall, revealWeeklyRecall, type RecallState } from "@/app/actions/recall";
import type { DueReview } from "@/features/recall/service";
import { formatMedium } from "@/lib/dates";

const initial: RecallState = {};

export function RecallPanel({ review }: { review: DueReview }) {
  const [answerState, answerAction, answerPending] = useActionState(answerWeeklyRecall, initial);
  const [revealState, revealAction, revealPending] = useActionState(revealWeeklyRecall, initial);
  const pending = answerPending || revealPending;
  const outcome = answerState.revealed ? answerState : revealState.revealed ? revealState : null;

  if (outcome?.revealed) {
    const line =
      outcome.result === "recognized"
        ? "That was the one."
        : outcome.correct === false
          ? "It was this one."
          : "Here’s the one from that day.";
    return (
      <section className="rounded-[var(--radius-card)] bg-slate px-5 py-6 text-warm-cream shadow-[var(--shadow-soft)]">
        <p className="text-xs uppercase tracking-[0.16em] text-sage">Sunday recall</p>
        <h2 className="mt-3 font-display text-[1.75rem] font-semibold leading-tight">{line}</h2>
        <p className="mt-5 text-[0.9375rem] text-warm-cream/70">{formatMedium(outcome.revealed.date)}</p>
        <p className="mt-1 font-display text-[1.5rem] leading-snug">{outcome.revealed.title}</p>
        {outcome.revealed.imageUrl ? (
          <img
            src={outcome.revealed.imageUrl}
            alt=""
            className="mx-auto mt-4 block max-h-72 w-auto max-w-full rounded-xl"
          />
        ) : null}
        {outcome.revealed.note ? (
          <p className="mt-4 whitespace-pre-line text-[1rem] leading-7 text-warm-cream/90">{outcome.revealed.note}</p>
        ) : null}
        <p className="mt-4 text-[1rem] leading-7 text-warm-cream/85">{outcome.revealed.prompt}</p>
      </section>
    );
  }

  return (
    <section className="rounded-[var(--radius-card)] bg-slate px-5 py-6 text-warm-cream shadow-[var(--shadow-soft)]">
      <p className="text-xs uppercase tracking-[0.16em] text-sage">Sunday recall</p>
      <h2 className="mt-3 font-display text-[1.75rem] font-semibold leading-tight">{review.question}</h2>

      {pending ? <p className="mt-4 text-[1rem] text-warm-cream/80">Checking…</p> : null}

      {review.choices.length > 0 ? (
        <form action={answerAction} className={review.kind === "photo" ? "mt-5 grid grid-cols-2 gap-3" : "mt-5 flex flex-col gap-3"}>
          <input type="hidden" name="reviewId" value={review.id} />
          {review.choices.map((choice, index) =>
            review.kind === "photo" && choice.imageUrl ? (
              <button
                key={choice.id}
                type="submit"
                name="choiceId"
                value={choice.id}
                disabled={pending}
                aria-label={`Photo ${index + 1}`}
                className="overflow-hidden rounded-xl bg-white/10 p-2 outline-none focus-visible:ring-2 focus-visible:ring-sage disabled:opacity-60"
              >
                <img src={choice.imageUrl} alt="" className="mx-auto block max-h-40 w-full object-contain" />
              </button>
            ) : (
              <button
                key={choice.id}
                type="submit"
                name="choiceId"
                value={choice.id}
                disabled={pending}
                className="min-h-12 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-left text-[1rem] leading-6 outline-none focus-visible:ring-2 focus-visible:ring-sage disabled:opacity-60"
              >
                {choice.label}
              </button>
            ),
          )}
        </form>
      ) : null}

      <form action={revealAction} className="mt-6">
        <input type="hidden" name="reviewId" value={review.id} />
        <button
          type="submit"
          disabled={pending}
          className="text-[1rem] text-warm-cream underline-offset-4 hover:underline disabled:opacity-60"
        >
          Show me
        </button>
      </form>
      <Link href="/memories" className="mt-3 block text-[0.9375rem] text-warm-cream/70 underline-offset-4 hover:underline">
        Not now
      </Link>

      {answerState.error || revealState.error ? (
        <p className="mt-3 text-[0.9375rem] text-[#f0c7c7]" role="alert">
          {answerState.error || revealState.error}
        </p>
      ) : null}
    </section>
  );
}
