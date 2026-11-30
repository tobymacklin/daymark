import Link from "next/link";
import type { RevealedMemory } from "@/features/recall/service";
import { formatMedium } from "@/lib/dates";

export function RecallResult({
  tone,
  line,
  detail,
  memory,
}: {
  tone: "correct" | "missed" | "shown";
  line: string;
  detail: string | null;
  memory: RevealedMemory;
}) {
  return (
    <section className="rounded-[var(--radius-card)] bg-slate px-5 py-6 text-warm-cream shadow-[var(--shadow-soft)]">
      <p className="text-xs uppercase tracking-[0.16em] text-sage">Sunday recall</p>
      <div className="mt-4 flex items-start gap-3">
        <span
          className={`mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${tone === "correct" ? "bg-sage text-action-green" : "bg-white/15 text-warm-cream"}`}
          aria-hidden
        >
          {tone === "correct" ? (
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4">
              <path d="M6 12.5 10 16.5 18 8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : tone === "missed" ? (
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4">
              <path d="M8 8 16 16M16 8 8 16" strokeLinecap="round" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4">
              <circle cx="12" cy="12" r="7" />
              <path d="M12 8.5v4.2" strokeLinecap="round" />
              <path d="M12 15.8h.01" strokeLinecap="round" />
            </svg>
          )}
        </span>
        <div>
          <h2 className="font-display text-[1.75rem] font-semibold leading-tight">{line}</h2>
          {detail ? <p className="mt-1 text-[1.0625rem] leading-7 text-warm-cream/90">{detail}</p> : null}
        </div>
      </div>
      <p className="mt-5 text-[0.9375rem] text-warm-cream/70">{formatMedium(memory.date)}</p>
      <p className="mt-1 font-display text-[1.5rem] leading-snug">{memory.title}</p>
      {memory.imageUrl ? (
        <img src={memory.imageUrl} alt="" className="mx-auto mt-4 block max-h-72 w-auto max-w-full rounded-xl" />
      ) : null}
      {memory.note ? <p className="mt-4 whitespace-pre-line text-[1rem] leading-7 text-warm-cream/90">{memory.note}</p> : null}
      <p className="mt-4 text-[1rem] leading-7 text-warm-cream/85">{memory.prompt}</p>
      <Link
        href="/memories"
        className="mt-6 inline-flex min-h-12 items-center text-[1rem] font-semibold text-warm-cream underline-offset-4 hover:underline"
      >
        Back to memories
      </Link>
    </section>
  );
}
