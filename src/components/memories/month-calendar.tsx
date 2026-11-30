import {
  daysInMonth,
  formatMonth,
  formatWeekdayDate,
  type LocalDate,
  type YearMonth,
  weekdayIndex,
} from "@/lib/dates";

type MonthCalendarProps = {
  month: YearMonth;
  markedDates: LocalDate[];
  today: LocalDate;
  canGoBack: boolean;
  canGoForward: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onSelectDay: (date: LocalDate) => void;
};

const chevron =
  "h-6 w-6 shrink-0 text-forest-ink";

export function MonthCalendar({
  month,
  markedDates,
  today,
  canGoBack,
  canGoForward,
  onPrevious,
  onNext,
  onSelectDay,
}: MonthCalendarProps) {
  const marked = new Set(markedDates);
  const total = daysInMonth(month);
  const lead = weekdayIndex(`${month}-01`);
  const cells: Array<{ key: string; day?: number; date?: LocalDate }> = [];

  for (let i = 0; i < lead; i += 1) cells.push({ key: `pad-${i}` });
  for (let day = 1; day <= total; day += 1) {
    const date = `${month}-${String(day).padStart(2, "0")}` as LocalDate;
    cells.push({ key: date, day, date });
  }

  return (
    <section className="rounded-2xl border border-forest-ink/15 bg-white px-4 py-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onPrevious}
          disabled={!canGoBack}
          aria-label="Previous month"
          className="inline-flex h-12 w-12 items-center justify-center rounded-full text-forest-ink outline-none hover:bg-sage/70 focus-visible:ring-2 focus-visible:ring-action-green disabled:text-forest-ink/25"
        >
          <svg viewBox="0 0 24 24" className={chevron} aria-hidden>
            <path d="M15 6.5 8.5 12 15 17.5" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h2 className="font-display text-[1.25rem] font-semibold">{formatMonth(month)}</h2>
        <button
          type="button"
          onClick={onNext}
          disabled={!canGoForward}
          aria-label="Next month"
          className="inline-flex h-12 w-12 items-center justify-center rounded-full text-forest-ink outline-none hover:bg-sage/70 focus-visible:ring-2 focus-visible:ring-action-green disabled:text-forest-ink/25"
        >
          <svg viewBox="0 0 24 24" className={chevron} aria-hidden>
            <path d="M9 6.5 15.5 12 9 17.5" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[0.75rem] font-medium text-ink-soft">
        {["S", "M", "T", "W", "T", "F", "S"].map((label, index) => (
          <span key={`${label}-${index}`}>{label}</span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((cell) => {
          if (!cell.date || !cell.day) return <span key={cell.key} />;
          const date = cell.date;
          const hasMemory = marked.has(date);
          const isToday = date === today;
          const label = formatWeekdayDate(date);
          if (!hasMemory) {
            return (
              <span
                key={cell.key}
                className={`flex h-11 items-center justify-center rounded-full text-[0.9375rem] tabular ${
                  isToday ? "ring-2 ring-action-green" : "text-forest-ink/45"
                }`}
              >
                {cell.day}
                <span className="sr-only">{isToday ? `, today, nothing kept` : ""}</span>
              </span>
            );
          }
          return (
            <button
              key={cell.key}
              type="button"
              onClick={() => onSelectDay(date)}
              aria-label={label}
              className={`flex h-11 items-center justify-center rounded-full text-[0.9375rem] font-semibold tabular outline-none focus-visible:ring-2 focus-visible:ring-action-green ${
                isToday ? "bg-action-green text-white ring-2 ring-forest-ink ring-offset-2" : "bg-action-green text-white"
              }`}
            >
              {cell.day}
            </button>
          );
        })}
      </div>
    </section>
  );
}
