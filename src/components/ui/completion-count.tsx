/** A quiet count of people who finished something. The number sits to the left of a person mark. */
export function CompletionCount({ count }: { count: number }) {
  const label = count === 1 ? "1 person has completed this" : `${count} people have completed this`;
  return (
    <p className="flex items-center gap-1 text-[0.875rem] tabular text-ink-soft" title={label}>
      <span aria-hidden>{count}</span>
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden>
        <circle cx="12" cy="8" r="3.15" fill="none" stroke="currentColor" strokeWidth="1.75" />
        <path
          d="M5.75 19.25v-.85c0-2.35 2.15-4.15 6.25-4.15s6.25 1.8 6.25 4.15v.85"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
      </svg>
      <span className="sr-only">{label}</span>
    </p>
  );
}
